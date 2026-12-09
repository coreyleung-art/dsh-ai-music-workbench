// Two-voice counterpoint: rules, species writing, invertibility and imitation.
// The generator is a local search over scale tones with a cost function built from the rules,
// so every note it writes can be checked (and rejected) by the same rules afterwards.
import { SCALES } from './theory.js'

export const SPECIES = ['1:1', '2:1', '4:1', 'syncopated', 'mixed']

const CONSONANT = new Set([0, 3, 4, 7, 8, 9])   // unison, 3rd, 4th, 5th, 6th, octave
const PERFECT = new Set([0, 7])                  // unison, fifth (octave folded)
const STEP = new Set([1, 2])                     // semitone / whole tone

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

export function scalePitchesInRange(low, high, options) {
  const input = options || {}
  const steps = Array.isArray(input.steps) && input.steps.length > 0 ? input.steps : SCALES.major.steps
  const tonicPc = Number(input.tonicPc) || 0
  const out = []
  for (let midi = Math.max(0, low); midi <= Math.min(127, high); midi += 1) {
    if (steps.includes((((midi - tonicPc) % 12) + 12) % 12)) out.push(midi)
  }
  return out
}

export function intervalClass(a, b) {
  return (((Math.abs(a - b)) % 12) + 12) % 12
}

export function isConsonant(a, b) {
  return CONSONANT.has(intervalClass(a, b))
}

export function isPerfect(a, b) {
  return PERFECT.has(intervalClass(a, b))
}

/** Rules check between two lines. The lines are aligned by tick, not by index. */
export function checkCounterpoint(notes, cantus, options) {
  const input = options || {}
  const upperIsCounter = input.upperIsCounter !== false
  const list = Array.isArray(notes) ? notes.slice().sort((left, right) => left.tick - right.tick) : []
  const base = Array.isArray(cantus) ? cantus.slice().sort((left, right) => left.tick - right.tick) : []
  const cantusAt = (tick) => {
    let found = null
    for (const note of base) {
      const start = Number(note.tick) || 0
      const end = start + (Number(note.dur) || 480)
      if (tick >= start && tick < end) return note
      if (start <= tick) found = note
    }
    return found
  }
  const onsetTicks = new Set(base.map((note) => Number(note.tick) || 0))
  const findings = []
  let parallels = 0
  let crossings = 0
  let dissonant = 0
  let strongTotal = 0
  let strongDissonant = 0
  let tooWide = 0
  let leaps = 0
  let total = 0
  let previous = null
  for (const note of list) {
    const tick = Number(note.tick) || 0
    const counter = Number(note.midi)
    const anchor = cantusAt(tick)
    if (anchor === null || !Number.isFinite(counter)) continue
    const cantusNote = Number(anchor.midi)
    total += 1
    const isStrong = onsetTicks.has(tick)
    if (isStrong) {
      strongTotal += 1
      if (!isConsonant(counter, cantusNote)) strongDissonant += 1
    }
    if (!isConsonant(counter, cantusNote)) dissonant += 1
    if (upperIsCounter ? counter < cantusNote : counter > cantusNote) crossings += 1
    if (Math.abs(counter - cantusNote) > 19) tooWide += 1
    if (previous !== null) {
      const counterMotion = Math.sign(counter - previous.counter)
      const cantusMotion = Math.sign(cantusNote - previous.cantus)
      if (isPerfect(previous.counter, previous.cantus) && isPerfect(counter, cantusNote) && counterMotion === cantusMotion && counterMotion !== 0) parallels += 1
      if (Math.abs(counter - previous.counter) > 5) leaps += 1
    }
    previous = { counter, cantus: cantusNote }
  }
  const consonance = strongTotal === 0 ? 0 : (strongTotal - strongDissonant) / strongTotal
  const overall = total === 0 ? 0 : (total - dissonant) / total
  if (parallels > 0) findings.push({ ruleId: 'counter/parallel', severity: 'block', where: '对位', expected: '无平行五度/八度', actual: String(parallels) + ' 处', fix: '改一个声部的方向或换一个转位。' })
  if (crossings > 0) findings.push({ ruleId: 'counter/crossing', severity: 'block', where: '对位', expected: '两声部不交叉', actual: String(crossings) + ' 处', fix: '把对位声部移高/移低一个八度，或换候选音。' })
  if (consonance < 0.8) findings.push({ ruleId: 'counter/consonance', severity: 'warning', where: '对位', expected: '强拍协和率 ≥ 80%', actual: Math.round(consonance * 100) + '%', fix: '强拍上优先 3/6/8 度，把经过音放到弱位。' })
  if (tooWide > 0) findings.push({ ruleId: 'counter/spacing', severity: 'info', where: '对位', expected: '间距 ≤ 19 半音', actual: String(tooWide) + ' 处过宽', fix: '把对位声部拉近，或让主旋律换八度。' })
  return {
    ok: true, parallels, crossings, dissonant, tooWide, leaps, total,
    consonance: Math.round(consonance * 100) / 100,
    overall: Math.round(overall * 100) / 100,
    strongTotal,
    findings,
  }
}

/**
 * Move the counter line by `semitones` and re-check.
 * Classical invertibility is about parallel perfect intervals: crossing after inversion only means
 * the register no longer fits, which is a range question, not a writing error.
 */
export function invertible(notes, cantus, options) {
  const input = options || {}
  const semitones = Number(input.semitones) || -12
  const shifted = (Array.isArray(notes) ? notes : []).map((note) => Object.assign({}, note, { midi: Number(note.midi) + semitones }))
  const report = checkCounterpoint(shifted, cantus, { upperIsCounter: semitones > 0 })
  return Object.assign({ semitones, shifted, legal: report.parallels === 0 }, report)
}

/** Imitation / canon entry: copy the subject later and optionally transpose it. */
export function imitate(subject, options) {
  const input = options || {}
  const delayTicks = Number(input.delayTicks) || 0
  const semitones = Number(input.semitones) || 0
  const notes = (Array.isArray(subject) ? subject : []).map((note) => ({
    tick: Number(note.tick) + delayTicks,
    dur: Number(note.dur) || 240,
    midi: Number(note.midi) + semitones,
    velocity: Number(note.velocity) || 70,
    imitation: true,
  }))
  return { ok: true, notes, delayTicks, semitones, count: notes.length }
}

/**
 * Write one counter line against a cantus firmus.
 * @param {Array<{tick:number,midi:number,dur:number}>} cantus
 * @param {{species?:string, mode?:'above'|'below', low?:number, high?:number, steps?:number[], tonicPc?:number, seed?:number}} options
 */
export function writeCounterpoint(cantus, options) {
  const input = options || {}
  const base = Array.isArray(cantus) ? cantus.slice().sort((left, right) => left.tick - right.tick) : []
  if (base.length < 2) return { ok: false, error: '需要至少两个音的 cantus。' }
  const species = SPECIES.includes(input.species) ? input.species : '1:1'
  const above = input.mode !== 'below'
  const low = Number(input.low) || (above ? 60 : 45)
  const high = Number(input.high) || (above ? 81 : 64)
  const pool = scalePitchesInRange(low, high, { steps: input.steps, tonicPc: input.tonicPc })
  if (pool.length < 4) return { ok: false, error: '可用音集太小：检查音域与音阶。' }
  const random = rng(hashString(String(input.seed || 0) + '|' + species + '|' + (above ? 'up' : 'down')))
  const ratio = species === '2:1' ? 2 : species === '4:1' ? 4 : 1
  const notes = []
  let previous = null
  let previousCantus = null
  let previousInterval = null

  for (let index = 0; index < base.length; index += 1) {
    const anchor = base[index]
    const holds = species === 'syncopated' ? 2 : 1
    const repeats = species === 'mixed' ? (index % 2 === 0 ? 1 : 2) : ratio
    for (let step = 0; step < repeats; step += 1) {
      const tick = anchor.tick + Math.round((step * (Number(anchor.dur) || 240)) / repeats)
      const dur = Math.round((Number(anchor.dur) || 240) / repeats)
      const strong = step === 0 && index % 2 === 0
      const candidates = pool.filter((midi) => {
        if (above ? midi <= anchor.midi : midi >= anchor.midi) return false
        if (Math.abs(midi - anchor.midi) > 19) return false
        if (previous !== null) {
          const leap = Math.abs(midi - previous)
          if (leap > 7) return false
          if (midi === previous && notes.length >= 2 && notes[notes.length - 2].midi === midi) return false
        }
        return true
      })
      if (candidates.length === 0) continue
      let best = null
      for (const midi of candidates) {
        const interval = intervalClass(midi, anchor.midi)
        let cost = 0
        // Strong beats must be consonant.
        if (strong || repeats === 1) cost += isConsonant(midi, anchor.midi) ? 0 : 14
        else cost += isConsonant(midi, anchor.midi) ? 0 : 3
        // Parallel perfect intervals are the hard rule.
        if (previous !== null && previousCantus !== null) {
          const counterMotion = Math.sign(midi - previous)
          const cantusMotion = Math.sign(anchor.midi - previousCantus)
          if (previousInterval !== null && isPerfect(previous, previousCantus) && isPerfect(midi, anchor.midi) && counterMotion === cantusMotion && counterMotion !== 0) cost += 40
        }
        // Stepwise motion is preferred; leaps need a recovery.
        if (previous !== null) {
          const distance = Math.abs(midi - previous)
          cost += distance > 4 ? (distance - 4) * 3 : 0
          if (distance > 0 && previous !== null && notes.length > 0) {
            const previousLeap = Math.abs(notes[notes.length - 1].midi - (notes[notes.length - 2] || notes[notes.length - 1]).midi)
            if (previousLeap > 4 && Math.sign(midi - previous) === Math.sign(notes[notes.length - 1].midi - (notes[notes.length - 2] || notes[notes.length - 1]).midi)) cost += 6
          }
        }
        // Prefer 3rds and 6ths in the middle of a phrase.
        if (interval === 3 || interval === 4 || interval === 8 || interval === 9) cost -= 2
        cost += random() * 0.9
        if (best === null || cost < best.cost) best = { midi, cost }
      }
      if (best === null) continue
      // Land the final note on a perfect consonance.
      const isFinal = index === base.length - 1 && step === repeats - 1
      if (isFinal && !isPerfect(best.midi, anchor.midi)) {
        const landing = candidates.filter((midi) => isPerfect(midi, anchor.midi))
        if (landing.length > 0) best = { midi: landing[0], cost: best.cost }
      }
      notes.push({ tick, dur: Math.max(60, dur - 10), midi: best.midi, velocity: strong ? 78 : 66 })
      previousCantus = anchor.midi
      previous = best.midi
      previousInterval = intervalClass(best.midi, anchor.midi)
    }
    if (holds === 2) continue
  }

  const report = checkCounterpoint(notes, base, { upperIsCounter: above })
  const inverted = invertible(notes, base, { semitones: above ? -12 : 12 })
  return {
    ok: true,
    species,
    mode: above ? 'above' : 'below',
    notes,
    stats: {
      notes: notes.length,
      consonance: report.consonance,
      parallels: report.parallels,
      crossings: report.crossings,
      leaps: report.leaps,
      range: notes.length === 0 ? null : [Math.min.apply(null, notes.map((note) => note.midi)), Math.max.apply(null, notes.map((note) => note.midi))],
      invertible: inverted.legal === true,
    },
    findings: report.findings,
    inverted: { parallels: inverted.parallels, crossings: inverted.crossings, consonance: inverted.consonance, legal: inverted.legal },
  }
}

export function renderCounterpoint(result) {
  if (result === null || result === undefined || result.ok !== true) return '# 对位\n\n❌ ' + String((result && result.error) || '失败')
  const lines = ['# 对位 · ' + String(result.species) + ' · ' + String(result.mode), '',
    '- 音符 ' + String(result.stats.notes) + ' · 协和率 ' + Math.round(result.stats.consonance * 100) + '% · 平行五八度 ' + String(result.stats.parallels) + ' · 交叉 ' + String(result.stats.crossings),
    '- 音域 ' + (result.stats.range === null ? '—' : result.stats.range.join('–')),
    '- 八度转位后：平行 ' + String(result.inverted.parallels) + ' · 交叉 ' + String(result.inverted.crossings)]
  for (const entry of result.findings || []) lines.push('- `' + entry.ruleId + '` ' + entry.expected + ' / 实际 ' + entry.actual)
  lines.push('', '> 这是规则驱动的二声部写作：先满足规则，再谈好听。它不会替你决定织体。')
  return lines.join('\n')
}
