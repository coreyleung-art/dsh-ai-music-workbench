// Notation export: a leadsheet-level MusicXML 4.0 partwise file (melody + chord symbols + lyrics)
// and a plain ABC file. Both are deliberately leadsheet scope: no ties across bars, no tuplets.
import { pcToName, QUALITY_INTERVALS } from './theory.js'

const STEPS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B']
const ALTERS = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0]

const DURATION_TYPES = [
  { ticks: 1920, type: 'whole', abc: '' },
  { ticks: 960, type: 'half', abc: '' },
  { ticks: 480, type: 'quarter', abc: '' },
  { ticks: 240, type: 'eighth', abc: '/' },
  { ticks: 120, type: '16th', abc: '/' },
  { ticks: 60, type: '32nd', abc: '/' },
]

const QUALITY_KIND = {
  maj: 'major', min: 'minor', '7': 'dominant', maj7: 'major-seventh', min7: 'minor-seventh',
  dim: 'diminished', aug: 'augmented', sus2: 'suspended-second', sus4: 'suspended-fourth', '5': 'power',
}

export function midiToPitch(midi) {
  const value = Math.max(0, Math.min(127, Math.round(Number(midi) || 60)))
  const pc = value % 12
  return { step: STEPS[pc], alter: ALTERS[pc], octave: Math.floor(value / 12) - 1, midi: value }
}

function nearestType(ticks) {
  let best = DURATION_TYPES[DURATION_TYPES.length - 1]
  let bestCost = Infinity
  for (const entry of DURATION_TYPES) {
    const cost = Math.abs(Math.log(Math.max(1, ticks) / entry.ticks))
    if (cost < bestCost) { bestCost = cost; best = entry }
  }
  return best
}

function fifthsFor(keyName) {
  // Circle-of-fifths position for the major key names we can spell.
  const map = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 }
  const name = String(keyName || 'C').replace(/\s*(major|minor)$/i, '').trim()
  const major = map[name]
  if (major !== undefined) return major
  // Minor keys: its relative major.
  const minor = { A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, 'G#': 5, D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6 }
  return minor[name] === undefined ? 0 : minor[name]
}

function escapeXml(text) {
  return String(text).replace(/[<>&"']/g, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[character]))
}

function harmonyXml(chord) {
  const root = midiToPitch(Number(chord.rootPc) + 60)
  const kind = QUALITY_KIND[chord.quality] || 'major'
  const prefix = chord.secondary === true || chord.tritoneSub === true || chord.mixture === true ? '&lt;bracket&gt;' : ''
  void prefix
  return '      <harmony><root><root-step>' + root.step + '</root-step>'
    + (root.alter !== 0 ? '<root-alter>' + root.alter + '</root-alter>' : '')
    + '</root><kind>' + kind + '</kind></harmony>\n'
}

/**
 * Build a MusicXML score from a composition.
 * @param {{composition:object, title?:string, lyricsText?:string, composer?:string}} options
 */
export function buildMusicXml(options) {
  const input = options || {}
  const composition = input.composition
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const bpm = Number(composition.bpm) || 120
  const meter = composition.meter || { beats: 4, unit: 4, barTicks: 1920, id: '4/4' }
  const barTicks = Number(meter.barTicks) || 1920
  const divisions = 480
  const keyName = String((composition.key && composition.key.name) || 'C')
  const sections = composition.sections
  const totalBars = sections.reduce((sum, section) => sum + (Number(section.bars) || 0), 0)
  const totalTicks = totalBars * barTicks
  const warnings = []

  // Flatten melody notes and chord events with absolute ticks.
  const melody = []
  const chords = []
  for (const section of sections) {
    for (const note of section.melody || []) melody.push({ tick: Number(note.tick) || 0, dur: Number(note.dur) || 240, midi: Number(note.midi) || 60 })
    for (const chord of section.chords || []) chords.push({ tick: Number(chord.startTick) || 0, beats: Number(chord.beats) || 4, ...chord })
  }
  melody.sort((left, right) => left.tick - right.tick)
  chords.sort((left, right) => left.tick - right.tick)

  // Lyrics: one syllable per melody note, section by section, degrading when counts differ.
  const syllableByTick = new Map()
  let lyricsAligned = 0
  let lyricsDropped = 0
  const words = String(input.lyricsText || '').split(/\s+/).filter((word) => word.trim() !== '')
  if (words.length > 0) {
    let cursor = 0
    for (const section of sections) {
      const notes = melody.filter((note) => note.tick >= section.startBar * barTicks && note.tick < (section.startBar + section.bars) * barTicks)
      if (section.instrumental === true || notes.length === 0) continue
      for (const note of notes) {
        const word = words[cursor]
        if (word === undefined) { lyricsDropped += 1; continue }
        syllableByTick.set(note.tick, word)
        cursor += 1
        lyricsAligned += 1
      }
    }
    if (cursor < words.length) lyricsDropped += words.length - cursor
    if (lyricsDropped > 0) warnings.push({ ruleId: 'score/lyrics-mismatch', severity: 'info', message: '歌词与音符数不一致：对齐 ' + String(lyricsAligned) + ' 个音节，' + String(lyricsDropped) + ' 个没落位（记谱里按缺省处理）' })
  }

  const lines = []
  lines.push('<?xml version="1.0" encoding="UTF-8"?>')
  lines.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">')
  lines.push('<score-partwise version="4.0">')
  lines.push('  <work><work-title>' + escapeXml(input.title || (composition.title || 'Untitled')) + '</work-title></work>')
  if (input.composer !== undefined && input.composer !== null && String(input.composer).trim() !== '') {
    lines.push('  <identification><creator type="composer">' + escapeXml(input.composer) + '</creator></identification>')
  }
  lines.push('  <part-list><score-part id="P1"><part-name>Melody</part-name></score-part></part-list>')
  lines.push('  <part id="P1">')

  for (let bar = 0; bar < totalBars; bar += 1) {
    const barStart = bar * barTicks
    const barEnd = barStart + barTicks
    lines.push('    <measure number="' + String(bar + 1) + '">')
    if (bar === 0) {
      lines.push('      <attributes>')
      lines.push('        <divisions>' + String(divisions) + '</divisions>')
      lines.push('        <key><fifths>' + String(fifthsFor(keyName)) + '</fifths></key>')
      lines.push('        <time><beats>' + String(meter.beats || 4) + '</beats><beat-type>' + String(meter.unit || 4) + '</beat-type></time>')
      lines.push('        <clef><sign>G</sign><line>2</line></clef>')
      lines.push('      </attributes>')
      lines.push('      <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>' + String(Math.round(bpm)) + '</per-minute></metronome></direction-type><sound tempo="' + String(bpm) + '"/></direction>')
    }
    let cursor = barStart
    const barChords = chords.filter((chord) => chord.tick >= barStart && chord.tick < barEnd)
    const barNotes = melody.filter((note) => note.tick >= barStart && note.tick < barEnd)
    const events = []
    for (const chord of barChords) events.push({ tick: chord.tick, chord })
    for (const note of barNotes) events.push({ tick: note.tick, note })
    events.sort((left, right) => left.tick - right.tick)

    for (const event of events) {
      if (event.tick > cursor) {
        const restTicks = Math.min(event.tick, barEnd) - cursor
        const type = nearestType(restTicks)
        lines.push('      <note><rest/><duration>' + String(Math.max(1, restTicks)) + '</duration><type>' + type.type + '</type><voice>1</voice></note>')
        cursor = event.tick
      }
      if (event.chord !== undefined) {
        lines.push(harmonyXml(event.chord).trimEnd())
        continue
      }
      const note = event.note
      const pitch = midiToPitch(note.midi)
      const duration = Math.max(1, Math.min(barEnd - event.tick, note.dur))
      const type = nearestType(duration)
      const lyric = syllableByTick.get(event.tick)
      lines.push('      <note><pitch><step>' + pitch.step + '</step>'
        + (pitch.alter !== 0 ? '<alter>' + String(pitch.alter) + '</alter>' : '')
        + '<octave>' + String(pitch.octave) + '</octave></pitch>'
        + '<duration>' + String(duration) + '</duration><type>' + type.type + '</type><voice>1</voice>'
        + (lyric === undefined ? '' : '<lyric number="1"><syllabic>single</syllabic><text>' + escapeXml(lyric) + '</text></lyric>')
        + '</note>')
      cursor = Math.max(cursor, event.tick + duration)
    }
    if (cursor < barEnd) {
      const restTicks = barEnd - cursor
      const type = nearestType(restTicks)
      lines.push('      <note><rest/><duration>' + String(restTicks) + '</duration><type>' + type.type + '</type><voice>1</voice></note>')
    }
    lines.push('    </measure>')
  }
  lines.push('  </part>')
  lines.push('</score-partwise>')
  const xml = lines.join('\n') + '\n'
  return {
    ok: true,
    xml,
    bytes: Buffer.byteLength(xml, 'utf8'),
    measures: totalBars,
    notes: melody.length,
    chords: chords.length,
    lyricsAligned,
    lyricsDropped,
    warnings,
    version: '4.0',
  }
}

const ABC_STEP = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' }
const ABC_ACCIDENTAL = { 1: '^', 3: '^', 6: '^', 8: '^', 10: '^' }

function abcNote(midi, ticks, barTicks) {
  const value = Math.round(Number(midi) || 60)
  const pc = ((value % 12) + 12) % 12
  const octave = Math.floor(value / 12) - 1
  const accidental = ABC_ACCIDENTAL[pc] === undefined ? '' : ABC_ACCIDENTAL[pc]
  const natural = { 1: 'C', 3: 'D', 6: 'F', 8: 'G', 10: 'A' }[pc]
  const step = ABC_STEP[pc] === undefined ? (natural === undefined ? 'C' : natural) : ABC_STEP[pc]
  const letter = octave >= 5 ? step.toLowerCase() : step
  const marks = octave >= 6 ? "'".repeat(octave - 5) : octave < 4 ? ','.repeat(4 - octave) : ''
  const quarters = ticks / (barTicks / 4)
  let length = ''
  if (quarters === 2) length = '2'
  else if (quarters === 3) length = '3'
  else if (quarters === 4) length = '4'
  else if (quarters === 1.5) length = '3/2'
  else if (quarters === 0.5) length = '/2'
  else if (quarters === 0.25) length = '/4'
  else length = ''
  return accidental + letter + marks + length
}

/** ABC notation leadsheet: melody line with chord symbols above the bar line. */
export function buildAbc(options) {
  const input = options || {}
  const composition = input.composition
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const meter = composition.meter || { beats: 4, unit: 4, barTicks: 1920 }
  const barTicks = Number(meter.barTicks) || 1920
  const bpm = Number(composition.bpm) || 120
  const sections = composition.sections
  const totalBars = sections.reduce((sum, section) => sum + (Number(section.bars) || 0), 0)
  const lines = []
  lines.push('%abc-2.1')
  lines.push('X:1')
  lines.push('T:' + String(input.title || composition.title || 'Untitled').replace(/\r?\n/g, ' '))
  if (input.composer !== undefined && String(input.composer).trim() !== '') lines.push('C:' + String(input.composer))
  lines.push('M:' + String(meter.beats || 4) + '/' + String(meter.unit || 4))
  lines.push('L:1/4')
  lines.push('Q:1/4=' + String(Math.round(bpm)))
  lines.push('K:' + String((composition.key && composition.key.name) || 'C').replace(/\s*major$/i, '').trim() + (/minor$/i.test(String((composition.key && composition.key.name) || '')) ? 'm' : ''))
  const chordByBar = new Map()
  for (const section of sections) {
    for (const chord of section.chords || []) {
      const bar = Math.floor((Number(chord.startTick) || 0) / barTicks)
      if (!chordByBar.has(bar)) chordByBar.set(bar, chord.name)
    }
  }
  const tokens = []
  for (let bar = 0; bar < totalBars; bar += 1) {
    const barStart = bar * barTicks
    const barEnd = barStart + barTicks
    const notes = []
    for (const section of sections) {
      for (const note of section.melody || []) {
        const tick = Number(note.tick) || 0
        if (tick >= barStart && tick < barEnd) notes.push({ tick, midi: note.midi, dur: Math.min(Number(note.dur) || 240, barEnd - tick) })
      }
    }
    notes.sort((left, right) => left.tick - right.tick)
    const chord = chordByBar.get(bar)
    if (chord !== undefined) tokens.push('"' + String(chord) + '"')
    if (notes.length === 0) {
      tokens.push('z' + (barTicks / (barTicks / 4) === 4 ? '4' : ''))
    } else {
      for (const note of notes) tokens.push(abcNote(note.midi, note.dur, barTicks))
    }
    tokens.push('|')
  }
  lines.push(tokens.join(' '))
  const abc = lines.join('\n') + '\n'
  return { ok: true, abc, bytes: Buffer.byteLength(abc, 'utf8'), measures: totalBars, barTicks }
}

/** Minimal sanity check for an ABC body: header, key, and a body with note tokens. */
export function validateAbc(text) {
  const source = String(text || '')
  const problems = []
  if (!/^X:/m.test(source)) problems.push('缺少 X: 序号')
  if (!/^T:/m.test(source)) problems.push('缺少 T: 标题')
  if (!/^M:/m.test(source)) problems.push('缺少 M: 拍号')
  if (!/^L:/m.test(source)) problems.push('缺少 L: 默认音值')
  if (!/^K:/m.test(source)) problems.push('缺少 K: 调号')
  const body = source.split(/^K:.*$/m)[1] || ''
  if (!/[A-Ga-gz|]/.test(body)) problems.push('正文里没有音符')
  return { ok: problems.length === 0, problems }
}

export function renderNotation(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 记谱\n\n❌ ' + String((report && report.error) || '失败')
  const lines = ['# 记谱导出', '', '- 小节 ' + String(report.measures) + ' · 音符 ' + String(report.notes) + ' · 和弦 ' + String(report.chords) + ' · ' + String(report.xmlBytes || report.bytes || 0) + ' bytes']
  if (report.lyricsAligned !== undefined) lines.push('- 歌词对齐 ' + String(report.lyricsAligned) + ' 个音节' + (report.lyricsDropped > 0 ? '（' + String(report.lyricsDropped) + ' 个没落位）' : ''))
  for (const warning of report.warnings || []) lines.push('- `' + warning.ruleId + '` ' + warning.message)
  lines.push('')
  lines.push('> 这是 leadsheet 级记谱：主旋律 + 和弦符号 + 歌词。不写连音、装饰与多声部，也不做排版。')
  return lines.join('\n')
}
