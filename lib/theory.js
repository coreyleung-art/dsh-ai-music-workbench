// Music theory core: scales and modes, letter-accurate spelling, chord construction,
// roman-numeral / functional analysis, key identification, transposition, tuning maths.

export const NOTE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const ACCIDENTAL_OFFSET = { 'bb': -2, 'b': -1, '': 0, '#': 1, '##': 2 }
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

/**
 * Scale registry. `steps` are semitone offsets from the tonic.
 * `harmony: true` means tertian chords can be stacked inside the scale.
 */
export const SCALES = {
  major: { label: '大调', family: 'diatonic', steps: [0, 2, 4, 5, 7, 9, 11], harmony: true, brightness: 1 },
  'natural-minor': { label: '自然小调', family: 'diatonic', steps: [0, 2, 3, 5, 7, 8, 10], harmony: true, brightness: -1 },
  'harmonic-minor': { label: '和声小调', family: 'diatonic', steps: [0, 2, 3, 5, 7, 8, 11], harmony: true, brightness: -1 },
  'melodic-minor': { label: '旋律小调', family: 'diatonic', steps: [0, 2, 3, 5, 7, 9, 11], harmony: true, brightness: -1 },
  dorian: { label: '多利亚', family: 'church', steps: [0, 2, 3, 5, 7, 9, 10], harmony: true, brightness: 0 },
  phrygian: { label: '弗里几亚', family: 'church', steps: [0, 1, 3, 5, 7, 8, 10], harmony: true, brightness: -2 },
  lydian: { label: '利底亚', family: 'church', steps: [0, 2, 4, 6, 7, 9, 11], harmony: true, brightness: 2 },
  mixolydian: { label: '混合利底亚', family: 'church', steps: [0, 2, 4, 5, 7, 9, 10], harmony: true, brightness: 1 },
  locrian: { label: '洛克里亚', family: 'church', steps: [0, 1, 3, 5, 6, 8, 10], harmony: true, brightness: -3 },
  'pentatonic-major': { label: '大调五声（宫）', family: 'pentatonic', steps: [0, 2, 4, 7, 9], harmony: false, brightness: 1, parent: 'major' },
  'pentatonic-minor': { label: '小调五声（羽）', family: 'pentatonic', steps: [0, 3, 5, 7, 10], harmony: false, brightness: -1, parent: 'natural-minor' },
  blues: { label: '蓝调音阶', family: 'blues', steps: [0, 3, 5, 6, 7, 10], harmony: false, brightness: -1, parent: 'natural-minor', spelling: 'flat' },
  hirajoshi: { label: '都节（平调子）', family: 'japanese', steps: [0, 2, 3, 7, 8], harmony: false, brightness: -2, parent: 'natural-minor' },
  yo: { label: '琉球音阶', family: 'japanese', steps: [0, 2, 5, 7, 9], harmony: false, brightness: 0, parent: 'major' },
  hijaz: { label: 'Hijaz（阿拉伯）', family: 'maqam', steps: [0, 1, 4, 5, 7, 8, 10], harmony: false, brightness: -1, parent: 'phrygian', spelling: 'sharp' },
  bhairav: { label: 'Bhairav（印度）', family: 'indian', steps: [0, 1, 4, 5, 7, 8, 11], harmony: false, brightness: -1, parent: 'harmonic-minor', spelling: 'sharp' },
  kafi: { label: 'Kafi（印度）', family: 'indian', steps: [0, 2, 3, 5, 7, 9, 10], harmony: false, brightness: -1, parent: 'dorian' },
  rast: { label: 'Rast（阿拉伯，近似）', family: 'maqam', steps: [0, 2, 4, 5, 7, 9, 11], harmony: false, brightness: 1, parent: 'major', approximation: '三级与七级在中东是中立音（约四分之一音），这里用大调近似' },
  bayati: { label: 'Bayati（阿拉伯，近似）', family: 'maqam', steps: [0, 1, 3, 5, 7, 8, 10], harmony: false, brightness: -1, parent: 'phrygian', spelling: 'sharp', approximation: '二级是半降音，这里用降二度近似' },
  saba: { label: 'Saba（阿拉伯，近似）', family: 'maqam', steps: [0, 1, 3, 4, 7, 8, 10], harmony: false, brightness: -2, parent: 'phrygian', spelling: 'sharp', approximation: '四级是降四级（非降五度），实测听感介于两者之间' },
  slendro: { label: 'Slendro（印尼，近似）', family: 'indonesian', steps: [0, 2, 4, 7, 9], harmony: false, brightness: 0, parent: 'pentatonic-major', approximation: '五等分八度（每级约 240 音分），这里用五声音阶近似' },
  pelog: { label: 'Pelog（印尼，近似）', family: 'indonesian', steps: [0, 1, 3, 7, 8, 10], harmony: false, brightness: -1, parent: 'natural-minor', approximation: '七声音级不等分，这里用 12-TET 近似' },
  kora: { label: 'Kora 五声（西非）', family: 'african', steps: [0, 2, 4, 7, 9], harmony: false, brightness: 0, parent: 'pentatonic-major' },
  'phrygian-dominant': { label: '弗里几亚属（西班牙）', family: 'maqam', steps: [0, 1, 4, 5, 7, 8, 10], harmony: false, brightness: -1, parent: 'phrygian', spelling: 'sharp' },
  'whole-tone': { label: '全音阶', family: 'symmetric', steps: [0, 2, 4, 6, 8, 10], harmony: false, brightness: 2 },
  'octatonic': { label: '八音阶（全半）', family: 'symmetric', steps: [0, 2, 3, 5, 6, 8, 9, 11], harmony: false, brightness: 0 },
}

export const QUALITY_INTERVALS = {
  maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
  sus2: [0, 2, 7], sus4: [0, 5, 7], '5': [0, 7],
  maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], '7': [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9],
  add9: [0, 4, 7, 14], '9': [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], '7sus4': [0, 5, 7, 10],
}

export const QUALITY_SUFFIX = {
  maj: '', min: 'm', dim: '°', aug: '+', sus2: 'sus2', sus4: 'sus4', '5': '5',
  maj7: 'maj7', min7: 'm7', '7': '7', m7b5: 'ø7', dim7: '°7', '6': '6', m6: 'm6',
  add9: 'add9', '9': '9', m9: 'm9', '7sus4': '7sus4',
}

/** Chord quality from a stack of semitone intervals above the root. */
export function qualityOfIntervals(intervals) {
  const key = intervals.join(',')
  for (const [quality, shape] of Object.entries(QUALITY_INTERVALS)) {
    if (shape.join(',') === key) return quality
  }
  return null
}

export function parseNote(name) {
  const text = String(name || '').trim()
  const match = /^([A-Ga-g])(##|#|bb|b)?/.exec(text)
  if (match === null) return { name: 'C', letter: 0, accidental: 0, pc: 0 }
  const letterIndex = NOTE_LETTERS.indexOf(match[1].toUpperCase())
  const accidental = ACCIDENTAL_OFFSET[match[2] || ''] || 0
  const pc = ((LETTER_SEMITONES[NOTE_LETTERS[letterIndex]] + accidental) % 12 + 12) % 12
  return { name: NOTE_LETTERS[letterIndex] + (match[2] || ''), letter: letterIndex, accidental, pc }
}

export function pcToName(pc, preferFlats) {
  const index = ((Math.round(pc) % 12) + 12) % 12
  const sharpNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const flatNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
  return (preferFlats ? flatNames : sharpNames)[index]
}

/** Spell a pitch with a forced letter, returning the accidental needed to reach `pc`. */
export function spellWithLetter(letterIndex, pc) {
  const natural = LETTER_SEMITONES[NOTE_LETTERS[letterIndex]]
  let diff = ((pc - natural) % 12 + 12) % 12
  if (diff > 6) diff -= 12
  if (Math.abs(diff) > 2) return pcToName(pc)
  const accidental = diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff)
  return NOTE_LETTERS[letterIndex] + accidental
}

export function scaleOf(scaleId) {
  return SCALES[scaleId] || SCALES.major
}

export function midiToNote(midi) {
  const value = Math.round(Number(midi) || 0)
  return pcToName(((value % 12) + 12) % 12) + String(Math.floor(value / 12) - 1)
}

export function noteToMidi(name) {
  const parsed = parseNote(name)
  const octave = /(-?\d+)\s*$/.exec(String(name || ''))
  const value = octave === null ? 4 : Number(octave[1])
  return parsed.pc + (value + 1) * 12
}

export function midiToHz(midi) {
  return 440 * Math.pow(2, (Number(midi) - 69) / 12)
}

export function hzToMidi(hz) {
  const value = Number(hz)
  if (!(value > 0)) return null
  return 69 + 12 * Math.log2(value / 440)
}

export function centsBetween(hzA, hzB) {
  if (!(hzA > 0) || !(hzB > 0)) return null
  return 1200 * Math.log2(hzB / hzA)
}

/** Move a spelled note by semitones while keeping its letter: Eb +1 → E, D +1 → D#. */
export function shiftNoteName(name, semitones) {
  const parsed = parseNote(name)
  const targetPc = ((parsed.pc + Math.round(Number(semitones) || 0)) % 12 + 12) % 12
  return spellWithLetter(parsed.letter, targetPc)
}

/**
 * Letter-correct scale spelling.
 * Diatonic scales spell by letter per degree; derived scales inherit their parent's spelling
 * and only the chromatic notes get an accidental, which is how notation actually does it.
 */
export function spellScale(tonicName, scaleId) {
  const tonic = parseNote(tonicName)
  const scale = scaleOf(scaleId)
  if (typeof scale.parent === 'string' && SCALES[scale.parent] !== undefined) {
    const parent = spellScale(tonicName, scale.parent)
    const byPc = new Map(parent.map((note) => [note.pc, note]))
    return scale.steps.map((offset, degree) => {
      const pc = ((tonic.pc + offset) % 12 + 12) % 12
      const direct = byPc.get(pc)
      if (direct !== undefined) return { degree, pc, offset, name: direct.name, label: degree + 1, borrowed: false }
      let best = null
      for (const note of parent) {
        let delta = ((pc - note.pc) % 12 + 12) % 12
        if (delta > 6) delta -= 12
        const flatBias = scale.spelling === 'flat'
        if (best === null
          || Math.abs(delta) < Math.abs(best.delta)
          || (Math.abs(delta) === Math.abs(best.delta) && (flatBias ? delta < best.delta : delta > best.delta))) {
          best = { note, delta }
        }
      }
      const name = best === null ? pcToName(pc) : shiftNoteName(best.note.name, best.delta)
      return { degree, pc, offset, name, label: degree + 1, borrowed: true }
    })
  }
  return scale.steps.map((offset, degree) => {
    const pc = ((tonic.pc + offset) % 12 + 12) % 12
    const letterIndex = (tonic.letter + degree) % 7
    return { degree, pc, offset, name: spellWithLetter(letterIndex, pc), label: degree + 1, borrowed: false }
  })
}

export function scalePitches(tonicPc, scaleId, lowMidi, highMidi) {
  const scale = scaleOf(scaleId)
  const pcs = new Set(scale.steps.map((step) => ((tonicPc + step) % 12 + 12) % 12))
  const out = []
  for (let midi = Math.max(0, lowMidi); midi <= Math.min(127, highMidi); midi += 1) {
    if (pcs.has(((midi % 12) + 12) % 12)) out.push(midi)
  }
  return out
}

/**
 * Tertian chords inside a scale. Returns [] for scales that do not support tertian harmony.
 */
export function diatonicChords(tonicName, scaleId, options) {
  const input = options || {}
  const scale = scaleOf(scaleId)
  if (scale.harmony !== true) return []
  const tonic = parseNote(tonicName)
  const steps = scale.steps
  const size = input.seventh === true ? 4 : 3
  const chords = []
  for (let degree = 0; degree < steps.length; degree += 1) {
    const intervals = []
    for (let index = 0; index < size; index += 1) {
      const position = degree + index * 2
      const octave = Math.floor(position / steps.length) * 12
      intervals.push(steps[position % steps.length] + octave - steps[degree])
    }
    const quality = qualityOfIntervals(intervals) || 'maj'
    const rootPc = ((tonic.pc + steps[degree]) % 12 + 12) % 12
    const rootName = spellWithLetter((tonic.letter + degree) % 7, rootPc)
    const roman = romanForDegree(degree, quality, scaleId)
    chords.push({
      degree,
      rootPc,
      rootName,
      quality,
      intervals,
      symbol: rootName + QUALITY_SUFFIX[quality],
      roman,
      degreeLabel: degree + 1,
    })
  }
  return chords
}

export function romanForDegree(degree, quality, scaleId) {
  const numeral = ROMAN[degree] || String(degree + 1)
  const lower = quality === 'min' || quality === 'min7' || quality === 'm7b5' || quality === 'dim' || quality === 'dim7' || quality === 'm6'
  const base = lower ? numeral.toLowerCase() : numeral
  const suffix = quality === 'dim' ? '°'
    : quality === 'dim7' ? '°7'
      : quality === 'm7b5' ? 'ø7'
        : quality === 'aug' ? '+'
          : quality === 'maj7' ? 'maj7'
            : quality === 'min7' ? '7'
              : quality === '7' ? '7'
                : ''
  void scaleId
  return base + suffix
}

/** Semitone stack for a chord quality, starting at a tonic pitch class. */
export function chordNotes(rootPc, quality, baseMidi) {
  const intervals = QUALITY_INTERVALS[quality] || QUALITY_INTERVALS.maj
  const base = baseMidi === undefined ? 48 : baseMidi
  const root = base + ((((rootPc - (base % 12)) % 12) + 12) % 12)
  return intervals.map((interval) => root + interval)
}

/** How many voice pairs move in parallel fifths or octaves between two voicings. */
export function parallelCount(before, after) {
  const left = (Array.isArray(before) ? before : []).slice().sort((a, b) => a - b)
  const right = (Array.isArray(after) ? after : []).slice().sort((a, b) => a - b)
  const size = Math.min(left.length, right.length)
  let count = 0
  for (let low = 0; low < size; low += 1) {
    for (let high = low + 1; high < size; high += 1) {
      const intervalBefore = ((left[high] - left[low]) % 12 + 12) % 12
      const intervalAfter = ((right[high] - right[low]) % 12 + 12) % 12
      const motionLow = right[low] - left[low]
      const motionHigh = right[high] - left[high]
      if (motionLow !== 0 && motionHigh !== 0 && Math.sign(motionLow) === Math.sign(motionHigh)
        && intervalBefore === intervalAfter && (intervalBefore === 7 || intervalBefore === 0)) count += 1
    }
  }
  return count
}

/** Pick the voicing whose voices move least, avoiding parallel fifths/octaves and crossings. */
export function voiceLead(rootPc, quality, previous, baseMidi) {
  const size = (QUALITY_INTERVALS[quality] || QUALITY_INTERVALS.maj).length
  const inversions = size >= 3 ? 3 : 1
  const bases = [baseMidi === undefined ? 48 : baseMidi, (baseMidi === undefined ? 48 : baseMidi) + 12]
  let best = null
  for (const base of bases) {
    const notes = chordNotes(rootPc, quality, base)
    for (let inversion = 0; inversion < inversions; inversion += 1) {
      const rotated = notes.slice(inversion).concat(notes.slice(0, inversion).map((note) => note + 12)).sort((a, b) => a - b)
      const movement = Array.isArray(previous) && previous.length > 0
        ? rotated.reduce((sum, note, index) => sum + Math.abs(note - (previous[index] || note)), 0)
        : 0
      const parallels = parallelCount(previous, rotated)
      // Voices crossing (new bass above the old top) reads as a mistake, so it is penalised hard.
      const crossing = Array.isArray(previous) && previous.length > 0 && rotated[0] > previous[previous.length - 1]
      const average = rotated.reduce((sum, note) => sum + note, 0) / Math.max(1, rotated.length)
      const registerPenalty = average < 46 ? (46 - average) * 2 : average > 70 ? (average - 70) * 2 : 0
      const cost = movement + parallels * 24 + (crossing ? 30 : 0) + registerPenalty
      if (best === null || cost < best.cost) best = { notes: rotated, inversion, cost, movement, parallels, crossing }
    }
  }
  return best || { notes: chordNotes(rootPc, quality, baseMidi), inversion: 0, cost: 0, movement: 0, parallels: 0, crossing: false }
}

const DEGREE_FUNCTION_MAJOR = ['T', 'S', 'T', 'S', 'D', 'T', 'D']
const DEGREE_FUNCTION_MINOR = ['T', 'S', 'T', 'S', 'D', 'S', 'D']

export function functionOfDegree(degree, scaleId) {
  const scale = scaleOf(scaleId)
  const table = scale.brightness >= 0 ? DEGREE_FUNCTION_MAJOR : DEGREE_FUNCTION_MINOR
  return table[degree] || '—'
}

/**
 * Describe one chord against a key. Non-diatonic chords get a chromatic numeral with b/#.
 */
export function analyzeChordAgainstKey(rootPc, quality, keyName, scaleId) {
  const tonic = parseNote(keyName)
  const scale = scaleOf(scaleId)
  const relative = ((rootPc - tonic.pc) % 12 + 12) % 12
  const degree = scale.steps.indexOf(relative)
  const suffix = QUALITY_SUFFIX[quality] || ''
  const name = spellWithLetter(0, rootPc) // overwritten below by callers who know the spelling
  void name
  const chordName = pcToName(rootPc) + suffix
  if (degree >= 0) {
    return {
      roman: romanForDegree(degree, quality, scaleId),
      degree,
      diatonic: true,
      function: functionOfDegree(degree, scaleId),
      symbol: chordName,
    }
  }
  // Nearest scale degree, labelled as borrowed
  let nearest = 0
  let bestDistance = 99
  for (let index = 0; index < scale.steps.length; index += 1) {
    const distance = Math.min(Math.abs(scale.steps[index] - relative), 12 - Math.abs(scale.steps[index] - relative))
    if (distance < bestDistance) { bestDistance = distance; nearest = index }
  }
  const delta = ((relative - scale.steps[nearest]) % 12 + 12) % 12
  const prefix = delta <= 6 ? '#' : 'b'
  return {
    roman: prefix + (ROMAN[nearest] || '?').toLowerCase() + suffix,
    degree: nearest,
    diatonic: false,
    function: 'S/D（借用）',
    symbol: chordName,
  }
}

export function cadenceType(chords) {
  const list = Array.isArray(chords) ? chords : []
  if (list.length === 0) return { type: 'none', label: '—' }
  const last = list[list.length - 1]
  const before = list[list.length - 2]
  if (before === undefined) return { type: 'static', label: '单和弦' }
  if (last.degree === 0 && before.degree === 4) return { type: 'authentic', label: 'V–I 正格终止' }
  if (last.degree === 0 && before.degree === 3) return { type: 'plagal', label: 'IV–I 变格终止' }
  if (last.degree === 0) return { type: 'authentic', label: '回主终止' }
  if (last.degree === 4) return { type: 'half', label: '半终止（停在 V）' }
  if (last.degree === 5 && before.degree === 3) return { type: 'plagal', label: '变格终止（IV–vi）' }
  return { type: 'open', label: '开放终止（不落主）' }
}

/**
 * Heuristic key/mode identification from a 12-slot pitch-class histogram.
 * Weights follow how strongly a scale degree implies its tonic; this is a ranking aid, not an oracle.
 */
export function identifyKey(histogram, options) {
  const input = options || {}
  const counts = Array.isArray(histogram) ? histogram : []
  if (counts.length !== 12) return { ok: false, error: '需要 12 个音级的权重数组。' }
  const total = counts.reduce((sum, value) => sum + (Number(value) || 0), 0)
  if (!(total > 0)) return { ok: false, error: '权重全为 0。' }
  const DEGREE_WEIGHT = { 7: [1, 0.45, 0.72, 0.5, 0.88, 0.62, 0.4], 5: [1, 0.55, 0.7, 0.78, 0.5] }
  const candidates = input.scales || ['major', 'natural-minor', 'dorian', 'mixolydian', 'pentatonic-major', 'pentatonic-minor', 'hijaz', 'blues']
  const scored = []
  for (let tonic = 0; tonic < 12; tonic += 1) {
    for (const scaleId of candidates) {
      const scale = scaleOf(scaleId)
      const weights = DEGREE_WEIGHT[scale.steps.length] || DEGREE_WEIGHT[7]
      let score = 0
      for (let degree = 0; degree < scale.steps.length; degree += 1) {
        const pc = (tonic + scale.steps[degree]) % 12
        score += (Number(counts[pc]) || 0) * (weights[degree] || 0.5)
      }
      for (let pc = 0; pc < 12; pc += 1) {
        if (!scale.steps.includes(((pc - tonic) % 12 + 12) % 12)) score -= (Number(counts[pc]) || 0) * 0.6
      }
      scored.push({ tonicPc: tonic, key: pcToName(tonic) + ' ' + scaleId, scaleId, label: pcToName(tonic) + ' ' + scale.label, score: score / total })
    }
  }
  scored.sort((a, b) => b.score - a.score)
  const top = scored[0]
  const second = scored[1]
  return {
    ok: true,
    best: top,
    alternatives: scored.slice(1, 4),
    confidence: top !== undefined && second !== undefined ? Math.round((top.score - second.score) * 100) / 100 : null,
    caveat: '按音级权重排序的启发式判断，不是功能分析结论；和声进行与终止式才是确定性证据。',
  }
}

export function transposeNotes(notes, semitones) {
  const shift = Math.round(Number(semitones) || 0)
  return (Array.isArray(notes) ? notes : []).map((note) => {
    if (typeof note === 'number') return note + shift
    if (note !== null && typeof note === 'object' && Number.isFinite(Number(note.midi))) return Object.assign({}, note, { midi: Number(note.midi) + shift })
    return note
  })
}

const INTERVAL_NAMES = {
  0: 'P1', 1: 'm2', 2: 'M2', 3: 'm3', 4: 'M3', 5: 'P4', 6: 'TT', 7: 'P5', 8: 'm6', 9: 'M6', 10: 'm7', 11: 'M7', 12: 'P8',
}

export function intervalName(semitones) {
  const value = Math.abs(Math.round(Number(semitones) || 0))
  const octave = Math.floor(value / 12)
  const simple = INTERVAL_NAMES[value % 12] || '?'
  return octave === 0 ? simple : simple + '(+' + octave + ' oct)'
}

/** Chord symbol for a set of sounding notes (root assumed to be the lowest). */
export function symbolOfNotes(notes) {
  const list = (Array.isArray(notes) ? notes : []).map((note) => Math.round(Number(note))).filter((note) => Number.isFinite(note))
  if (list.length === 0) return { symbol: '—', rootPc: null, quality: null }
  const root = list[0]
  const intervals = Array.from(new Set(list.map((note) => ((note - root) % 12 + 12) % 12))).sort((a, b) => a - b)
  const quality = qualityOfIntervals(intervals)
  return {
    symbol: pcToName(((root % 12) + 12) % 12) + (quality === null ? '(?)' : QUALITY_SUFFIX[quality]),
    rootPc: ((root % 12) + 12) % 12,
    quality,
    intervals,
  }
}

/** Pitch-class histogram from MIDI notes or note names. */
export function pitchHistogram(notes) {
  const counts = new Array(12).fill(0)
  for (const note of Array.isArray(notes) ? notes : []) {
    const value = typeof note === 'number' ? note : (typeof note === 'string' ? noteToMidi(note) : NaN)
    if (Number.isFinite(value)) counts[((Math.round(value) % 12) + 12) % 12] += 1
  }
  return counts
}

export function listScales() {
  return Object.entries(SCALES).map(([id, scale]) => ({
    id,
    label: scale.label,
    family: scale.family,
    steps: scale.steps,
    noteCount: scale.steps.length,
    harmony: scale.harmony === true,
  }))
}

const SUFFIX_TO_QUALITY = [
  ['maj7', 'maj7'], ['M7', 'maj7'], ['maj9', 'maj7'], ['m7b5', 'm7b5'], ['ø7', 'm7b5'], ['ø', 'm7b5'],
  ['dim7', 'dim7'], ['°7', 'dim7'], ['dim', 'dim'], ['°', 'dim'], ['aug', 'aug'], ['+', 'aug'],
  ['m9', 'm9'], ['m7', 'min7'], ['min7', 'min7'], ['min', 'min'], ['m6', 'm6'],
  ['7sus4', '7sus4'], ['sus4', 'sus4'], ['sus2', 'sus2'], ['sus', 'sus4'],
  ['add9', 'add9'], ['9', '9'], ['7', '7'], ['6', '6'], ['5', '5'], ['m', 'min'],
]

/** Parse a chord symbol such as `F#m7`, `Bb`, `C7sus4` into root + quality. */
export function parseChordSymbol(text) {
  const raw = String(text || '').trim()
  const match = /^([A-Ga-g])([#b]?)\s*(.*)$/.exec(raw)
  if (match === null) return { symbol: raw, ok: false, rootPc: null, quality: null }
  const root = parseNote(match[1] + (match[2] || ''))
  const suffix = match[3] || ''
  let quality = 'maj'
  let known = suffix === ''
  if (suffix !== '') {
    // `M7` and `m7` differ only by case, so that one comparison stays case-sensitive.
    const found = SUFFIX_TO_QUALITY.find(([symbol]) => symbol === suffix || (symbol !== 'M7' && suffix.toLowerCase() === symbol.toLowerCase()))
    if (found !== undefined) { quality = found[1]; known = true }
  }
  return { symbol: raw, ok: true, rootPc: root.pc, rootName: root.name, quality, suffix, known, interval: QUALITY_INTERVALS[quality] || QUALITY_INTERVALS.maj }
}

/** Guess the scale/mode from a key string like "D hijaz" or "F# minor". */
export function inferScaleFromKey(keyName) {
  const text = String(keyName || '').toLowerCase()
  for (const id of Object.keys(SCALES)) {
    if (text.includes(id)) return id
  }
  if (/minor|min|小调/.test(text)) return 'natural-minor'
  if (/major|maj|大调/.test(text)) return 'major'
  return 'major'
}

/** Roman-numeral / functional analysis of a chord list against a key. */
export function analyzeProgression(symbols, keyName, scaleId) {
  const tonic = parseNote(keyName)
  const scale = scaleId || inferScaleFromKey(keyName)
  const analysis = (Array.isArray(symbols) ? symbols : []).map((symbol) => {
    const parsed = parseChordSymbol(symbol)
    if (parsed.ok !== true) return { symbol, ok: false, roman: '—', diatonic: false, function: '—', degree: null }
    const described = analyzeChordAgainstKey(parsed.rootPc, parsed.quality, keyName, scale)
    // Keep the spelling the caller used; `canonicalSymbol` holds the normalised form.
    return Object.assign({ symbol, ok: true, rootPc: parsed.rootPc, quality: parsed.quality, intervals: parsed.interval }, described, { symbol, canonicalSymbol: described.symbol })
  })
  const chromatic = analysis.filter((entry) => entry.ok === true && entry.diatonic === false)
  const degrees = analysis.filter((entry) => entry.degree !== null && entry.degree !== undefined).map((entry) => ({ degree: entry.degree }))
  return {
    key: keyName,
    scale,
    tonicPc: tonic.pc,
    analysis,
    cadence: cadenceType(degrees),
    chromatic: chromatic.map((entry) => entry.symbol + '→' + entry.roman),
    functions: analysis.map((entry) => entry.function).join(' — '),
    caveat: '罗马数字相对当前调式（不是相对大调），所以 Hijaz 的 bII 在这里写作 II；方言和弦池用的是 bII 这类相对大调的写法。',
  }
}
