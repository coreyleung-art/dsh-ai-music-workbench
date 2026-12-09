// Diatonic harmony: keys, functional progressions, chord voicing with voice leading.
import { voiceLead } from './theory.js'

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11]
export const MINOR_SCALE = [0, 2, 3, 5, 7, 8, 10]
export const TRIAD = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], sus: [0, 5, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], dom7: [0, 4, 7, 10] }

const MAJOR_QUALITIES = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim']
const MINOR_QUALITIES = ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj']
const ROMAN_MAJOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const ROMAN_MINOR = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']
const DEGREE_INDEX = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 }

/** Functional progressions per genre, as scale-degree roman numerals. */
const PROGRESSIONS = {
  pop: [['I', 'V', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'IV', 'vi', 'V']],
  'indie-folk': [['I', 'IV', 'vi', 'V'], ['I', 'vi', 'IV', 'I'], ['vi', 'IV', 'I', 'V']],
  'hip-hop-trap': [['i', 'VI', 'III', 'VII'], ['i', 'VII', 'VI', 'VII'], ['i', 'iv', 'VI', 'VII']],
  'boom-bap': [['i', 'iv', 'VII', 'III'], ['i', 'VI', 'iv', 'v'], ['i', 'VII', 'i', 'iv']],
  house: [['i', 'VI', 'III', 'VII'], ['i', 'VII', 'VI', 'VII'], ['i', 'III', 'VII', 'VI']],
  techno: [['i', 'i', 'VI', 'VII'], ['i', 'VII', 'i', 'VII'], ['i', 'VI', 'i', 'VII']],
  synthwave: [['i', 'VI', 'III', 'VII'], ['i', 'VII', 'VI', 'VII'], ['i', 'VI', 'iv', 'VII']],
  lofi: [['I', 'vi', 'IV', 'V'], ['I', 'vi', 'ii', 'V'], ['vi', 'IV', 'I', 'V']],
  'alt-rock': [['i', 'VI', 'III', 'VII'], ['I', 'V', 'vi', 'IV'], ['i', 'iv', 'VI', 'V']],
  'rnb-soul': [['ii', 'V', 'I', 'vi'], ['I', 'vi', 'ii', 'V'], ['vi', 'ii', 'V', 'I']],
  cinematic: [['i', 'VI', 'III', 'VII'], ['i', 'iv', 'VI', 'V'], ['i', 'III', 'VII', 'i']],
  'k-pop': [['I', 'V', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'vi', 'IV', 'V']],
}

const NOTE_TO_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

export function parseKey(value) {
  const text = String(value || '').trim()
  const match = /^([A-Ga-g])([#b]?)\s*(major|minor|maj|min|大调|小调)?/i.exec(text)
  if (match === null) return { name: 'C major', tonicPc: 0, mode: 'major', scale: MAJOR_SCALE.slice(), label: 'C 大调' }
  const letter = match[1].toUpperCase()
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0
  const tonicPc = ((NOTE_TO_PC[letter] || 0) + accidental + 12) % 12
  const modeText = (match[3] || 'major').toLowerCase()
  const mode = modeText.startsWith('min') || modeText === '小调' ? 'minor' : 'major'
  const scale = mode === 'minor' ? MINOR_SCALE.slice() : MAJOR_SCALE.slice()
  const name = NOTE_NAMES[tonicPc] + ' ' + mode
  return { name, tonicPc, mode, scale, label: NOTE_NAMES[tonicPc] + (mode === 'minor' ? ' 小调' : ' 大调') }
}

export function noteName(midi) {
  const value = Math.round(Number(midi) || 0)
  return NOTE_NAMES[((value % 12) + 12) % 12] + String(Math.floor(value / 12) - 1)
}

export function chordName(tonicPc, mode, degreeIndex, quality) {
  const scale = mode === 'minor' ? MINOR_SCALE : MAJOR_SCALE
  const pc = (tonicPc + scale[degreeIndex]) % 12
  const suffix = quality === 'min' ? 'm' : quality === 'dim' ? '°' : quality === 'maj7' ? 'maj7' : quality === 'min7' ? 'm7' : quality === 'dom7' ? '7' : quality === 'sus' ? 'sus' : ''
  return NOTE_NAMES[pc] + suffix
}

export function romanFor(mode, degreeIndex) {
  return (mode === 'minor' ? ROMAN_MINOR : ROMAN_MAJOR)[degreeIndex] || '?'
}

export function progressionFor(genreId, variant) {
  const list = PROGRESSIONS[genreId] || PROGRESSIONS.pop
  const index = Math.abs(Number(variant) || 0) % list.length
  return list[index].map((roman) => {
    const key = roman.toLowerCase().replace('°', '')
    return DEGREE_INDEX[key] === undefined ? 0 : DEGREE_INDEX[key]
  })
}

/** Triad voicing in a middle register: inversion picks which chord tone sits in the bass. */
function voicing(rootPc, quality, inversion, baseMidi) {
  const intervals = TRIAD[quality] || TRIAD.maj
  const pitches = intervals.map((interval) => rootPc + interval)
  const rotated = pitches.slice(inversion).concat(pitches.slice(0, inversion).map((pitch) => pitch + 12)).sort((a, b) => a - b)
  const lowest = rotated[0]
  const shift = 12 * Math.ceil(((baseMidi || 48) - lowest) / 12)
  return rotated.map((pitch) => pitch + shift)
}

function distance(a, b) {
  if (!Array.isArray(b) || b.length === 0) return 0
  return a.reduce((sum, note, index) => sum + Math.abs(note - (b[index] || note)), 0)
}

/**
 * Build the chord sequence for one section.
 * @returns {{degree:number, roman:string, name:string, notes:number[], inversion:number, startBeat:number, beats:number}[]}
 */
export function chordsForSection(options) {
  const input = options || {}
  // Accept either a parsed key or its name so callers do not have to re-parse.
  const key = input.key !== null && typeof input.key === 'object' && input.key.scale !== undefined
    ? input.key
    : parseKey(input.key)
  const degrees = Array.isArray(input.degrees) && input.degrees.length > 0 ? input.degrees : [0, 4, 5, 3]
  const bars = Math.max(1, Math.round(Number(input.bars) || 4))
  const barQuarters = Number(input.barQuarters) > 0 ? Number(input.barQuarters) : 4
  const chordBars = Number(input.chordBars) > 0 ? Number(input.chordBars) : (bars >= 8 ? 2 : 1)
  const totalChords = Math.max(1, Math.ceil(bars / chordBars))
  // Without this, a sparse harmonic rhythm would never reach the final cadence chord.
  const finalDegree = Number.isInteger(Number(input.finalDegree)) && input.finalDegree !== undefined && input.finalDegree !== null
    ? Number(input.finalDegree)
    : null
  const qualities = key.mode === 'minor' ? MINOR_QUALITIES : MAJOR_QUALITIES
  const chords = []
  let previous = null
  for (let index = 0; index < totalChords; index += 1) {
    const isFinal = finalDegree !== null && index === totalChords - 1 && totalChords > 1
    const degreeIndex = isFinal ? finalDegree : degrees[index % degrees.length]
    const quality = qualities[degreeIndex] || 'maj'
    const rootPc = (key.tonicPc + key.scale[degreeIndex]) % 12
    // Shared voicing engine: least movement plus a penalty for parallel perfect intervals.
    const lead = voiceLead(rootPc, quality, previous, 48)
    previous = lead.notes
    chords.push({
      degree: degreeIndex,
      roman: romanFor(key.mode, degreeIndex),
      name: chordName(key.tonicPc, key.mode, degreeIndex, quality),
      quality,
      rootPc,
      inversion: lead.inversion,
      notes: lead.notes,
      startBeat: index * chordBars * barQuarters,
      beats: chordBars * barQuarters,
    })
  }
  return chords
}

export function cadenceOf(chords) {
  if (!Array.isArray(chords) || chords.length === 0) return { type: 'none', label: '—' }
  const last = chords[chords.length - 1]
  const before = chords[chords.length - 2]
  if (before === undefined) return { type: 'static', label: '单和弦' }
  if (last.degree === 0) return { type: 'authentic', label: '正格终止（回主）' }
  if (before.degree === 4 && last.degree === 0) return { type: 'authentic', label: 'V–I 正格终止' }
  if (last.degree === 5 && before.degree === 3) return { type: 'plagal', label: '变格终止（IV–vi）' }
  if (last.degree === 4) return { type: 'half', label: '半终止（停在 V）' }
  return { type: 'open', label: '开放终止（回落不上主）' }
}

export function chordChartMarkdown(sections, keyName) {
  const lines = []
  lines.push('# 和弦谱 · ' + keyName)
  lines.push('')
  lines.push('| 段落 | 小节 | 和弦进行 | 终止 |')
  lines.push('| --- | --- | --- | --- |')
  for (const section of sections) {
    lines.push('| ' + section.label + ' | ' + section.bars + ' | ' + section.chords.map((chord) => chord.name).join(' – ') + ' | ' + section.cadence.label + ' |')
  }
  return lines.join('\n')
}
