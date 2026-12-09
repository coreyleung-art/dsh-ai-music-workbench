// Reharmonisation operators. Every rewrite is checked against the key before it is kept:
// an operator that cannot justify itself is rejected with a reason instead of silently applied.
import { QUALITY_SUFFIX, QUALITY_INTERVALS, pcToName } from './theory.js'

export const OPERATORS = ['tritone-sub', 'secondary-dominant', 'mixture']

function relativePc(rootPc, tonicPc) {
  return (((rootPc - tonicPc) % 12) + 12) % 12
}

/** A chord is legal if it is diatonic, or a dominant that resolves by fifth/tritone to the next root. */
export function legality(rootPc, nextRootPc, options) {
  const input = options || {}
  const steps = Array.isArray(input.steps) ? input.steps : [0, 2, 4, 5, 7, 9, 11]
  const tonicPc = Number(input.tonicPc) || 0
  const relative = relativePc(rootPc, tonicPc)
  if (steps.includes(relative)) return { ok: true, reason: '调内' }
  if (Number.isFinite(Number(nextRootPc))) {
    const toNext = relativePc(Number(nextRootPc), rootPc)
    if (toNext === 5) return { ok: true, reason: '上行五度解决（属功能）' }
    if (toNext === 1) return { ok: true, reason: '半音上行解决（三全音替代）' }
    if (toNext === 11) return { ok: true, reason: '半音下行解决' }
  }
  return { ok: false, reason: '既不在调内，也不向下一和弦构成属/半音解决' }
}

function withChord(base, changes) {
  const quality = changes.quality || base.quality
  return Object.assign({}, base, changes, {
    quality,
    name: pcToName(changes.rootPc !== undefined ? changes.rootPc : base.rootPc) + (QUALITY_SUFFIX[quality] || ''),
  })
}

/**
 * Apply reharmonisation operators to one section's chord events.
 * @param {Array} chords chord events with {rootPc, quality, degree, startTick, beats, notes}
 * @param {{tonicPc:number, mode:string, steps:number[], budget?:object}} options
 * @returns {{chords:Array, applied:Array, rejected:Array}}
 */
export function reharmonize(chords, options) {
  const input = options || {}
  const list = Array.isArray(chords) ? chords.map((chord) => Object.assign({}, chord)) : []
  const tonicPc = Number(input.tonicPc) || 0
  const steps = Array.isArray(input.steps) ? input.steps : [0, 2, 4, 5, 7, 9, 11]
  const budget = Object.assign({ 'tritone-sub': 1, 'secondary-dominant': 1, mixture: 1 }, input.budget || {})
  const applied = []
  const rejected = []
  const touched = new Set()
  if (list.length < 3) return { chords: list, applied, rejected }

  const tryApply = (operator, index, candidate, reason) => {
    if (touched.has(index)) {
      rejected.push({ operator, index, reason: '该和弦已被另一个算子改写，不叠加' })
      return false
    }
    if ((budget[operator] || 0) <= 0) {
      rejected.push({ operator, index, reason: '该段的 ' + operator + ' 预算已用完' })
      return false
    }
    const next = list[index + 1]
    const check = legality(candidate.rootPc, next === undefined ? undefined : Number(next.rootPc), { steps, tonicPc })
    if (check.ok !== true) {
      rejected.push({ operator, index, reason: check.reason + '（' + (candidate.name || '') + '）' })
      return false
    }
    list[index] = candidate
    touched.add(index)
    budget[operator] -= 1
    applied.push({ operator, index, from: chords[index].name, to: candidate.name, reason })
    return true
  }

  for (let index = 0; index < list.length - 1; index += 1) {
    const chord = list[index]
    const next = list[index + 1]
    const nextRoot = Number(next.rootPc)

    // 1. Tritone substitution: a dominant seventh becomes the dominant a tritone away.
    if (String(chord.quality) === '7' && Number.isFinite(nextRoot) && relativePc(nextRoot, tonicPc) === 0) {
      const subRoot = ((Number(chord.rootPc) + 6) % 12 + 12) % 12
      tryApply('tritone-sub', index, withChord(chord, { rootPc: subRoot, quality: '7', roman: 'subV7/I', tritoneSub: true }),
        '三全音替代：bII7 的低音半音下行进 I，张力换方向')
    }

    // 2. Secondary dominant: make this chord the V7 of the next one.
    //    Only chords with dominant or pre-dominant function get rewritten; vi/iii stay as they are.
    const degree = Number(chord.degree)
    const canDominate = index > 0 && Number.isFinite(nextRoot) && (!Number.isFinite(degree) || degree === 1 || degree === 4)
    if (canDominate) {
      const fifthAbove = ((nextRoot + 7) % 12 + 12) % 12
      if (Number(chord.rootPc) !== fifthAbove) {
        tryApply('secondary-dominant', index, withChord(chord, { rootPc: fifthAbove, quality: '7', roman: 'V7/' + String(next.roman || ''), secondary: true }),
          '二级属：给下一个和弦加导音拉力')
      }
    }

    // 3. Modal mixture: borrow the parallel mode's version of this chord.
    //    The decision depends on the root's distance from the tonic, not on the scale degree index.
    {
      const mode = String(input.mode || 'major')
      const rel = relativePc(Number(chord.rootPc), tonicPc)
      const quality = String(chord.quality)
      let borrowed = null
      if (mode === 'major' && rel === 5 && quality === 'maj') borrowed = { quality: 'min', label: 'iv（小下属，借自小调）' }
      if (mode === 'minor' && rel === 5 && quality === 'min') borrowed = { quality: 'maj', label: 'IV（大下属，借自大调）' }
      if (mode === 'minor' && rel === 0 && quality === 'min') borrowed = { quality: 'maj', label: 'I（皮卡迪三度）' }
      if (borrowed !== null) {
        tryApply('mixture', index, withChord(chord, { quality: borrowed.quality, roman: borrowed.label, mixture: true }),
          '调式交替：' + borrowed.label)
      }
    }
  }

  return { chords: list, applied, rejected }
}

/** Find the chords that are legal only because of a resolution — useful for reporting. */
export function explainChords(chords, options) {
  const input = options || {}
  const steps = Array.isArray(input.steps) ? input.steps : [0, 2, 4, 5, 7, 9, 11]
  const tonicPc = Number(input.tonicPc) || 0
  return (Array.isArray(chords) ? chords : []).map((chord, index, all) => {
    const next = all[index + 1]
    const check = legality(Number(chord.rootPc), next === undefined ? undefined : Number(next.rootPc), { steps, tonicPc })
    return { index, name: chord.name, ...check }
  })
}

export function renderReharm(result) {
  if (result === null || result === undefined) return '—'
  const lines = ['# 重配', '']
  if ((result.applied || []).length === 0) lines.push('- 没有应用任何算子（都未通过合法性检查或被预算挡住）')
  for (const entry of result.applied || []) {
    lines.push('- ✅ `' + entry.operator + '` 第 ' + String(entry.index + 1) + ' 个和弦：' + entry.from + ' → ' + entry.to + ' · ' + entry.reason)
  }
  for (const entry of result.rejected || []) {
    lines.push('- ⛔ `' + entry.operator + '` 第 ' + String(entry.index + 1) + ' 个和弦：' + entry.reason)
  }
  return lines.join('\n')
}

/** Total chord tones for a quality, used by tests and reporting. */
export function tonesOf(quality) {
  return (QUALITY_INTERVALS[quality] || QUALITY_INTERVALS.maj).length
}
