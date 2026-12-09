// Chord voicing beyond the default "least movement" triads: drop-2, open, quartal,
// tension notes (add9/11/13) and genre comping patterns.
import { QUALITY_INTERVALS, chordNotes, parallelCount, pcToName } from './theory.js'

export const VOICING_STYLES = ['auto', 'close', 'drop2', 'open', 'quartal']

/** Tension intervals (semitones above the root) allowed per chord quality. */
export const TENSIONS = {
  maj: [14, 21],       // add9, add13
  min: [14, 17],       // add9, add11
  '7': [14, 21],       // 9, 13
  maj7: [14, 21],
  min7: [14, 17],
  sus2: [19],
  sus4: [14],
  dim: [14],
  aug: [14],
}

/** Comping patterns: where the chord stabs sit inside one bar (in beats). */
export const COMPING = {
  block: [{ beat: 0, dur: 4 }],
  pop: [{ beat: 0, dur: 2 }, { beat: 2, dur: 2 }],
  ballad: [{ beat: 0, dur: 4 }],
  funk: [{ beat: 0, dur: 0.75 }, { beat: 1.5, dur: 0.5 }, { beat: 2.5, dur: 1 }],
  reggae: [{ beat: 0.5, dur: 0.5 }, { beat: 1.5, dur: 0.5 }, { beat: 2.5, dur: 0.5 }, { beat: 3.5, dur: 0.5 }],
  bossa: [{ beat: 0, dur: 1.5 }, { beat: 1.5, dur: 0.5 }, { beat: 2, dur: 1 }, { beat: 3, dur: 1 }],
  rock: [{ beat: 0, dur: 2 }, { beat: 2, dur: 2 }],
  edm: [{ beat: 0, dur: 0.75 }, { beat: 1, dur: 0.75 }, { beat: 2, dur: 0.75 }, { beat: 3, dur: 0.75 }],
}

const GENRE_COMPING = {
  pop: 'pop', 'indie-folk': 'ballad', 'hip-hop-trap': 'block', house: 'edm', techno: 'edm',
  synthwave: 'rock', jazz: 'bossa', rnb: 'funk', reggae: 'reggae', rock: 'rock', 'alt-rock': 'rock',
  cinematic: 'ballad', 'k-pop': 'pop', lofi: 'ballad', 'drum-and-bass': 'edm',
}

export function compingFor(genreId, explicit) {
  if (explicit !== undefined && explicit !== null && COMPING[explicit] !== undefined) return { id: explicit, pattern: COMPING[explicit] }
  const id = GENRE_COMPING[String(genreId || '')] || 'block'
  return { id, pattern: COMPING[id] }
}

function rootMidiFor(rootPc, baseMidi) {
  let midi = Number(baseMidi) || 48
  let guard = 0
  while ((((midi % 12) + 12) % 12) !== rootPc && guard < 24) { midi += 1; guard += 1 }
  return midi
}

function intervalsFor(quality) {
  return QUALITY_INTERVALS[quality] || QUALITY_INTERVALS.maj
}

/** Close voicing: the chord stacked upward from `baseMidi`, one note per chord tone. */
function closeVoicing(rootPc, quality, baseMidi) {
  const root = rootMidiFor(rootPc, baseMidi)
  return intervalsFor(quality).map((interval) => root + interval)
}

/** Drop-2: take a four-note close voicing and drop the second voice from the top an octave. */
function drop2Voicing(rootPc, quality, baseMidi) {
  let notes = closeVoicing(rootPc, quality, baseMidi)
  // Triads get the root doubled an octave up so drop-2 has four voices to work with.
  if (notes.length === 3) notes = notes.concat([notes[0] + 12])
  const sorted = notes.slice().sort((left, right) => left - right)
  const second = sorted.length - 2
  sorted[second] -= 12
  return sorted.sort((left, right) => left - right)
}

/** Open voicing: root low, fifth in the middle, third on top — spread over more than an octave. */
function openVoicing(rootPc, quality, baseMidi) {
  const intervals = intervalsFor(quality)
  const root = rootMidiFor(rootPc, baseMidi)
  const fifth = intervals.length > 2 ? intervals[2] : 7
  const third = intervals.length > 1 ? intervals[1] : 4
  const seventh = intervals.length > 3 ? intervals[3] : null
  const notes = [root, root + fifth, root + third + 12]
  if (seventh !== null) notes.push(root + seventh + 12)
  return notes.sort((left, right) => left - right)
}

/** Quartal: stack perfect fourths from the root (modal/jazz colour, no third). */
function quartalVoicing(rootPc, quality, baseMidi) {
  const size = intervalsFor(quality).length >= 4 ? 4 : 3
  const root = rootMidiFor(rootPc, baseMidi)
  const notes = []
  for (let index = 0; index < size; index += 1) notes.push(root + index * 5)
  return notes
}

function voiceWith(style, rootPc, quality, baseMidi) {
  if (style === 'drop2') return drop2Voicing(rootPc, quality, baseMidi)
  if (style === 'open') return openVoicing(rootPc, quality, baseMidi)
  if (style === 'quartal') return quartalVoicing(rootPc, quality, baseMidi)
  return closeVoicing(rootPc, quality, baseMidi)
}

/** Move a voicing to the octave/inversion that sits closest to the previous chord. */
function fitToPrevious(notes, previous) {
  if (!Array.isArray(previous) || previous.length === 0) return notes
  // Rotate the voicing (bottom voice up an octave) as well as shifting octaves, then score.
  const candidates = []
  for (let rotation = 0; rotation < Math.max(1, notes.length); rotation += 1) {
    const rotated = notes.slice(rotation).concat(notes.slice(0, rotation).map((note) => note + 12)).sort((left, right) => left - right)
    for (const shift of [-12, 0, 12]) {
      candidates.push(rotated.map((note) => note + shift))
    }
  }
  let best = notes
  let bestCost = Infinity
  for (const candidate of candidates) {
    if (candidate[0] < 33 || candidate[candidate.length - 1] > 84) continue
    let cost = 0
    for (let index = 0; index < candidate.length; index += 1) cost += Math.abs(candidate[index] - (previous[index] || candidate[index]))
    cost += parallelCount(previous, candidate) * 24
    if (candidate[0] > (previous[previous.length - 1] || 0)) cost += 30
    if (cost < bestCost) { bestCost = cost; best = candidate }
  }
  return best
}

/**
 * Add tension notes to a voicing. Tensions are dropped when they would sit closer than
 * `minGap` semitones to the melody note at that moment (minor seconds fight the vocal).
 */
export function addTensions(notes, quality, options) {
  const input = options || {}
  const melodyMidi = Number(input.melodyMidi)
  const minGap = Number(input.minGap) > 0 ? Number(input.minGap) : 3
  const allowed = TENSIONS[String(quality || 'maj')] || TENSIONS.maj
  const top = notes[notes.length - 1]
  // Place tensions relative to the chord's real root, not the lowest note (drop-2 puts the 5th on the bottom).
  const rootPc = Number.isFinite(Number(input.rootPc)) ? Number(input.rootPc) : ((notes[0] % 12) + 12) % 12
  let rootMidi = notes[0]
  let guard = 0
  while ((((rootMidi % 12) + 12) % 12) !== rootPc && guard < 24) { rootMidi += 1; guard += 1 }
  const added = []
  const rejected = []
  for (const interval of allowed) {
    let value = rootMidi + interval
    while (value <= top) value += 12
    while (value > top + 24) value -= 12
    if (notes.includes(value)) continue
    if (Number.isFinite(melodyMidi) && Math.abs(value - melodyMidi) < minGap) {
      rejected.push({ midi: value, reason: '与旋律音相距 ' + Math.abs(value - melodyMidi) + ' 半音' })
      continue
    }
    added.push(value)
  }
  return { notes: notes.concat(added).sort((left, right) => left - right), added, rejected }
}

/**
 * Voice one chord.
 * @param {{rootPc:number, quality:string, style?:string, previous?:number[], baseMidi?:number, tension?:boolean, melodyMidi?:number}} options
 */
export function voiceChord(options) {
  const input = options || {}
  const rootPc = ((Number(input.rootPc) || 0) % 12 + 12) % 12
  const quality = String(input.quality || 'maj')
  const style = VOICING_STYLES.includes(input.style) ? input.style : 'auto'
  const baseMidi = Number(input.baseMidi) > 0 ? Number(input.baseMidi) : 48
  const raw = style === 'auto'
    ? chordNotes(rootPc, quality, baseMidi)
    : voiceWith(style, rootPc, quality, baseMidi)
  let notes = style === 'auto' ? raw : fitToPrevious(raw, input.previous)
  let tensions = { added: [], rejected: [] }
  if (input.tension === true) {
    const enriched = addTensions(notes, quality, { rootPc, melodyMidi: input.melodyMidi, minGap: input.minGap })
    notes = enriched.notes
    tensions = enriched
  }
  return {
    notes,
    style,
    added: tensions.added,
    rejected: tensions.rejected,
    span: notes.length > 0 ? notes[notes.length - 1] - notes[0] : 0,
    label: pcToName(rootPc) + (quality === 'maj' ? '' : quality),
  }
}

/**
 * Bass line for a chord sequence.
 * styles: root (root notes), root-fifth (alternating), walking (approach tones), pedal (tonic).
 */
export function bassLine(chords, options) {
  const input = options || {}
  const style = String(input.style || 'root')
  const tonicPc = Number(input.tonicPc) || 0
  const notes = []
  const list = Array.isArray(chords) ? chords : []
  for (let index = 0; index < list.length; index += 1) {
    const chord = list[index]
    const root = Number(chord.rootPc)
    const base = 36 + ((root - tonicPc + 12) % 12)
    if (style === 'pedal') {
      notes.push({ startTick: chord.startTick, dur: chord.beats * 480, midi: 36 + (tonicPc % 12) })
      continue
    }
    if (style === 'root-fifth') {
      notes.push({ startTick: chord.startTick, dur: Math.round(chord.beats * 240), midi: base })
      notes.push({ startTick: chord.startTick + Math.round(chord.beats * 240), dur: Math.round(chord.beats * 240), midi: base + 7 })
      continue
    }
    if (style === 'walking') {
      const next = list[index + 1]
      const nextRoot = next === undefined ? base + 12 : 36 + ((Number(next.rootPc) - tonicPc + 12) % 12)
      const steps = Math.max(1, Math.round(chord.beats / 1))
      for (let step = 0; step < steps; step += 1) {
        const startTick = chord.startTick + step * 480
        // Approach the next root by a semitone from below on the last beat.
        const midi = step === steps - 1 && steps > 1
          ? (nextRoot - 1 >= 33 ? nextRoot - 1 : nextRoot + 1)
          : base
        notes.push({ startTick, dur: 480, midi })
      }
      continue
    }
    notes.push({ startTick: chord.startTick, dur: chord.beats * 480, midi: base })
  }
  return notes
}

export function renderVoicing(report) {
  if (report === null || report === undefined) return '—'
  const lines = ['# 排列', '']
  lines.push('- 风格：' + String(report.style) + ' · 音域跨度 ' + String(report.span) + ' 半音')
  if ((report.added || []).length > 0) lines.push('- 张力音：' + report.added.join(', '))
  if ((report.rejected || []).length > 0) lines.push('- 被拒绝的张力音：' + report.rejected.map((entry) => entry.midi + '（' + entry.reason + '）').join('；'))
  return lines.join('\n')
}
