// Arrangement: fills and transitions at section boundaries, plus a density budget per stem.
// Fills are injected into the drums track and tagged `fill: true` so they can be muted later.
import { metricWeight } from './rhythm.js'

export const DENSITY_BUDGET = { drums: 24, melody: 10, bass: 8, chords: 18 }

function hashString(text) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function rng(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TOM_PITCHES = [50, 48, 45, 43]

/** Choose the fill shape from the energy change into the next section. */
export function fillKindFor(energyDelta, nextEnergy) {
  if (energyDelta >= 14) return nextEnergy >= 85 ? 'tom-run' : 'snare-roll'
  if (energyDelta <= -14) return 'cymbal-swell'
  return 'simple'
}

/**
 * Build the fill notes for one boundary.
 * The fill always ends before the section boundary; nothing crosses into the next section.
 */
export function buildFill(options) {
  const input = options || {}
  const kind = input.kind || 'simple'
  const ppq = Number(input.ppq) || 480
  const beats = Math.max(1, Math.min(2, Number(input.beats) || 1))
  const endTick = Number(input.endTick) || 0
  const startTick = endTick - beats * ppq
  const random = rng(hashString(String(input.key || 'fill')))
  const notes = []
  const push = (tick, midi, velocity, dur) => {
    if (tick < startTick || tick >= endTick) return
    notes.push({ tick, midi, dur: dur || Math.round(ppq / 2), velocity: Math.max(1, Math.min(127, Math.round(velocity))), fill: true, fillKind: kind })
  }
  const steps = beats * 4
  for (let step = 0; step < steps; step += 1) {
    const tick = startTick + Math.round((step * ppq) / 4)
    const progress = steps <= 1 ? 1 : step / (steps - 1)
    if (kind === 'snare-roll') {
      push(tick, 38, 58 + progress * 60 + random() * 6)
    } else if (kind === 'tom-run') {
      push(tick, TOM_PITCHES[step % TOM_PITCHES.length], 78 + progress * 40)
    } else if (kind === 'cymbal-swell') {
      if (step === 0) push(tick, 46, 62, beats * ppq)
      if (step % 4 === 2) push(tick, 36, 88)
    } else if (kind === 'simple') {
      if (step % 2 === 0) push(tick, 38, 76 + progress * 20)
    }
  }
  if (kind === 'snare-roll' || kind === 'tom-run') {
    // Land the fill with an accent just before the downbeat.
    push(endTick - Math.round(ppq / 4), 38, 124)
  }
  return { notes, startTick, endTick, kind }
}

function noteDensity(section) {
  const bars = Math.max(1, Number(section.bars) || 1)
  const chordNotes = (section.chords || []).reduce((sum, chord) => sum + (chord.notes || []).length, 0)
  return {
    drums: (section.drums || []).length / bars,
    melody: (section.melody || []).length / bars,
    bass: (section.bass || []).length / bars,
    chords: chordNotes / bars,
  }
}

/** Deterministic thinning: drop the least metrically important notes until inside budget. */
function thinStem(notes, limit, barTicks, ppq, bars) {
  const spanBars = Math.max(1, Number(bars) || Math.ceil((notes.reduce((max, note) => Math.max(max, Number(note.tick) || 0), 0) + 1) / barTicks))
  const allowed = Math.max(1, Math.floor(limit * spanBars))
  if (notes.length <= allowed) return { notes, removed: 0 }
  const ranked = notes.map((note, index) => {
    const within = (Number(note.tick) || 0) % barTicks
    return { note, index, weight: metricWeight(within / ppq, '4/4') }
  })
  ranked.sort((left, right) => {
    if (left.weight !== right.weight) return left.weight - right.weight
    return right.index - left.index
  })
  const drop = new Set(ranked.slice(0, ranked.length - allowed).map((entry) => entry.index))
  return { notes: notes.filter((note, index) => !drop.has(index)), removed: drop.size }
}

/**
 * Add fills at section boundaries and enforce a per-stem density budget.
 * @returns {{ok:boolean, composition:object, stats:object, findings:Array}}
 */
export function arrangeComposition(composition, options) {
  const input = options || {}
  const sections = Array.isArray(composition && composition.sections) ? composition.sections : null
  if (sections === null) return { ok: false, error: '需要 composition。' }
  const ppq = Number(input.ppq) || 480
  const barTicks = Number(composition.meter && composition.meter.barTicks) || ppq * 4
  const budget = Object.assign({}, DENSITY_BUDGET, input.budget || {})
  const fillsEnabled = input.fills !== false
  const fills = []
  const findings = []
  const next = sections.map((section) => Object.assign({}, section, { drums: (section.drums || []).slice() }))

  for (let index = 0; index < next.length - 1; index += 1) {
    const current = next[index]
    const following = next[index + 1]
    const energyDelta = (Number(following.energy) || 50) - (Number(current.energy) || 50)
    const sectionEnd = (Number(current.startBar) || 0) * barTicks + (Number(current.bars) || 1) * barTicks
    const kind = fillKindFor(energyDelta, Number(following.energy) || 50)
    if (fillsEnabled) {
      const beats = Math.abs(energyDelta) >= 14 || (Number(following.energy) || 50) >= 85 ? 2 : 1
      const built = buildFill({ kind, beats, endTick: sectionEnd, ppq, key: String(current.id || index) })
      current.drums = current.drums.concat(built.notes)
      fills.push({ boundary: index, from: current.label, to: following.label, kind, beats, notes: built.notes.length, energyDelta })
      // Crash on the downbeat of the new section when the arrangement opens up.
      if (kind !== 'cymbal-swell' || energyDelta >= 0) {
        following.drums.push({ tick: sectionEnd, midi: 49, dur: Math.round(ppq * 2), velocity: 88, fill: true, fillKind: 'crash' })
      }
    }
    for (const section of [current, following]) {
      section.drums.sort((left, right) => left.tick - right.tick)
    }
  }

  // Density budget, scaled by section energy so density actually follows the curve.
  const before = {}
  const after = {}
  const thinned = []
  for (const section of next) {
    const density = noteDensity(section)
    before[section.id] = density
    const energy = Number(section.energy) || 50
    const factor = Math.max(0.3, Math.min(1.15, energy / 85))
    for (const stem of ['drums', 'melody', 'bass']) {
      const limit = budget[stem] * factor
      if (!(limit > 0)) continue
      const result = thinStem(section[stem] || [], limit, barTicks, ppq, section.bars)
      if (result.removed > 0) {
        section[stem] = result.notes
        thinned.push({ section: section.label, stem, removed: result.removed })
      }
    }
    // Chords are grouped by start tick: thin whole chord events, never single voices.
    const chordLimit = budget.chords * factor
    if (chordLimit > 0) {
      const bars = Math.max(1, Number(section.bars) || 1)
      const allowed = Math.max(1, Math.floor(chordLimit * bars))
      const voices = (section.chords || []).reduce((sum, chord) => sum + (chord.notes || []).length, 0)
      if (voices > allowed && (section.chords || []).length > 2) {
        const keep = Math.max(2, Math.floor((allowed / Math.max(1, voices)) * (section.chords || []).length))
        const chords = section.chords || []
        // Keep the first and last chord so the phrase still lands its cadence.
        const middle = chords.slice(1, -1)
        const keepMiddle = Math.max(0, keep - 2)
        const step = middle.length <= keepMiddle ? 1 : middle.length / keepMiddle
        const thinnedMiddle = keepMiddle === 0
          ? []
          : Array.from({ length: keepMiddle }, (_, index) => middle[Math.min(middle.length - 1, Math.floor(index * step))])
        const dropped = chords.length - (thinnedMiddle.length + 2)
        section.chords = [chords[0]].concat(thinnedMiddle, [chords[chords.length - 1]])
        if (dropped > 0) thinned.push({ section: section.label, stem: 'chords', removed: dropped })
      }
    }
    after[section.id] = noteDensity(section)
  }

  if (fills.length > 0) {
    findings.push({
      ruleId: 'arrange/fills', severity: 'info', where: '段落边界',
      message: '段落边界加了 ' + String(fills.length) + ' 个 transition（' + Array.from(new Set(fills.map((entry) => entry.kind))).join('/') + '）',
      expected: '每个边界有 transition', actual: String(fills.length) + ' 个',
      fix: '觉得花就关掉 fills；觉得段落还是硬切就提高 energy 差让它选更明显的 fill。',
    })
  }
  for (const entry of thinned) {
    findings.push({
      ruleId: 'arrange/density', severity: 'info', where: entry.section + ' · ' + entry.stem,
      message: entry.section + ' ' + entry.stem + ' 按能量抽掉 ' + String(entry.removed) + ' 个音',
      expected: '≤ 预算 × 能量系数', actual: '抽掉 ' + String(entry.removed),
      fix: '密度超预算时优先抽掉弱拍音，保留重音与句子骨架。',
    })
  }

  const averageBefore = Object.values(before).reduce((sum, entry) => sum + (entry.drums || 0), 0) / Math.max(1, Object.keys(before).length)
  const averageAfter = Object.values(after).reduce((sum, entry) => sum + (entry.drums || 0), 0) / Math.max(1, Object.keys(after).length)
  return {
    ok: true,
    composition: Object.assign({}, composition, { sections: next, arrangement: { fills, thinned, budget } }),
    stats: {
      fillCount: fills.length,
      fills,
      fillsByKind: fills.reduce((accumulator, entry) => { accumulator[entry.kind] = (accumulator[entry.kind] || 0) + 1; return accumulator }, {}),
      thinned,
      drumsPerBarBefore: Math.round(averageBefore * 10) / 10,
      drumsPerBarAfter: Math.round(averageAfter * 10) / 10,
    },
    findings,
  }
}

export function renderArrangement(stats) {
  if (stats === null || stats === undefined) return '—'
  const lines = ['# 编曲起伏', '', '- 段落边界 fill：' + String(stats.fillCount) + (stats.fillCount > 0 ? '（' + Object.entries(stats.fillsByKind).map(([kind, count]) => kind + ' ×' + String(count)).join(' · ') + '）' : '')]
  lines.push('- 鼓密度：' + String(stats.drumsPerBarBefore) + ' → ' + String(stats.drumsPerBarAfter) + ' 音/小节')
  if ((stats.thinned || []).length > 0) lines.push('- 抽层：' + stats.thinned.map((entry) => entry.section + '/' + entry.stem + ' -' + String(entry.removed)).join(' · '))
  return lines.join('\n')
}
