// Composition: chords + melody + bass + drums, deterministic per (title, section).
// Two harmonic paths (genre defaults or a musical dialect) crossed with a meter and a groove.
import { cadenceOf, chordChartMarkdown, chordsForSection, noteName, parseKey, progressionFor } from './harmony.js'
import { countSyllables, parseLyrics } from './lyrics.js'
import { QUALITY_SUFFIX, SCALES, pcToName, scalePitches as theoryScalePitches, spellScale, voiceLead } from './theory.js'
import { dialectChords, findDialect, progressionForSection } from './dialects.js'
import { writeCounterpoint } from './counterpoint.js'
import { GROOVES, grooveHits, meterOf } from './rhythm.js'
import { analyzeMelody, applyContour, checkVoiceLeading, contourOf, operationFor, transformContour } from './motif.js'
import { humanizeComposition, renderHumanize } from './humanize.js'
import { arrangeComposition } from './arrange.js'
import { articulateComposition } from './articulation.js'
import { applyPersona, resolvePersona } from './persona.js'
import { findStyle } from './library/styles.js'
import { voiceChord, bassLine, addTensions } from './voicing.js'
import { reharmonize } from './reharm.js'
import { analyzeHarmonicRhythm, chordsPerBarFor, colorBridge, modulationPlan } from './modulation.js'

export const PPQ = 480
export const EIGHTH = PPQ / 2

const GENRE_FEEL = {
  pop: 'pop', 'indie-folk': 'folk', 'hip-hop-trap': 'trap', 'boom-bap': 'boombap', house: 'house', techno: 'techno',
  synthwave: 'wave', lofi: 'lofi', 'alt-rock': 'rock', 'rnb-soul': 'rnb', cinematic: 'cinematic', 'k-pop': 'pop',
}

const BASS_PATTERNS = {
  pop: [[0, 2], [2, 2]],
  folk: [[0, 2], [1.5, 0.5]],
  trap: [[0, 2], [2.5, 1.5]],
  boombap: [[0, 1.5], [1.5, 1], [3, 1]],
  house: [[0, 1], [1, 1], [2, 1], [3, 1]],
  techno: [[0, 1], [1, 1], [2, 1], [3, 1]],
  wave: [[0, 2], [2, 1], [3, 1]],
  lofi: [[0, 2], [2, 2]],
  rock: [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
  rnb: [[0, 2], [1.5, 0.5]],
  cinematic: [[0, 2]],
}

const DRUM_PATTERNS = {
  pop: { kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [] },
  folk: { kick: [0, 2], snare: [1, 3], hat: 'quarters', accent: [] },
  trap: { kick: [0, 2.5], snare: [1, 3], hat: 'sixteenths', accent: [] },
  boombap: { kick: [0, 1.75, 2.5], snare: [1, 3], hat: 'eighths', accent: [] },
  house: { kick: [0, 1, 2, 3], snare: [1, 3], hat: 'offbeat', accent: [] },
  techno: { kick: [0, 1, 2, 3], snare: [], hat: 'eighths', accent: [] },
  wave: { kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [] },
  lofi: { kick: [0, 2.5], snare: [1, 3], hat: 'eighths', accent: [] },
  rock: { kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [] },
  rnb: { kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [] },
  cinematic: { kick: [0], snare: [], hat: 'none', accent: [] },
}

const DRUM_NOTES = { kick: 36, snare: 38, clap: 39, hat: 42, openHat: 46 }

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

function nearest(list, value) {
  let best = list[0]
  for (const entry of list) if (Math.abs(entry - value) < Math.abs(best - value)) best = entry
  return best
}

function modeOf(values) {
  const counts = {}
  for (const value of values) counts[value] = (counts[value] || 0) + 1
  let best = null
  for (const [key, count] of Object.entries(counts)) {
    if (best === null || count > best.count) best = { value: Number(key), count }
  }
  return best === null ? 2 : best.value
}

function wordsBySyllable(line) {
  const words = String(line || '').match(/[A-Za-z][A-Za-z'-]*|[\u3400-\u9fff]/g) || []
  const out = []
  for (const word of words) {
    const count = countSyllables(word)
    for (let index = 0; index < count; index += 1) out.push(word)
  }
  return out
}

/** After a leap, step back in the opposite direction — the classic recovery rule. */
function smoothMelody(notes, pool, step) {
  const list = notes.map((note) => Object.assign({}, note))
  const maxStep = Math.max(2, Number(step) || 2)
  for (let index = 1; index < list.length - 1; index += 1) {
    const delta = list[index].midi - list[index - 1].midi
    if (Math.abs(delta) <= 4) continue
    const recovery = nearest(pool, list[index].midi - Math.sign(delta) * maxStep)
    if (Math.abs(recovery - list[index].midi) <= maxStep + 1) {
      list[index + 1] = Object.assign({}, list[index + 1], { midi: recovery })
    }
  }
  return list
}

function applyOrnaments(notes, kind, pool) {
  if (kind === 'none' || kind === undefined || kind === null || pool.length === 0) return notes
  if (kind === 'grace') {
    const out = []
    for (const note of notes) {
      if (note.dur < PPQ) { out.push(note); continue }
      const index = pool.indexOf(nearest(pool, note.midi))
      const graceMidi = pool[Math.max(0, index - 1)] || note.midi
      out.push(Object.assign({}, note, { tick: note.tick, midi: graceMidi, dur: 60, velocity: Math.max(40, note.velocity - 26), ornament: 'grace' }))
      out.push(Object.assign({}, note, { tick: note.tick + 60, midi: note.midi, dur: Math.max(EIGHTH, note.dur - 60) }))
    }
    return out
  }
  if (kind === 'tremolo') {
    const out = []
    for (const note of notes) {
      if (note.dur < PPQ * 2) { out.push(note); continue }
      const step = Math.max(60, Math.floor(note.dur / 4 / 60) * 60)
      let tick = note.tick
      for (let index = 0; index < 4 && tick + step <= note.tick + note.dur; index += 1) {
        out.push(Object.assign({}, note, { tick, dur: step - 10, velocity: Math.round(note.velocity * (index === 0 ? 1 : 0.86)), ornament: 'tremolo' }))
        tick += step
      }
    }
    return out
  }
  return notes
}

function lyricsBySection(plan, lyricsText) {
  const parsed = parseLyrics(lyricsText || '')
  const pools = {}
  for (const section of parsed.sections) {
    pools[section.kind] = pools[section.kind] || []
    pools[section.kind].push(section)
  }
  const used = {}
  const map = {}
  for (const section of plan.sections || []) {
    used[section.kind] = (used[section.kind] || 0) + 1
    const source = (pools[section.kind] || [])[used[section.kind] - 1]
    if (source !== undefined && source.lines.length > 0) map[section.id] = source.lines.map((line) => line.text)
  }
  return map
}

// 把哼唱得到的音高序列铺成一段旋律：等时值落拍、越界换八度、非调内音吸附到最近音阶音。
function seedMelody(seed, options) {
  const { section, pool, low, high, barTicks, bpm, seedDur } = options
  const scale = pool.length > 0 ? pool : [60]
  const sectionTick = (section.startBar || 0) * barTicks
  const sectionTicks = (section.bars || 1) * barTicks
  const sixteenth = Math.round(barTicks / 16)

  // 1) 音高与时长成对保留，顺便丢掉低频噪声（< 42 约 93Hz 以下：呼吸/桌面震动被误判成的音）
  const pairs = []
  for (let index = 0; index < seed.length; index += 1) {
    const midi = Math.round(Number(seed[index]))
    if (Number.isFinite(midi) !== true) continue
    const durSec = Array.isArray(seedDur) ? Number(seedDur[index]) : NaN
    const hasDur = Number.isFinite(durSec) && durSec > 0.02
    // 78Hz 以下（midi<42）一律当噪声；50 以下的短促音（<0.15s）也是——那是呼吸/桌面震动的典型样子
    if (midi < 42) continue
    if (midi < 50 && hasDur === true && durSec < 0.15) continue
    pairs.push({ midi, durSec: hasDur ? durSec : null })
  }
  if (pairs.length < 2) return []

  // 2) 保轮廓：整体移调一次（按中位音高），不再逐音折八度
  const sorted = pairs.map((item) => item.midi).sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  let shift = 0
  while (median + shift < low) shift += 12
  while (median + shift > high) shift -= 12

  // 3) 节奏：有逐音时长就按累计时间落 1/16 网格；没有就按段落等分
  const hasDurations = pairs.every((item) => item.durSec !== null)
  const beatToTicks = (Number(bpm) || 120) / 60
  const fallbackStep = Math.max(sixteenth * 2, Math.floor(sectionTicks / pairs.length / (sixteenth * 2)) * sixteenth * 2)
  const notes = []
  let cursor = sectionTick
  for (let index = 0; index < pairs.length; index += 1) {
    if (cursor >= sectionTick + sectionTicks) break
    const midi = pairs[index].midi + shift
    const snapped = nearest(scale, midi)
    let ticks = fallbackStep
    if (hasDurations === true) {
      const quarters = pairs[index].durSec * beatToTicks
      const raw = Math.round((quarters * barTicks) / 4)
      ticks = Math.min(Math.max(sixteenth, Math.round(raw / sixteenth) * sixteenth), barTicks * 2)
    }
    notes.push({
      tick: cursor,
      midi: Math.max(low, Math.min(high, snapped)),
      dur: Math.max(sixteenth, ticks - 10),
      syllable: '',
      line: 0,
      velocity: 88,
    })
    cursor += ticks
  }
  return notes
}

function melodyForSection(options) {
  const { section, pool, chords, lines, random, low, high, meter, barTicks } = options
  const notes = []
  const sectionTick = (section.startBar || 0) * barTicks
  const sectionTicks = (section.bars || 1) * barTicks
  const scale = pool.length > 0 ? pool : [60]
  const strongPositions = new Set(meter.accents.map((accent) => Math.round(accent * 4)))

  if (Array.isArray(lines) && lines.length > 0) {
    const lineTick = Math.floor(sectionTicks / lines.length)
    let previous = nearest(scale, Math.round((low + high) / 2))
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      const syllables = countSyllables(lines[lineIndex])
      if (syllables === 0) continue
      const labels = wordsBySyllable(lines[lineIndex])
      const usable = lineTick - EIGHTH
      const step = Math.max(EIGHTH, Math.floor(usable / syllables / EIGHTH) * EIGHTH)
      let tick = sectionTick + lineIndex * lineTick
      for (let index = 0; index < syllables; index += 1) {
        if (tick + step > sectionTick + (lineIndex + 1) * lineTick) break
        const progress = syllables <= 1 ? 0.5 : index / (syllables - 1)
        const arch = Math.sin(Math.PI * (0.25 + progress * 0.75))
        const target = low + arch * (high - low) * 0.82
        const inBar = (tick - (section.startBar || 0) * barTicks) % barTicks
        const strong = strongPositions.has(Math.round((inBar / PPQ) * 4))
        const strongPcs = new Set(chords.filter((chord) => tick >= chord.startTick && tick < chord.startTick + chord.beats * PPQ).flatMap((chord) => chord.notes.map((note) => note % 12)))
        const preferred = strong ? scale.filter((pitch) => strongPcs.has(((pitch % 12) + 12) % 12)) : scale
        const usablePool = preferred.length > 0 ? preferred : scale
        const target2 = target + (random() - 0.5) * 3
        // Keep melodic motion stepwise: a leap is only allowed when nothing is nearby.
        const nearPool = index === 0 ? usablePool : usablePool.filter((pitch) => Math.abs(pitch - previous) <= 4)
        const chosen = nearPool.length > 0
          ? nearest(nearPool, target2)
          : nearest(usablePool, previous + Math.sign(target2 - previous) * 2)
        notes.push({
          tick,
          midi: Math.max(low, Math.min(high, chosen)),
          dur: Math.max(EIGHTH, step - 20),
          syllable: labels[index] || '',
          line: lineIndex,
          velocity: strong ? 92 : 78,
        })
        previous = chosen
        tick += step
      }
    }
    return notes
  }

  let previous = nearest(scale, Math.round((low + high) / 2) + 3)
  for (let bar = 0; bar < section.bars; bar += 1) {
    const barTick = sectionTick + bar * barTicks
    // A gentle arch keeps instrumental hooks from wandering or repeating one note.
    const arch = 0.25 + 0.75 * Math.sin(Math.PI * ((bar + 1) / (section.bars + 1)))
    for (let accentIndex = 0; accentIndex < meter.accents.length; accentIndex += 1) {
      const tick = barTick + Math.round(meter.accents[accentIndex] * PPQ)
      const chord = chords.find((entry) => tick >= entry.startTick && tick < entry.startTick + entry.beats * PPQ) || chords[0]
      const chordPc = new Set((chord ? chord.notes : [60, 64, 67]).map((note) => ((note % 12) + 12) % 12))
      const inChord = scale.filter((pitch) => chordPc.has(((pitch % 12) + 12) % 12))
      // Downbeat = chord tone, secondary accent = free scale tone, so the hook actually moves.
      const usable = accentIndex === 0 && inChord.length > 0 ? inChord : scale
      const target = low + arch * (high - low) * 0.75 + (random() - 0.5) * 3
      const near = usable.filter((pitch) => Math.abs(pitch - previous) <= 5)
      const pool2 = near.length > 0 ? near : usable
      let chosen = nearest(pool2, target)
      const lastTwoSame = notes.length >= 2 && notes[notes.length - 1].midi === chosen && notes[notes.length - 2].midi === chosen
      if (lastTwoSame) chosen = nearest(pool2, chosen + (random() < 0.5 ? -2 : 2))
      notes.push({ tick, midi: Math.max(low, Math.min(high, chosen)), dur: Math.max(EIGHTH, PPQ - 40), syllable: '', line: 0, velocity: accentIndex === 0 ? 88 : 78 })
      previous = chosen
    }
  }
  return notes
}

function dialectChordEvents(dialect, tonicPc, bars, sectionIndex, sectionCount, barQuarters, chordBars) {
  const specs = dialectChords(dialect, tonicPc)
  const indices = progressionForSection(dialect, sectionIndex, sectionCount)
  const perChord = Number(chordBars) > 0 ? Number(chordBars) : (bars >= 8 ? 2 : 1)
  const events = []
  let previous = null
  for (let position = 0; position < indices.length; position += 1) {
    const spec = specs[indices[position] % specs.length] || specs[0]
    const lead = voiceLead(spec.rootPc, spec.quality, previous, 48)
    previous = lead.notes
    events.push({
      name: pcToName(spec.rootPc) + (QUALITY_SUFFIX[spec.quality] || ''),
      roman: spec.label,
      degree: spec.index,
      quality: spec.quality,
      rootPc: spec.rootPc,
      inversion: lead.inversion,
      notes: lead.notes,
      startBeat: position * perChord * barQuarters,
      beats: perChord * barQuarters,
    })
  }
  return events
}

export function compose(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const plan = input.plan !== null && typeof input.plan === 'object' ? input.plan : null
  if (plan === null || !Array.isArray(plan.sections)) return { ok: false, error: '缺少制作蓝图（plan）。' }
  const spec = plan.spec || {}
  const key = parseKey(spec.key)
  const meter = meterOf(input.meter || spec.meter || '4/4')
  const barTicks = meter.barTicks
  const barQuarters = meter.barQuarters
  const dialect = findDialect(input.dialect !== undefined && input.dialect !== null ? input.dialect : (spec.dialectId || ''))
  const genreFeel = GENRE_FEEL[spec.genreId] || 'pop'
  const feel = dialect !== null ? dialect.feel : genreFeel
  const title = String(spec.title || 'untitled')
  const linesBySection = lyricsBySection(plan, input.lyricsText || '')
  const voice = input.voice !== null && typeof input.voice === 'object' ? input.voice : null
  const profileRange = voice !== null && voice.profile !== null && voice.profile !== undefined && Array.isArray(voice.profile.melodyRange)
    ? voice.profile.melodyRange
    : null
  const low = profileRange !== null ? Number(profileRange[0]) : (Number(voice && voice.rangeLow) > 0 ? Number(voice.rangeLow) : 55)
  const high = profileRange !== null ? Number(profileRange[1]) : (Number(voice && voice.rangeHigh) > 0 ? Number(voice.rangeHigh) : 76)
  const seed = Array.isArray(input.melodySeed)
    ? input.melodySeed.map(Number).filter((value) => Number.isFinite(value)).slice(0, 64)
    : []
  const seedDur = Array.isArray(input.melodySeedDur)
    ? input.melodySeedDur.map(Number).filter((value) => Number.isFinite(value)).slice(0, 64)
    : []
  const seedScope = input.seedSections === 'vocal' ? 'vocal' : 'first'
  const seededKinds = new Set()
  const seedUsable = seed.length >= 2
  const warnings = []
  const sections = []
  const allMelody = []
  const motifLog = []
  const priorByKind = {}
  let totalChords = 0

  const pool = theoryScalePitches(key.tonicPc, dialect !== null ? dialect.scale : (key.mode === 'minor' ? 'natural-minor' : 'major'), low, high)
  const effectiveScale = dialect !== null ? dialect.scale : (key.mode === 'minor' ? 'natural-minor' : 'major')
  const effectiveSteps = (SCALES[effectiveScale] || SCALES.major).steps
  const grooveTable = dialect !== null ? dialect.rhythm : (DRUM_PATTERNS[feel] || DRUM_PATTERNS.pop)
  const groove = input.groove !== undefined && input.groove !== null && GROOVES[input.groove] !== undefined ? GROOVES[input.groove] : grooveTable
  const hits = grooveHits(groove, meter.id)
  const swing = groove.hat === 'swing8' ? 0.667 : 0.5
  const poolDiffs = pool.slice(1).map((pitch, index) => pitch - pool[index]).filter((diff) => diff > 0)
  const scaleStep = modeOf(poolDiffs.length === 0 ? [2] : poolDiffs)

  // Options may come per call or be baked into the plan stored in the project.
  const variantSeed = input.variantSeed !== undefined ? input.variantSeed : (Number(spec.variantSeed) || 0)
  const voicingStyle = String(input.voicing || spec.voicing || 'auto')
  const tensionsOn = (input.tensions !== undefined ? input.tensions : spec.tensions) === true
  const bassStyle = input.bassStyle || spec.bassStyle || null
  const reharmOption = input.reharm !== undefined ? input.reharm : spec.reharm
  const reharmLog = []
  const counterpointOption = input.counterpoint !== undefined ? input.counterpoint : spec.counterpoint
  const counterLog = []
  const finalChorusUp = input.finalChorusUp !== undefined ? input.finalChorusUp : spec.finalChorusUp
  const harmonicRhythmOption = input.harmonicRhythm !== undefined ? input.harmonicRhythm : spec.harmonicRhythm
  const humanizeOption = input.humanize !== undefined ? input.humanize : spec.humanize
  const bridgeColorOption = input.bridgeColor !== undefined ? input.bridgeColor : spec.bridgeColor
  const modulation = modulationPlan(plan, { finalChorusUp, chorusLift: input.chorusLift })

  for (const section of plan.sections) {
    const random = rng(hashString(title + '|' + section.id + '|' + key.name + '|' + meter.id + '|v' + String(variantSeed)))
    const isLast = section.index === plan.sections.length - 1
    const baseTick = section.startBar * barTicks
    const shift = Number(modulation.shifts[section.index]) || 0
    const sectionTonic = ((key.tonicPc + shift) % 12 + 12) % 12
    const sectionPool = shift === 0 ? pool : theoryScalePitches(sectionTonic, effectiveScale, low, high)
    // Harmonic rhythm: how many chord changes per bar this section gets.
    const density = chordsPerBarFor(section.kind, { harmonicRhythm: harmonicRhythmOption, genreId: spec.genreId })
    const chordBars = 1 / density
    let chordEvents
    if (dialect !== null) {
      chordEvents = dialectChordEvents(dialect, sectionTonic, section.bars, section.index, plan.sections.length, barQuarters, chordBars)
    } else {
      const base = progressionFor(spec.genreId, section.index)
      const degrees = isLast ? base.slice(0, -1).concat([0]) : base
      chordEvents = chordsForSection({ key: Object.assign({}, key, { tonicPc: sectionTonic }), bars: section.bars, degrees, barQuarters, chordBars, finalDegree: isLast ? 0 : undefined }).map((chord) => ({
        name: chord.name,
        roman: chord.roman,
        degree: chord.degree,
        quality: chord.quality,
        rootPc: chord.rootPc,
        inversion: chord.inversion,
        notes: chord.notes,
        startBeat: chord.startBeat,
        beats: chord.beats,
      }))
    }
    // Bridge colouring: secondary dominant / modal mixture, then re-voice so the line stays legal.
    let bridgeChanges = []
    if (bridgeColorOption !== false && (section.kind === 'bridge' || input.bridgeColor === true) && chordEvents.length >= 3) {
      const colored = colorBridge(chordEvents, { mixture: input.bridgeMixture === true, tonicPc: sectionTonic, mode: key.mode })
      if (colored.changes.length > 0) {
        bridgeChanges = colored.changes
        let previousChord = null
        chordEvents = colored.chords.map((chord) => {
          const lead = voiceLead(chord.rootPc, chord.quality || 'maj', previousChord, 48)
          previousChord = lead.notes
          return Object.assign({}, chord, { notes: lead.notes, inversion: lead.inversion })
        })
      }
    }
    chordEvents = chordEvents.map((chord) => Object.assign({}, chord, { startTick: baseTick + chord.startBeat * PPQ }))

    // Harmonic colour 1/2: reharmonise (every rewrite is validated) and pick a voicing style.
    if (reharmOption === true && section.kind === 'bridge') {
      const result = reharmonize(chordEvents, {
        tonicPc: sectionTonic,
        mode: key.mode,
        steps: effectiveSteps,
        budget: { 'tritone-sub': 1, 'secondary-dominant': 1, mixture: 1 },
      })
      if (result.applied.length > 0) {
        chordEvents = result.chords
        for (const entry of result.applied) {
          reharmLog.push({ section: section.label, operator: entry.operator, from: entry.from, to: entry.to, reason: entry.reason })
        }
        for (const entry of result.rejected.slice(0, 2)) {
          warnings.push({ ruleId: 'compose/reharm-rejected', severity: 'info', message: section.label + '：' + entry.operator + ' 未应用 — ' + entry.reason })
        }
      }
    }
    if (voicingStyle !== 'auto') {
      let previousVoicing = null
      chordEvents = chordEvents.map((chord) => {
        const voiced = voiceChord({ rootPc: chord.rootPc, quality: chord.quality, style: voicingStyle, previous: previousVoicing, baseMidi: 48 })
        previousVoicing = voiced.notes
        return Object.assign({}, chord, { notes: voiced.notes, voicing: voiced.style })
      })
    }
    totalChords += chordEvents.length

    const ornament = dialect !== null ? (dialect.ornaments || ['none'])[section.index % (dialect.ornaments || ['none']).length] : 'none'
    let melody = smoothMelody(melodyForSection({
      section,
      pool: sectionPool,
      chords: chordEvents,
      lines: linesBySection[section.id],
      random,
      low,
      high,
      meter,
      barTicks,
    }), pool, scaleStep)

    // 哼唱种子优先：默认只改写第一个非器乐段落；seedSections='vocal' 时每种歌唱段落各写一次，
    // 同类型的重复段落仍走下面的动机发展（从种子里长出来）。
    if (seedUsable === true && section.instrumental !== true) {
      const wanted = seedScope === 'vocal' ? seededKinds.has(section.kind) === false : seededKinds.size === 0
      if (wanted === true) {
        const seeded = seedMelody(seed, { section, pool: sectionPool, low, high, barTicks, bpm: Number(spec.bpm) || 120, seedDur })
        if (seeded.length >= 2) {
          melody = seeded
          seededKinds.add(section.kind)
          warnings.push({
            ruleId: 'compose/melody-seed',
            severity: 'info',
            message: section.label + ' 旋律来自哼唱种子：' + String(seeded.length) + ' 个音（已吸附到调内音）',
          })
        }
      }
    }

    // Repeated section types inherit the first phrase's contour, developed by motif operations.
    const prior = priorByKind[section.kind]
    if (prior !== undefined && prior.melody.length >= 4 && melody.length >= 4 && section.instrumental !== true) {
      const operation = operationFor(section.kind, prior.count + 1)
      const transformed = transformContour(contourOf(prior.melody), operation, { step: scaleStep })
      melody = smoothMelody(applyContour(melody, transformed.contour, pool, { low, high }), pool, scaleStep)
      motifLog.push({ section: section.label, from: prior.sectionId, operation, detail: transformed.notes })
    }
    priorByKind[section.kind] = { melody, count: prior === undefined ? 1 : prior.count + 1, sectionId: section.label }
    melody = applyOrnaments(melody, ornament, pool)
    allMelody.push(...melody)

    // Harmonic colour 2/2: tension notes are only added once the melody exists, so they never
    // sit a minor second away from the vocal.
    if (tensionsOn === true) {
      let tensionRejected = 0
      let closest = 99
      chordEvents = chordEvents.map((chord) => {
        const span = chord.beats * PPQ
        const melodyNote = melody.find((note) => note.tick >= chord.startTick && note.tick < chord.startTick + span)
          || melody.find((note) => note.tick >= chord.startTick)
        // Keep the voicing that was already chosen; only append tension notes.
        const enriched = addTensions((chord.notes || []).slice().sort((left, right) => left - right), chord.quality, {
          rootPc: chord.rootPc,
          melodyMidi: melodyNote === undefined ? undefined : melodyNote.midi,
          minGap: 3,
        })
        for (const entry of enriched.rejected) {
          tensionRejected += 1
          const gap = Number(String(entry.reason).replace(/[^0-9]/g, ''))
          if (Number.isFinite(gap) && gap < closest) closest = gap
        }
        return Object.assign({}, chord, { notes: enriched.notes, tensions: enriched.added })
      })
      if (tensionRejected > 0) {
        warnings.push({ ruleId: 'compose/tension-rejected', severity: 'info', message: section.label + '：' + String(tensionRejected) + ' 个张力音因与旋律太近被放弃（最近的相距 ' + String(closest) + ' 半音），这是有意的取舍' })
      }
    }

    const bassPattern = dialect !== null ? dialect.bass : (BASS_PATTERNS[feel] || BASS_PATTERNS.pop)
    const bass = []
    if (bassStyle !== null) {
      // Explicit bass styles (walking / pedal / root-fifth) come from the same chord events.
      for (const note of bassLine(chordEvents, { style: bassStyle, tonicPc: sectionTonic })) {
        if (note.startTick >= baseTick + section.bars * barTicks) continue
        bass.push({ tick: note.startTick, midi: note.midi, dur: Math.max(60, note.dur - 20), velocity: 88 })
      }
    }
    for (const chord of bassStyle !== null ? [] : chordEvents) {
      const rootMidi = 36 + ((chord.notes[0] % 12) + 12) % 12
      const bassRoot = rootMidi > 47 ? rootMidi - 12 : rootMidi
      for (const [beat, length] of bassPattern) {
        if (beat >= chord.beats) continue
        const tick = chord.startTick + beat * PPQ
        if (tick >= baseTick + section.bars * barTicks) continue
        bass.push({ tick, midi: bassRoot, dur: Math.max(EIGHTH, length * PPQ - 30), velocity: 88 })
      }
    }

    const drums = []
    const hats = grooveHits(groove, meter.id).hat
    for (let bar = 0; bar < section.bars; bar += 1) {
      const barTick = baseTick + bar * barTicks
      for (const beat of hits.kick) drums.push({ tick: barTick + beat * PPQ, midi: DRUM_NOTES.kick, dur: 90, velocity: 100 })
      for (const beat of hits.snare) drums.push({ tick: barTick + beat * PPQ, midi: DRUM_NOTES.snare, dur: 90, velocity: 92 })
      for (const beat of hits.accent) drums.push({ tick: barTick + beat * PPQ, midi: DRUM_NOTES.clap, dur: 80, velocity: 74 })
      for (let index = 0; index < hats.length; index += 1) {
        const position = hats[index]
        const open = groove.hat === 'offbeat'
        drums.push({
          tick: barTick + position * PPQ,
          midi: open ? DRUM_NOTES.openHat : DRUM_NOTES.hat,
          dur: open ? 200 : 90,
          velocity: position % 1 === 0 ? 82 : 62,
        })
      }
    }

    // Counterpoint: a second independent line under (or over) the melody, in choruses and bridges only.
    let counter = []
    const wantsCounter = counterpointOption === true || (counterpointOption !== null && counterpointOption !== undefined && typeof counterpointOption === 'object')
    if (wantsCounter && melody.length >= 4 && (section.kind === 'chorus' || section.kind === 'bridge' || input.counterpointAll === true)) {
      const settings = counterpointOption === true ? {} : counterpointOption
      const written = writeCounterpoint(melody, {
        species: settings.species || '1:1',
        mode: settings.mode || 'below',
        low: 45,
        high: 64,
        steps: effectiveSteps,
        tonicPc: sectionTonic,
        seed: (Number(input.seed) || 0) + section.index,
      })
      if (written.ok === true) {
        counter = written.notes
        counterLog.push({ section: section.label, species: written.species, mode: written.mode, notes: written.notes.length, consonance: written.stats.consonance, parallels: written.stats.parallels, invertible: written.stats.invertible })
      }
    }

    // 编曲加厚（B）：副歌八度叠奏 + 和声音线（写进 counter 轨）
    const chorusBody = section.kind === 'chorus'
    if (input.double === true && chorusBody === true && melody.length >= 2) {
      const upper = []
      for (const note of melody) {
        const midi = Number(note.midi) + 12
        if (midi > 88) continue
        upper.push({
          tick: note.tick,
          midi,
          dur: note.dur,
          syllable: note.syllable,
          line: note.line,
          velocity: Math.round((Number(note.velocity) || 84) * 0.74),
          layer: 'octave',
        })
      }
      if (upper.length > 0) melody = melody.concat(upper)
    }
    if (input.harmony === true && chorusBody === true && melody.length >= 4) {
      const scalePcs = Array.isArray(sectionPool) ? [...new Set(sectionPool.map((value) => ((Math.round(value) % 12) + 12) % 12))] : []
      if (scalePcs.length >= 3) {
        const harmonyNotes = []
        for (const note of melody) {
          if (note.layer === 'octave') continue
          let pitch = Number(note.midi)
          let degrees = 0
          let guard = 0
          while (degrees < 2 && guard < 24) {
            pitch -= 1
            guard += 1
            if (scalePcs.includes(((pitch % 12) + 12) % 12)) degrees += 1
          }
          const fixed = Math.max(45, pitch)
          if (fixed >= Number(note.midi)) continue
          harmonyNotes.push({
            tick: note.tick,
            midi: fixed,
            dur: note.dur,
            syllable: '',
            line: note.line,
            velocity: Math.round((Number(note.velocity) || 84) * 0.68),
            layer: 'harmony',
          })
        }
        if (harmonyNotes.length > 0) counter = counter.concat(harmonyNotes)
      }
    }

    sections.push({
      id: section.id,
      label: section.label,
      kind: section.kind,
      bars: section.bars,
      startBar: section.startBar,
      energy: section.energy,
      instrumental: section.instrumental === true,
      chords: chordEvents,
      cadence: cadenceOf(chordEvents),
      melody,
      counter,
      bass,
      drums,
      ornament,
      shift,
      bridgeChanges,
      ticks: section.bars * barTicks,
    })
  }

  if (seedUsable === true && sections.some((section) => section.instrumental !== true) !== true) {
    warnings.push({
      ruleId: 'compose/melody-seed-unused',
      severity: 'warning',
      message: '结构里没有歌唱段（全是器乐），哼唱种子没有落点——它不会出现在成品里。到结构里加一段 Verse/Chorus，或重新生成蓝图',
    })
  }
  const harmonicRhythm = analyzeHarmonicRhythm(sections)
  for (const event of modulation.events) {
    warnings.push({ ruleId: 'compose/modulation', severity: 'info', message: event.reason + '（从第 ' + String(event.index + 1) + ' 段开始累计 +' + String(event.shift) + ' 半音）' })
  }
  if (!harmonicRhythm.consistent) {
    warnings.push({ ruleId: 'compose/harmonic-rhythm', severity: 'info', message: '和声节奏不一致（方差 ' + String(harmonicRhythm.variance) + '）：' + harmonicRhythm.hint })
  }
  for (const section of sections) {
    for (const change of section.bridgeChanges || []) {
      warnings.push({ ruleId: 'compose/bridge-color', severity: 'info', message: section.label + '：' + change.from + ' → ' + change.to + '，' + change.reason })
    }
  }

  const melodyFindings = []
  for (const section of sections) {
    const analysis = analyzeMelody(section.melody, section.chords, {})
    for (const finding of analysis.findings) {
      melodyFindings.push(Object.assign({}, finding, { where: section.label + ' · 旋律' }))
    }
  }
  const voiceLeading = checkVoiceLeading(sections.flatMap((section) => section.chords), {
    // A leading tone only exists when the actual scale contains the major 7th (not Dorian/mixolydian).
    leadingTonePc: effectiveSteps.includes(11) ? (key.tonicPc + 11) % 12 : undefined,
  })
  for (const finding of melodyFindings.slice(0, 6)) {
    warnings.push({ ruleId: finding.ruleId, severity: 'info', message: '[' + finding.where + '] ' + finding.expected + ' / 实际 ' + finding.actual + '。' + finding.fix })
  }
  for (const finding of voiceLeading.findings) {
    warnings.push({ ruleId: finding.ruleId, severity: finding.severity === 'notice' ? 'warning' : 'info', message: '[' + finding.where + '] ' + finding.expected + ' / 实际 ' + finding.actual + '。' + finding.fix })
  }
  if (motifLog.length > 0) {
    warnings.push({ ruleId: 'compose/motif', severity: 'info', message: '动机发展：' + motifLog.map((entry) => entry.section + ' ← ' + entry.operation).join('；') })
  }

  const leaps = allMelody.filter((note, index) => index > 0 && Math.abs(note.midi - allMelody[index - 1].midi) > 7)
  if (leaps.length > 0) warnings.push({ ruleId: 'compose/leaps', severity: 'info', message: String(leaps.length) + ' 处旋律跳进超过 7 个半音；对齐歌词时会被迫换气，建议就近级进。' })
  const melodyRange = allMelody.length === 0 ? [0, 0] : [Math.min(...allMelody.map((note) => note.midi)), Math.max(...allMelody.map((note) => note.midi))]
  if (allMelody.length > 0 && (melodyRange[0] < low || melodyRange[1] > high)) {
    warnings.push({ ruleId: 'compose/range', severity: 'warning', message: '旋律超出音域 ' + noteName(low) + '–' + noteName(high) + '。' })
  }
  const vocalSectionsWithoutMelody = sections.filter((section) => section.instrumental !== true && section.melody.length === 0)
  if (vocalSectionsWithoutMelody.length > 0) {
    warnings.push({ ruleId: 'compose/no-lyrics', severity: 'warning', message: String(vocalSectionsWithoutMelody.length) + ' 个演唱段落没有歌词，旋律按器乐动机生成；先写词再作曲，音节才会对上。' })
  }
  if (voice === null) warnings.push({ ruleId: 'compose/no-voice', severity: 'info', message: '未使用声纹画像，旋律默认落在 ' + noteName(low) + '–' + noteName(high) + '；用 voice 分析一段参考人声会按真实音域生成。' })
  if (dialect !== null) {
    const bpm = Number(spec.bpm) || 120
    if (bpm < dialect.bpm[0] || bpm > dialect.bpm[1]) {
      warnings.push({ ruleId: 'compose/dialect-bpm', severity: 'warning', message: dialect.label + ' 的典型速度是 ' + dialect.bpm[0] + '–' + dialect.bpm[1] + ' BPM，当前 ' + String(bpm) + ' BPM 会失去该方言的律动感。' })
    }
    const scaleNotes = spellScale(String(spec.key || 'C').split(/\s+/)[0], dialect.scale)
    warnings.push({ ruleId: 'compose/dialect-scale', severity: 'info', message: '方言音阶：' + scaleNotes.map((note) => note.name).join(' – ') + '（' + dialect.label + '）。' + (dialect.theoryNote || '') })
  }
  if (meter.compound || meter.odd) {
    warnings.push({ ruleId: 'compose/meter', severity: 'info', message: meter.label + '：小节 ' + String(meter.barQuarters) + ' 个四分音符，重音在 ' + meter.accents.map((value) => String(value)).join(' / ') + ' 拍位置；鼓组已按该拍号投影。' })
  }
  if (groove !== null && groove.feel !== undefined && meter.compound && (groove.hat === 'swing8' || groove.hat === 'sixteenths')) {
    warnings.push({ ruleId: 'compose/groove-meter', severity: 'info', message: '这个 groove 的 ' + groove.hat + ' 细分在 ' + meter.id + ' 里会被压缩到 ' + String(meter.barQuarters) + ' 拍内，听感与原拍号不同，建议换成 ' + (meter.compound ? 'shuffle12 / bell68 / jig' : 'straight / halfTime') + '。' })
  }

  let finalSections = sections
  let humanizeStats = null
  let arrangementStats = null
  const arrangeOption = input.arrange !== undefined ? input.arrange : spec.arrange
  if (arrangeOption === true) {
    const arranged = arrangeComposition({ sections, meter }, { ppq: PPQ, fills: input.fills !== false })
    if (arranged.ok === true) {
      finalSections = arranged.composition.sections
      arrangementStats = arranged.stats
      for (const entry of arranged.findings) warnings.push(entry)
    }
  }
  const styleInput = input.style !== undefined ? input.style : spec.style
  const eraInput = input.era !== undefined ? input.era : spec.era
  const personaInput = input.persona !== undefined ? input.persona : spec.persona
  const articulationOption = (input.articulation !== undefined ? input.articulation : spec.articulation) === true
  let articulationStats = null
  if (articulationOption === true) {
    const articulated = articulateComposition({ sections: finalSections }, { ppq: PPQ })
    if (articulated.ok === true) {
      finalSections = articulated.composition.sections
      articulationStats = articulated.stats
      warnings.push({ ruleId: 'compose/articulation', severity: 'info', message: '演奏法：' + articulated.stats.bySection.map((entry) => entry.label + '←' + entry.technique).join(' · ') })
    }
  }
  let personaInfo = null
  let personaPatches = null
  if (personaInput !== undefined && personaInput !== null && personaInput !== false) {
    const resolved = typeof personaInput === 'string' ? resolvePersona(personaInput) : { ok: true, persona: personaInput }
    if (resolved.ok === true) {
      const applied = applyPersona({ sections: finalSections }, resolved.persona)
      if (applied.ok === true) {
        finalSections = applied.composition.sections
        personaInfo = applied.persona
        personaPatches = applied.patches
        for (const warning of applied.warnings) warnings.push(warning)
        warnings.push({ ruleId: 'compose/persona', severity: 'info', message: '人设「' + applied.persona.label + '」→ 音色 ' + Object.entries(applied.patches).map(([stem, id]) => stem + ':' + id).join(' · ') })
      }
    } else {
      warnings.push({ ruleId: 'compose/persona-miss', severity: 'warning', message: '人设没有匹配：' + String(resolved.error || '') })
    }
  }
  if (humanizeOption !== undefined && humanizeOption !== null && humanizeOption !== false) {
    const templateId = typeof humanizeOption === 'string' ? humanizeOption : (input.template || undefined)
    const result = humanizeComposition({ sections: finalSections, bpm: Number(spec.bpm) || 120, meter }, { template: templateId, groove: groove.id, seed: input.seed })
    if (result.ok === true) {
      finalSections = result.composition.sections
      humanizeStats = result.stats
      warnings.push({ ruleId: 'compose/humanize', severity: 'info', message: '人性化：' + String(result.stats.template) + '（swing ' + String(result.stats.swing8) + '）；' + Object.entries(result.stats.stems).map(([stem, bucket]) => stem + ' 偏移 ≤ ' + String(bucket.maxShiftTicks) + ' ticks').join(' · ') })
    }
  }

  const styleInfo = styleInput === undefined || styleInput === null || styleInput === false
    ? null
    : findStyle(typeof styleInput === 'string' ? styleInput : (styleInput.id || ''))
  if (styleInfo !== null) {
    warnings.push({ ruleId: 'compose/style', severity: 'info', message: '风格「' + styleInfo.label + '」→ 音色基线 ' + Object.entries(styleInfo.patches).map(([stem, id]) => stem + ':' + id).join(' · ') })
  }
  return {
    ok: true,
    key: { name: key.name, label: key.label, mode: key.mode, tonicPc: key.tonicPc },
    meter: { id: meter.id, label: meter.label, beats: meter.beats, unit: meter.unit, barQuarters, barTicks, accents: meter.accents, compound: meter.compound, odd: meter.odd },
    groove: { feel: groove.feel || feel, hat: groove.hat || 'none', swing, kick: hits.kick, snare: hits.snare, accent: hits.accent },
    dialect: dialect === null ? null : { id: dialect.id, label: dialect.label, family: dialect.family, scale: dialect.scale, ornaments: dialect.ornaments, bpm: dialect.bpm },
    scaleLabel: dialect === null ? null : spellScale(String(spec.key || 'C').split(/\s+/)[0], dialect.scale).map((note) => note.name).join(' – '),
    title,
    bpm: Number(spec.bpm) || 120,
    feel,
    style: styleInfo === null ? null : (styleInfo.id || null),
    era: eraInput === undefined || eraInput === null ? null : String(eraInput),
    persona: personaInfo,
    patches: personaPatches !== null ? personaPatches : (styleInfo !== null ? Object.assign({}, styleInfo.patches) : (dialect !== null && dialect !== undefined && dialect.patches !== undefined
      ? Object.assign({}, dialect.patches)
      : { chords: 'pad-warm', bass: 'bass-finger', melody: 'lead-modern', counter: 'lead-modern', drums: 'kit-tight' })),
    sections: finalSections,
    arrange: { double: input.double === true, harmony: input.harmony === true },
    humanize: humanizeStats,
    arrangement: arrangementStats,
    articulation: articulationStats,
    voicing: { style: voicingStyle, tensions: tensionsOn },
    bassStyle,
    reharm: reharmLog,
    totals: {
      bars: sections.reduce((sum, section) => sum + section.bars, 0),
      chords: totalChords,
      melodyNotes: allMelody.length,
      range: melodyRange,
      rangeLabel: noteName(melodyRange[0]) + '–' + noteName(melodyRange[1]),
    },
    chart: chordChartMarkdown(sections, key.label),
    motif: motifLog,
    modulation: { events: modulation.events, shifts: modulation.shifts },
    harmonicRhythm,
    voiceLeading: { stats: voiceLeading.stats, findings: voiceLeading.findings },
    melodyFindings,
    warnings,
  }
}

export function renderComposition(composition) {
  if (composition === null || composition === undefined || composition.ok !== true) return '# 作曲\n\n没有结果。'
  const lines = []
  lines.push('# 作曲 · ' + composition.title + ' · ' + composition.key.label + ' · ' + composition.bpm + ' BPM · ' + (composition.meter ? composition.meter.id : '4/4'))
  lines.push('')
  if (composition.dialect !== null && composition.dialect !== undefined) {
    lines.push('- 方言 **' + composition.dialect.label + '**（' + composition.dialect.family + '）· 音阶 ' + String(composition.scaleLabel || ''))
  }
  if (composition.groove !== undefined) {
    lines.push('- Groove `' + String(composition.groove.feel) + '` · hat ' + String(composition.groove.hat) + ' · swing ' + String(composition.groove.swing))
  }
  lines.push('- 段落 ' + composition.sections.length + ' · 小节 ' + composition.totals.bars + ' · 和弦 ' + composition.totals.chords + ' · 旋律音 ' + composition.totals.melodyNotes + ' · 音域 ' + composition.totals.rangeLabel)
  lines.push('')
  lines.push('| 段落 | 和弦 | 终止 | 旋律音 | 装饰 |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const section of composition.sections) {
    lines.push('| ' + section.label + ' | ' + section.chords.map((chord) => chord.name + '(' + chord.roman + ')').join(' – ') + ' | ' + section.cadence.label + ' | ' + String(section.melody.length) + ' | ' + String(section.ornament || '—') + ' |')
  }
  if (composition.warnings.length > 0) {
    lines.push('')
    for (const entry of composition.warnings) lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.message)
  }
  return lines.join('\n')
}
