// Harmonic rhythm and modulation: chords per bar, final-chorus key lift, bridge colouring.
import { QUALITY_SUFFIX, chordNotes, pcToName, QUALITY_INTERVALS } from './theory.js'

/** Chords per bar by section role. 0.5 means one chord every two bars. */
export const HARMONIC_RHYTHM = { sparse: 0.5, normal: 1, busy: 2, double: 4 }

const KIND_DENSITY = {
  intro: 0.5, outro: 0.5, verse: 1, 'pre-chorus': 1, chorus: 1, 'post-chorus': 1,
  hook: 1, bridge: 0.5, breakdown: 0.5, build: 1, drop: 2, groove: 1, peak: 2,
  break: 0.5, solo: 1, 'dance-break': 2, theme: 1, climax: 1, resolve: 0.5, rap: 1,
}

/** Dance-oriented genres move through chords twice as fast in the big sections. */
const DENSE_GENRES = new Set(['house', 'techno', 'hip-hop-trap', 'k-pop', 'synthwave'])

export function chordsPerBarFor(kind, options) {
  const input = options || {}
  if (Number(input.harmonicRhythm) > 0) return Number(input.harmonicRhythm)
  const base = KIND_DENSITY[String(kind || '')] || 1
  if (DENSE_GENRES.has(String(input.genreId || '')) && (kind === 'chorus' || kind === 'drop' || kind === 'peak')) return Math.max(2, base)
  return base
}

/**
 * Decide where the key moves. A final-chorus lift is the classic "truck driver's" modulation:
 * everything from that section onward sits a semitone (or more) higher.
 * @returns {{shifts:number[], events:{index:number, shift:number, reason:string}[]}} cumulative shift per section index
 */
export function modulationPlan(plan, options) {
  const input = options || {}
  const sections = Array.isArray(plan && plan.sections) ? plan.sections : []
  const up = Number(input.finalChorusUp) || 0
  const chorusLift = Number(input.chorusLift) || 0
  const events = []
  const shifts = []
  let shift = 0
  let chorusSeen = 0
  const chorusTotal = sections.filter((section) => section.kind === 'chorus' || section.kind === 'hook').length
  for (let index = 0; index < sections.length; index += 1) {
    const section = sections[index]
    const isChorus = section.kind === 'chorus' || section.kind === 'hook'
    if (isChorus) chorusSeen += 1
    if (up !== 0 && isChorus && chorusSeen === chorusTotal && index > 0) {
      shift += up
      events.push({ index, shift, reason: '最后一个副歌升 ' + up + ' 个半音（卡车司机转调）' })
    } else if (chorusLift !== 0 && isChorus && chorusSeen > 1) {
      shift += chorusLift
      events.push({ index, shift, reason: '副歌再次升高 ' + chorusLift + ' 个半音' })
    }
    shifts.push(shift)
  }
  return { shifts, events }
}

export function shiftAt(shifts, index) {
  return Array.isArray(shifts) && Number.isFinite(Number(shifts[index])) ? Number(shifts[index]) : 0
}

/** V7 of the given pitch class — a secondary dominant when it is not the key's own V. */
export function secondaryDominant(targetPc) {
  const rootPc = ((targetPc + 7) % 12 + 12) % 12
  return { rootPc, quality: '7', name: pcToName(rootPc) + QUALITY_SUFFIX['7'] }
}

/**
 * Modal mixture: borrow a chord from the parallel mode of the same tonic.
 * Major key borrows iv / bVI / bVII; minor key borrows IV / I.
 */
export function mixtureChord(tonicPc, targetPc, mode) {
  const relative = ((targetPc - tonicPc) % 12 + 12) % 12
  const map = mode === 'major'
    ? { 5: { quality: 'min', label: 'iv（小下属，借自小调）' }, 8: { quality: 'maj', label: 'bVI（借自小调）' }, 10: { quality: 'maj', label: 'bVII（借自小调）' } }
    : { 5: { quality: 'maj', label: 'IV（大下属，借自大调）' }, 0: { quality: 'maj', label: 'I（皮卡迪三度）' } }
  const entry = map[relative]
  if (entry === undefined) return null
  return { rootPc: targetPc, quality: entry.quality, label: entry.label, name: pcToName(targetPc) + QUALITY_SUFFIX[entry.quality] }
}

/**
 * Colour a bridge: turn the chord before the last one into the secondary dominant of its target.
 * `chords` are chord events with { rootPc or notes, startTick, beats }.
 */
export function colorBridge(chords, options) {
  const input = options || {}
  const list = Array.isArray(chords) ? chords.map((chord) => Object.assign({}, chord)) : []
  if (list.length < 3) return { chords: list, changes: [] }
  const changes = []
  const targetIndex = list.length - 2
  const target = list[targetIndex + 1]
  const targetRoot = Number(target.rootPc)
  if (Number.isFinite(targetRoot)) {
    const dominant = secondaryDominant(targetRoot)
    const previous = list[targetIndex]
    const previousRoot = Number(previous.rootPc)
    const semitones = Number.isFinite(previousRoot) ? Math.min(Math.abs(((dominant.rootPc - previousRoot) % 12 + 12) % 12), Math.abs(((previousRoot - dominant.rootPc) % 12 + 12) % 12)) : 0
    // Only rewrite when it is a real change and does not sit a tritone away (which would sound like a mistake here).
    if (!Number.isFinite(previousRoot) || (dominant.rootPc !== previousRoot && semitones !== 6)) {
      list[targetIndex] = Object.assign({}, previous, {
        rootPc: dominant.rootPc,
        quality: dominant.quality,
        name: dominant.name,
        roman: 'V7/' + String(target.roman || ''),
        secondary: true,
      })
      changes.push({ index: targetIndex, from: previous.name || '—', to: dominant.name, reason: '二级属：给下一个和弦加导音拉力' })
    }
  }
  if (input.mixture === true) {
    const tonicPc = Number(input.tonicPc)
    const mode = input.mode === 'minor' ? 'minor' : 'major'
    const candidate = list[1]
    if (Number.isFinite(tonicPc) && candidate !== undefined && Number.isFinite(Number(candidate.rootPc))) {
      const mixture = mixtureChord(tonicPc, Number(candidate.rootPc), mode)
      if (mixture !== null) {
        list[1] = Object.assign({}, candidate, { name: mixture.name, quality: mixture.quality, roman: mixture.label, mixture: true })
        changes.push({ index: 1, from: candidate.name || '—', to: mixture.name, reason: mixture.label })
      }
    }
  }
  return { chords: list, changes }
}

export function analyzeHarmonicRhythm(sections) {
  const list = Array.isArray(sections) ? sections : []
  const perSection = list.map((section) => {
    const bars = Math.max(1, Number(section.bars) || 1)
    const chords = Array.isArray(section.chords) ? section.chords.length : 0
    return { label: section.label, bars, chords, perBar: Math.round((chords / bars) * 100) / 100 }
  })
  const values = perSection.map((entry) => entry.perBar)
  const average = values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length
  const variance = values.length === 0 ? 0 : values.reduce((sum, value) => sum + (value - average) * (value - average), 0) / values.length
  return {
    perSection,
    average: Math.round(average * 100) / 100,
    variance: Math.round(variance * 100) / 100,
    consistent: variance < 1.2,
    hint: variance < 1.2
      ? '和弦密度一致，段落之间靠配器变化就够。'
      : '和弦密度在段落间差异较大：确认这是有意的（主歌疏、副歌密），否则统一到 1–2 个/小节。',
  }
}

export function chordNamesOf(chords) {
  return (Array.isArray(chords) ? chords : []).map((chord) => chord.name || '—').join(' – ')
}

/** Pitch classes of a chord event, regardless of whether it carries a rootPc. */
export function chordPcs(chord) {
  const qualities = QUALITY_INTERVALS[chord.quality] || QUALITY_INTERVALS.maj
  const root = Number(chord.rootPc)
  if (Number.isFinite(root)) return qualities.map((interval) => ((root + interval) % 12 + 12) % 12)
  const lowest = Array.isArray(chord.notes) && chord.notes.length > 0 ? Number(chord.notes[0]) : 60
  return qualities.map((interval) => ((lowest + interval) % 12 + 12) % 12)
}

/** Re-voice a chord event after its root moved. */
export function revoice(chord, baseMidi) {
  const root = Number(chord.rootPc)
  if (!Number.isFinite(root)) return chord.notes
  return chordNotes(root, chord.quality || 'maj', baseMidi === undefined ? 48 : baseMidi)
}
