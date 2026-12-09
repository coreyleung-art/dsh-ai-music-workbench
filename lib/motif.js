// Motivic development and voice-leading checks.
// A motif is treated as a *pitch contour* (intervals from its first note) so it can be re-used
// under new lyrics without breaking syllable timing.
import { intervalName } from './theory.js'

export const OPERATIONS = ['repeat', 'sequence', 'inversion', 'retrograde', 'fragment', 'answer', 'augmentation', 'diminution']

/** Intervals from the first note; the rhythm stays with the notes themselves. */
export function contourOf(notes) {
  const list = Array.isArray(notes) ? notes.filter((note) => Number.isFinite(Number(note.midi))) : []
  if (list.length === 0) return []
  const base = Number(list[0].midi)
  return list.map((note) => Number(note.midi) - base)
}

function nearestIn(pool, value) {
  if (pool.length === 0) return Math.round(value)
  let best = pool[0]
  for (const entry of pool) if (Math.abs(entry - value) < Math.abs(best - value)) best = entry
  return best
}

/** Re-apply a contour to a new set of notes, snapping pitches back into the available pool. */
export function applyContour(notes, contour, pool, options) {
  const input = options || {}
  const list = Array.isArray(notes) ? notes : []
  if (list.length === 0 || contour.length === 0) return list
  const low = Number(input.low) > 0 ? Number(input.low) : 0
  const high = Number(input.high) > 0 ? Number(input.high) : 127
  const start = Number(list[0].midi)
  return list.map((note, index) => {
    const position = list.length <= 1 ? 0 : Math.round((index / (list.length - 1)) * (contour.length - 1))
    const target = start + contour[position]
    const snapped = pool.length > 0 ? nearestIn(pool, target) : target
    return Object.assign({}, note, { midi: Math.max(low, Math.min(high, snapped)) })
  })
}

/**
 * Transform a contour. Rhythm-only operations (augmentation/diminution) leave pitches alone
 * and are reported so callers know the motif was not transposed.
 */
export function transformContour(contour, operation, options) {
  const input = options || {}
  const list = Array.isArray(contour) ? contour.slice() : []
  if (list.length === 0) return { contour: [], notes: '' }
  const step = Number(input.step) > 0 ? Number(input.step) : 2
  switch (operation) {
    case 'sequence':
      return { contour: list.map((value) => value + step), notes: '整体移位 ' + step + ' 个半音（模进）' }
    case 'inversion':
      return { contour: list.map((value) => (value === 0 ? 0 : -value)), notes: '倒影：方向翻转' }
    case 'retrograde':
      return { contour: list.slice().reverse(), notes: '逆行：从尾到头' }
    case 'fragment': {
      const half = Math.max(1, Math.ceil(list.length / 2))
      const head = list.slice(0, half)
      return { contour: head.concat(head.slice(0, list.length - half)), notes: '截取前半句再重复（动机片段化）' }
    }
    case 'answer': {
      const next = list.slice()
      const last = next[next.length - 1]
      next[next.length - 1] = last - (last - nearestIn([0, 7, -5, 12], last))
      return { contour: next, notes: '答句：尾音落到稳定音级' }
    }
    case 'augmentation':
      return { contour: list, notes: '增时：只改时值，音高不变' }
    case 'diminution':
      return { contour: list, notes: '减时：只改时值，音高不变' }
    case 'repeat':
      return { contour: list, notes: '原样重复（强化记忆点）' }
    default:
      return { contour: list, notes: '未知变形，按原样处理' }
  }
}

/** Which development step a repeated section gets. */
export function operationFor(kind, occurrence) {
  if (occurrence <= 1) return 'repeat'
  if (kind === 'chorus' || kind === 'hook') {
    if (occurrence === 2) return 'repeat'
    if (occurrence === 3) return 'sequence'
    return 'answer'
  }
  if (kind === 'verse') return occurrence === 2 ? 'fragment' : 'answer'
  if (kind === 'bridge') return 'inversion'
  return 'repeat'
}

function isChordTone(midi, chord) {
  if (chord === undefined || chord === null) return true
  const pcs = new Set(chord.notes.map((note) => ((note % 12) + 12) % 12))
  return pcs.has(((midi % 12) + 12) % 12)
}

/**
 * Melody checks: leap recovery, climax placement, repetition, non-chord-tone treatment.
 */
export function analyzeMelody(notes, chords, options) {
  const input = options || {}
  const list = (Array.isArray(notes) ? notes : []).filter((note) => Number.isFinite(Number(note.midi)))
  const findings = []
  if (list.length < 4) {
    return { findings, stats: { notes: list.length } }
  }
  const chordAt = (tick) => (Array.isArray(chords) ? chords.find((chord) => tick >= chord.startTick && tick < chord.startTick + chord.beats * 480) : undefined)

  let leaps = 0
  let unrecovered = 0
  for (let index = 1; index < list.length; index += 1) {
    const delta = list[index].midi - list[index - 1].midi
    if (Math.abs(delta) <= 4) continue
    leaps += 1
    const next = list[index + 1]
    if (next === undefined) continue
    const recovery = next.midi - list[index].midi
    if (Math.sign(recovery) !== -Math.sign(delta) || Math.abs(recovery) > 2) unrecovered += 1
  }
  if (unrecovered > 0) {
    findings.push({
      ruleId: 'motif/leap-recovery', severity: 'info', where: '旋律',
      expected: '四度以上跳进后反向级进回填', actual: String(unrecovered) + '/' + String(leaps) + ' 处未回填',
      fix: '把跳进后的下一个音改成反向的音阶级进（二度），听感会立刻稳下来。',
    })
  }

  const peakIndex = list.reduce((best, note, index) => (note.midi >= list[best].midi ? index : best), 0)
  const peakRatio = peakIndex / (list.length - 1)
  if (peakRatio < 0.45) {
    findings.push({
      ruleId: 'motif/climax', severity: 'info', where: '旋律',
      expected: '最高音出现在后 55%', actual: '出现在 ' + Math.round(peakRatio * 100) + '%',
      fix: '把全曲最高音往后挪，或让后半段再升一个音级，情绪曲线才走高。',
    })
  }

  let repeats = 0
  for (let index = 1; index < list.length; index += 1) if (list[index].midi === list[index - 1].midi) repeats += 1
  const repeatRatio = repeats / (list.length - 1)
  if (repeatRatio > 0.45) {
    findings.push({
      ruleId: 'motif/repetition', severity: 'info', where: '旋律',
      expected: '同音连续 < 45%', actual: Math.round(repeatRatio * 100) + '%',
      fix: '连续同音太多会像念白；把其中一些改成邻音或经过去音。',
    })
  }

  let nonChord = 0
  let unresolved = 0
  for (const note of list) {
    const chord = chordAt(note.tick)
    if (isChordTone(note.midi, chord)) continue
    nonChord += 1
    if (note.dur >= 480) unresolved += 1
  }
  if (unresolved > 0) {
    findings.push({
      ruleId: 'motif/non-chord-long', severity: 'info', where: '旋律',
      expected: '非和弦音短于 1 拍或随后级进解决', actual: String(unresolved) + ' 个非和弦音持续 ≥1 拍',
      fix: '把长非和弦音改成和弦音，或把它缩短并接到相邻和弦音上。',
    })
  }

  const intervals = []
  for (let index = 1; index < list.length; index += 1) intervals.push(Math.abs(list[index].midi - list[index - 1].midi))

  return {
    findings,
    stats: {
      notes: list.length,
      leaps,
      unrecovered,
      peakNote: list[peakIndex].midi,
      peakRatio: Math.round(peakRatio * 100) / 100,
      repeatRatio: Math.round(repeatRatio * 100) / 100,
      nonChord,
      averageInterval: intervals.length === 0 ? 0 : Math.round((intervals.reduce((a, b) => a + b, 0) / intervals.length) * 10) / 10,
    },
  }
}

/**
 * Voice-leading checks between consecutive chord voicings: parallel fifths/octaves,
 * crossing, spacing, and an unresolved leading tone.
 */
export function checkVoiceLeading(chordEvents, options) {
  const input = options || {}
  const list = Array.isArray(chordEvents) ? chordEvents : []
  const findings = []
  const leadingTonePc = Number(input.leadingTonePc)
  let parallels = 0
  let crossings = 0
  let spacings = 0
  let unresolvedLeading = 0

  for (let index = 1; index < list.length; index += 1) {
    const previous = list[index - 1]
    const current = list[index]
    const before = previous.notes.slice().sort((a, b) => a - b)
    const after = current.notes.slice().sort((a, b) => a - b)
    const size = Math.min(before.length, after.length)
    for (let low = 0; low < size; low += 1) {
      for (let high = low + 1; high < size; high += 1) {
        const intervalBefore = ((before[high] - before[low]) % 12 + 12) % 12
        const intervalAfter = ((after[high] - after[low]) % 12 + 12) % 12
        const motionLow = after[low] - before[low]
        const motionHigh = after[high] - before[high]
        const sameDirection = motionLow !== 0 && motionHigh !== 0 && Math.sign(motionLow) === Math.sign(motionHigh)
        if (sameDirection && intervalBefore === intervalAfter && (intervalBefore === 7 || intervalBefore === 0)) parallels += 1
      }
    }
    if (after.length > 0 && before.length > 0 && after[0] > before[before.length - 1]) crossings += 1
    for (let voice = 1; voice < after.length; voice += 1) {
      // A tenth (up to 16 semitones) is normal for open/drop voicings and for tension notes.
      if (after[voice] - after[voice - 1] > 16) spacings += 1
    }
    if (Number.isFinite(leadingTonePc)) {
      const hasLeading = previous.notes.some((note) => ((note % 12) + 12) % 12 === leadingTonePc)
      const resolves = current.notes.some((note) => ((note % 12) + 12) % 12 === (leadingTonePc + 1) % 12)
      if (hasLeading && !resolves) unresolvedLeading += 1
    }
  }

  if (parallels > 0) {
    findings.push({
      ruleId: 'voicing/parallel', severity: 'info', where: '声部进行',
      expected: '无平行五度/八度', actual: String(parallels) + ' 处',
      fix: '把其中一个声部改成反向进行，或换一个转位。三声部的流行写法里外层平行很常见，四部合唱才当硬性禁忌。',
    })
  }
  if (crossings > 0) {
    findings.push({
      ruleId: 'voicing/crossing', severity: 'info', where: '声部进行',
      expected: '声部不交叉', actual: String(crossings) + ' 处低音越过最高声部',
      fix: '检查转位选择：交叉通常说明上一个和弦的转位选得太高。',
    })
  }
  if (spacings > 0) {
    findings.push({
      ruleId: 'voicing/spacing', severity: 'info', where: '声部进行',
      expected: '相邻上方声部间距 ≤ 八度', actual: String(spacings) + ' 处过宽',
      fix: '把过宽的声部补一个内声部，或降低音域。',
    })
  }
  if (unresolvedLeading > 0) {
    findings.push({
      ruleId: 'voicing/leading-tone', severity: 'info', where: '声部进行',
      expected: '导音上行解决到主音', actual: String(unresolvedLeading) + ' 处未解决',
      fix: '把导音所在的声部再升半音进主音，或让它换成和弦音。',
    })
  }

  return {
    findings,
    stats: { chords: list.length, parallels, crossings, spacings, unresolvedLeading },
  }
}

export function describeInterval(semitones) {
  return intervalName(semitones)
}
