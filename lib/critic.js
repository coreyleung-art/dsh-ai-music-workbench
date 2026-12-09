// A comparable quality score for a composition: six axes, 0–100, with findings.
// This is a ranking heuristic for choosing between candidates — not an artistic verdict.
import { SCALES } from './theory.js'
import { checkCounterpoint } from './counterpoint.js'

export const AXES = ['harmony', 'voiceLeading', 'melody', 'groove', 'arrangement', 'counterpoint', 'lyricFit']

// counterpoint carries weight 0 for now: it is reported, not scored, until enough material exists
// to calibrate it (adding weight would shift every existing score).
const DEFAULT_WEIGHTS = { harmony: 0.25, voiceLeading: 0.2, melody: 0.2, groove: 0.15, arrangement: 0.15, counterpoint: 0, lyricFit: 0.05 }

const GENRE_WEIGHTS = {
  'hip-hop-trap': { harmony: 0.15, voiceLeading: 0.1, melody: 0.15, groove: 0.3, arrangement: 0.2, lyricFit: 0.1 },
  house: { harmony: 0.15, voiceLeading: 0.1, melody: 0.1, groove: 0.35, arrangement: 0.25, lyricFit: 0.05 },
  techno: { harmony: 0.12, voiceLeading: 0.08, melody: 0.1, groove: 0.4, arrangement: 0.25, lyricFit: 0.05 },
  'indie-folk': { harmony: 0.25, voiceLeading: 0.2, melody: 0.25, groove: 0.05, arrangement: 0.15, lyricFit: 0.1 },
  cinematic: { harmony: 0.3, voiceLeading: 0.2, melody: 0.15, groove: 0.05, arrangement: 0.3, lyricFit: 0 },
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function round(value, digits) {
  const factor = Math.pow(10, digits === undefined ? 0 : digits)
  return Math.round(value * factor) / factor
}

function pearson(a, b) {
  const length = Math.min(a.length, b.length)
  if (length < 2) return 0
  const meanA = a.reduce((sum, value) => sum + value, 0) / length
  const meanB = b.reduce((sum, value) => sum + value, 0) / length
  let num = 0
  let denA = 0
  let denB = 0
  for (let index = 0; index < length; index += 1) {
    const da = a[index] - meanA
    const db = b[index] - meanB
    num += da * db
    denA += da * da
    denB += db * db
  }
  if (denA <= 0 || denB <= 0) return 0
  return num / Math.sqrt(denA * denB)
}

function finding(axis, score, where, expected, actual, fix) {
  const severity = score < 45 ? 'block' : score < 70 ? 'warning' : 'info'
  return { ruleId: 'critic/' + axis, severity, axis, where, expected, actual, fix, score: round(score) }
}

function effectiveScaleSteps(composition) {
  const dialectScale = composition.dialect !== null && composition.dialect !== undefined ? composition.dialect.scale : null
  if (dialectScale !== null && SCALES[dialectScale] !== undefined) return SCALES[dialectScale].steps
  return SCALES[composition.key && composition.key.mode === 'minor' ? 'natural-minor' : 'major'].steps
}

/** Harmony axis: diatonic ratio (per section key), cadence landing, modulation resolution. */
function harmonyAxis(composition) {
  const steps = effectiveScaleSteps(composition)
  const tonicPc = Number(composition.key && composition.key.tonicPc) || 0
  const sections = composition.sections || []
  let chords = 0
  let chromatic = 0
  for (const section of sections) {
    // A modulated section is judged against its own tonic, otherwise the key lift reads as chromaticism.
    const sectionTonic = ((tonicPc + (Number(section.shift) || 0)) % 12 + 12) % 12
    for (const chord of section.chords || []) {
      chords += 1
      const rootPc = Number(chord.rootPc)
      if (!Number.isFinite(rootPc)) continue
      const relative = ((rootPc - sectionTonic) % 12 + 12) % 12
      if (!steps.includes(relative)) chromatic += 1
    }
  }
  const ratio = chords === 0 ? 0 : chromatic / chords
  const last = sections[sections.length - 1]
  const cadenceType = last && last.cadence ? last.cadence.type : 'none'
  const cadencePenalty = cadenceType === 'authentic' ? 0 : cadenceType === 'plagal' ? 5 : cadenceType === 'half' ? 8 : cadenceType === 'static' ? 6 : 12
  const shifted = sections.some((section) => Number(section.shift) > 0)
  const resolved = shifted ? (Array.isArray(last && last.chords) && last.chords.length > 0 && Number(last.chords[last.chords.length - 1].degree) === 0) : true
  const score = clamp(100 - ratio * 220 - cadencePenalty - (resolved ? 0 : 8), 0, 100)
  return {
    score,
    detail: {
      chords,
      chromatic,
      chromaticRatio: round(ratio, 2),
      cadence: cadenceType,
      cadenceLabel: last && last.cadence ? last.cadence.label : '—',
      modulationResolved: resolved,
    },
  }
}

/** Voice-leading axis from the stats compose already produced. */
function voiceLeadingAxis(composition) {
  const stats = (composition.voiceLeading && composition.voiceLeading.stats) || { parallels: 0, crossings: 0, spacings: 0, unresolvedLeading: 0 }
  const penalty = stats.parallels * 4 + stats.crossings * 6 + stats.spacings * 3 + stats.unresolvedLeading * 4
  return { score: clamp(100 - penalty, 0, 100), detail: stats }
}

/** Melody axis: findings from analyzeMelody + tessitura fit against the voice profile. */
function melodyAxis(composition, voice) {
  const findings = Array.isArray(composition.melodyFindings) ? composition.melodyFindings : []
  const weights = { 'motif/leap-recovery': 4, 'motif/climax': 3, 'motif/repetition': 3, 'motif/non-chord-long': 2 }
  let penalty = 0
  const counts = {}
  for (const entry of findings) {
    const weight = weights[entry.ruleId] === undefined ? 1 : weights[entry.ruleId]
    penalty += weight
    counts[entry.ruleId] = (counts[entry.ruleId] || 0) + 1
  }
  let tessitura = null
  const range = voice !== null && voice !== undefined && voice.profile !== undefined && Array.isArray(voice.profile.melodyRange)
    ? voice.profile.melodyRange
    : null
  const totals = composition.totals || {}
  if (range !== null && Array.isArray(totals.range) && totals.range[1] > totals.range[0]) {
    const low = Number(range[0])
    const high = Number(range[1])
    const outside = Math.max(0, low - totals.range[0]) + Math.max(0, totals.range[1] - high)
    tessitura = { low, high, outside }
    penalty += outside * 3
  }
  return { score: clamp(100 - penalty, 0, 100), detail: { findings: counts, tessitura, range: totals.rangeLabel } }
}

/** Groove axis: are the drums landing on the metre, is the hat density sane, is it too straight. */
function grooveAxis(composition) {
  const sections = Array.isArray(composition.sections) ? composition.sections : []
  const meter = composition.meter || { barQuarters: 4, accents: [0, 2] }
  const accents = new Set((meter.accents || [0]).map((value) => Math.round(value * 4)))
  let hits = 0
  let onBeat = 0
  let strong = 0
  let hats = 0
  let bars = 0
  let fills = 0
  for (const section of sections) {
    bars += Number(section.bars) || 0
    for (const note of section.drums || []) {
      const midi = Number(note.midi)
      if (midi === 42 || midi === 46) { hats += 1; continue }
      if (note.fill === true) { fills += 1; continue }
      hits += 1
      const within = note.tick % (Number(meter.barTicks) || 1920)
      const slot = Math.round((within / 480) * 4)
      // Any quarter beat counts as "on the beat"; a metric accent counts for more.
      if (slot % 4 === 0) onBeat += 1
      if (accents.has(slot)) strong += 1
    }
  }
  const onBeatShare = hits === 0 ? 0 : onBeat / hits
  const accentShare = hits === 0 ? 0 : strong / hits
  const hatDensity = bars === 0 ? 0 : hats / bars
  let score = 40 + onBeatShare * 45 + accentShare * 15
  // 16th-note hats are idiomatic for trap/house, so the free band is wide before it costs anything.
  if (hatDensity > 18) score -= (hatDensity - 18) * 2
  if (hatDensity < 2) score -= (2 - hatDensity) * 8
  if (hits === 0) score = 0
  return { score: clamp(score, 0, 100), detail: { hits, onBeatShare: round(onBeatShare, 2), accentShare: round(accentShare, 2), hatDensity: round(hatDensity, 1), fills } }
}

/** Arrangement axis: does density follow the energy curve, and is there contrast between sections. */
function arrangementAxis(composition) {
  const sections = Array.isArray(composition.sections) ? composition.sections : []
  if (sections.length < 2) return { score: 50, detail: { sections: sections.length } }
  const energies = []
  const densities = []
  for (const section of sections) {
    const bars = Math.max(1, Number(section.bars) || 1)
    // Transitions (fills) are not part of the groove density: they sit between sections.
    const drumNotes = (section.drums || []).filter((note) => note.fill !== true).length
    const notes = (section.melody || []).length + (section.bass || []).length + drumNotes
      + (section.chords || []).reduce((sum, chord) => sum + (chord.notes || []).length, 0)
    energies.push(Number(section.energy) || 50)
    densities.push(notes / bars)
  }
  const correlation = pearson(energies, densities)
  const mean = energies.reduce((sum, value) => sum + value, 0) / energies.length
  const variance = energies.reduce((sum, value) => sum + (value - mean) ** 2, 0) / energies.length
  const contrast = Math.sqrt(variance)
  // Transitions are arrangement value even though they are not groove density.
  const arrangement = composition.arrangement
  const boundaries = Math.max(1, sections.length - 1)
  let transition = 0
  if (arrangement !== null && arrangement !== undefined && Array.isArray(arrangement.fills)) {
    transition = Math.min(10, (arrangement.fills.length / boundaries) * 10)
  } else if (sections.length >= 4) {
    transition = -6
  }
  const score = clamp(40 + Math.max(0, correlation) * 45 + Math.min(1, contrast / 25) * 15 + transition, 0, 100)
  return { score, detail: { correlation: round(correlation, 2), contrast: round(contrast, 1), transition: round(transition, 1) } }
}

function weightsFor(spec) {
  const genreWeights = GENRE_WEIGHTS[String(spec.genreId || '')]
  return Object.assign({}, DEFAULT_WEIGHTS, genreWeights || {})
}

/**
 * Score a composition. `qc` is optional: when the lyrics were analysed, the lyric-fit axis
 * uses that score; otherwise the axis is neutral and says so.
 */
export function critique(options) {
  const input = options || {}
  const composition = input.composition
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const plan = input.plan || {}
  const spec = plan.spec || {}
  const weights = Object.assign({}, weightsFor(spec), input.weights || {})
  const harmony = harmonyAxis(composition)
  const voiceLeading = voiceLeadingAxis(composition)
  const melody = melodyAxis(composition, input.voice || null)
  const groove = grooveAxis(composition)
  const arrangement = arrangementAxis(composition)
  const qc = input.qc !== null && typeof input.qc === 'object' ? input.qc : null
  const lyricFit = qc === null
    ? { score: 60, detail: { note: '未做歌词体检，按中性计' } }
    : { score: clamp(Number(qc.score) || 0, 0, 100), detail: { verdict: qc.verdict, findings: (qc.findings || []).length } }
  // Counterpoint is reported only: neutral when no second voice was written.
  const counterSections = (composition.sections || []).filter((section) => (section.counter || []).length > 0)
  let counterpoint
  if (counterSections.length === 0) {
    counterpoint = { score: 60, detail: { note: '没有写对位线，按中性计（不计入总分）' } }
  } else {
    const perSection = counterSections.map((section) => {
      // Infer the register: the counter line may sit below the melody (the usual choice).
      const counterMean = section.counter.reduce((sum, note) => sum + note.midi, 0) / Math.max(1, section.counter.length)
      const melodyNotes = section.melody || []
      const melodyMean = melodyNotes.length === 0 ? counterMean + 12 : melodyNotes.reduce((sum, note) => sum + note.midi, 0) / melodyNotes.length
      const report = checkCounterpoint(section.counter, melodyNotes, { upperIsCounter: counterMean >= melodyMean })
      return { label: section.label, consonance: report.consonance, parallels: report.parallels, crossings: report.crossings }
    })
    const parallels = perSection.reduce((sum, entry) => sum + entry.parallels, 0)
    const crossings = perSection.reduce((sum, entry) => sum + entry.crossings, 0)
    const consonance = perSection.reduce((sum, entry) => sum + entry.consonance, 0) / perSection.length
    counterpoint = { score: clamp(consonance * 100 - parallels * 12 - crossings * 8, 0, 100), detail: { sections: perSection.length, consonance: Math.round(consonance * 100) / 100, parallels, crossings } }
  }
  const axes = { harmony, voiceLeading, melody, groove, arrangement, counterpoint, lyricFit }
  const weightSum = AXES.reduce((sum, axis) => sum + (weights[axis] || 0), 0) || 1
  let total = 0
  for (const axis of AXES) total += (axes[axis].score || 0) * (weights[axis] || 0)
  const score = round(total / weightSum, 1)

  const findings = []
  for (const axis of AXES) {
    const entry = axes[axis]
    // Axes with weight 0 are reported in `axes` but never become findings: they do not score.
    if ((weights[axis] || 0) <= 0) continue
    if (entry.score >= 80) continue
    const advice = {
      harmony: '减少调外和弦，或在段落末尾把最后一个和弦落回主和弦',
      voiceLeading: '换一个转位让声部少走平行五八度，并避免低音越过最高声部',
      melody: '把跳进后的下一个音改成反向级进，并把最高音挪到后半段',
      groove: '把重音放回拍点，hat 密度控制在每小节 2–10 之间',
      arrangement: '让音符密度跟着能量曲线走：高能量段落加层，低能量段落减层',
      counterpoint: '强拍用 3/6/8 度，把经过音放到弱位，并检查平行五八度',
      lyricFit: '先做歌词体检，修掉音节与押韵的问题',
    }[axis] || '按这一轴的期望值调整'
    findings.push(finding(axis, entry.score, axis, '≥ 80', String(round(entry.score, 1)), advice))
  }

  return {
    ok: true,
    score,
    grade: score >= 85 ? 'A' : score >= 75 ? 'B' : score >= 65 ? 'C' : score >= 50 ? 'D' : 'E',
    axes: Object.fromEntries(AXES.map((axis) => [axis, { score: round(axes[axis].score, 1), detail: axes[axis].detail }])),
    weights,
    findings,
    note: '这是候选排序用的启发式，不是艺术评价：分数只说明"在这套规则下更规整"，不说明更好听。',
  }
}

/** A/B comparison between two critiques, axis by axis. */
export function compareCritiques(before, after) {
  if (before === null || after === null || before.ok !== true || after.ok !== true) {
    return { ok: false, error: '需要两份成功的评分。' }
  }
  const delta = {}
  for (const axis of AXES) delta[axis] = round((after.axes[axis] ? after.axes[axis].score : 0) - (before.axes[axis] ? before.axes[axis].score : 0), 1)
  const improved = AXES.filter((axis) => delta[axis] > 0)
  return {
    ok: true,
    before: before.score,
    after: after.score,
    delta: round(after.score - before.score, 1),
    byAxis: delta,
    improved,
    verdict: after.score - before.score > 2 ? 'better' : after.score - before.score < -2 ? 'worse' : 'neutral',
  }
}

export function renderCritique(critiqueResult) {
  if (critiqueResult === null || critiqueResult === undefined || critiqueResult.ok !== true) return '# 评分\n\n没有结果。'
  const lines = ['# 质量评分 · **' + String(critiqueResult.score) + ' / 100**（' + String(critiqueResult.grade) + '）', '']
  lines.push('| 轴 | 分 | 详情 |')
  lines.push('| --- | --- | --- |')
  for (const axis of AXES) {
    const entry = critiqueResult.axes[axis]
    lines.push('| ' + axis + ' | ' + String(entry.score) + ' | ' + JSON.stringify(entry.detail) + ' |')
  }
  if ((critiqueResult.findings || []).length > 0) {
    lines.push('')
    for (const entry of critiqueResult.findings) lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix)
  }
  lines.push('')
  lines.push('> ' + String(critiqueResult.note || ''))
  return lines.join('\n')
}
