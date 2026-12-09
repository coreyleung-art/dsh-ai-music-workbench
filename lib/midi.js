// Minimal Standard MIDI File writer: a tempo map plus section markers any DAW can import.
export const DEFAULT_PPQ = 480
export const DEFAULT_BEATS_PER_BAR = 4

function variableLength(value) {
  const bytes = [value & 0x7f]
  let rest = Math.floor(value / 128)
  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80)
    rest = Math.floor(rest / 128)
  }
  return bytes
}

function textEvent(metaType, text) {
  const encoded = Buffer.from(String(text), 'utf8')
  return [0xff, metaType, ...variableLength(encoded.length), ...encoded]
}

function tempoEvent(bpm) {
  const microseconds = Math.max(1, Math.round(60000000 / Math.max(1, Number(bpm) || 120)))
  return [0xff, 0x51, 0x03, (microseconds >> 16) & 0xff, (microseconds >> 8) & 0xff, microseconds & 0xff]
}

function timeSignatureEvent(numerator, denominatorPower) {
  return [0xff, 0x58, 0x04, numerator, denominatorPower, 24, 8]
}

function trackChunk(events) {
  const body = []
  const sorted = events.slice().sort((a, b) => a.tick - b.tick || a.order - b.order)
  let previous = 0
  for (const event of sorted) {
    const delta = Math.max(0, event.tick - previous)
    body.push(...variableLength(delta))
    body.push(...event.bytes)
    previous = event.tick
  }
  const endTick = sorted.length === 0 ? 0 : sorted[sorted.length - 1].tick
  body.push(...variableLength(0), 0xff, 0x2f, 0x00)
  void endTick
  const header = [0x4d, 0x54, 0x72, 0x6b, (body.length >> 24) & 0xff, (body.length >> 16) & 0xff, (body.length >> 8) & 0xff, body.length & 0xff]
  return Buffer.from([...header, ...body])
}

/**
 * @param {{bpm:number, sections:Array<{label?:string, bars:number, startBar?:number}>, ppq?:number, beatsPerBar?:number, title?:string}} options
 * @returns {Buffer} SMF format 0
 */
export function writeStructureMidi(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const bpm = Math.max(1, Number(input.bpm) || 120)
  const ppq = Math.max(24, Math.round(Number(input.ppq) || DEFAULT_PPQ))
  const beatsPerBar = Math.max(1, Math.round(Number(input.beatsPerBar) || DEFAULT_BEATS_PER_BAR))
  const sections = Array.isArray(input.sections) ? input.sections : []

  const events = []
  let order = 0
  events.push({ tick: 0, order: order += 1, bytes: textEvent(0x03, input.title ? String(input.title) : 'Structure') })
  events.push({ tick: 0, order: order += 1, bytes: timeSignatureEvent(beatsPerBar, 2) })
  events.push({ tick: 0, order: order += 1, bytes: tempoEvent(bpm) })

  let startBar = 0
  for (const section of sections) {
    const bars = Math.max(1, Math.round(Number(section.bars) || 1))
    const bar = Number.isFinite(Number(section.startBar)) ? Number(section.startBar) : startBar
    const tick = Math.round(bar * beatsPerBar * ppq)
    const label = String(section.label || section.kind || 'Section') + ' · ' + String(bars) + ' bars'
    events.push({ tick, order: order += 1, bytes: textEvent(0x06, label) })
    startBar = bar + bars
  }

  const totalBar = sections.reduce((sum, section) => sum + Math.max(1, Math.round(Number(section.bars) || 1)), 0)
  const endTick = Math.round(totalBar * beatsPerBar * ppq)
  events.push({ tick: endTick, order: order += 1, bytes: textEvent(0x06, 'End') })

  const track = trackChunk(events)
  const header = Buffer.from([0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, (ppq >> 8) & 0xff, ppq & 0xff])
  return Buffer.concat([header, track])
}

export function midiSummary(options) {
  const sections = Array.isArray(options && options.sections) ? options.sections : []
  const totalBars = sections.reduce((sum, section) => sum + Math.max(1, Math.round(Number(section.bars) || 1)), 0)
  return {
    format: 0,
    tracks: 1,
    ppq: Math.round(Number(options && options.ppq) || DEFAULT_PPQ),
    beatsPerBar: Math.round(Number(options && options.beatsPerBar) || DEFAULT_BEATS_PER_BAR),
    bpm: Number(options && options.bpm) || 120,
    markers: sections.length + 1,
    bars: totalBars,
  }
}

function trackWithEvents(events) {
  const body = []
  const sorted = events.slice().sort((a, b) => a.tick - b.tick || a.order - b.order)
  let previous = 0
  for (const event of sorted) {
    body.push(...variableLength(Math.max(0, event.tick - previous)))
    body.push(...event.bytes)
    previous = event.tick
  }
  body.push(0x00, 0xff, 0x2f, 0x00)
  return Buffer.from([
    0x4d, 0x54, 0x72, 0x6b,
    (body.length >> 24) & 0xff, (body.length >> 16) & 0xff, (body.length >> 8) & 0xff, body.length & 0xff,
    ...body,
  ])
}

/**
 * Multi-track Standard MIDI File (format 1).
 * Each track: { name, channel, program?, notes: [{tick, midi, dur, velocity}], markers?: [{tick, text}] }
 */
export function writeMidi(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const bpm = Math.max(1, Number(input.bpm) || 120)
  const ppq = Math.max(24, Math.round(Number(input.ppq) || DEFAULT_PPQ))
  const beatsPerBar = Math.max(1, Math.round(Number(input.beatsPerBar) || DEFAULT_BEATS_PER_BAR))
  const denominatorPower = Number(input.denominatorPower) >= 1 ? Math.round(Number(input.denominatorPower)) : 2
  const tracks = Array.isArray(input.tracks) ? input.tracks : []
  const chunks = []

  for (let trackIndex = 0; trackIndex < tracks.length; trackIndex += 1) {
    const track = tracks[trackIndex]
    const events = []
    let order = 0
    const name = String(track.name || 'Track')
    events.push({ tick: 0, order: order += 1, bytes: textEvent(0x03, name) })
    // Tempo and metre belong to the first track; without them a DAW assumes 120 BPM 4/4.
    if (trackIndex === 0) {
      events.push({ tick: 0, order: order += 1, bytes: timeSignatureEvent(beatsPerBar, denominatorPower) })
      events.push({ tick: 0, order: order += 1, bytes: tempoEvent(bpm) })
    }
    if (Number(track.program) >= 0) {
      const channel = Math.max(0, Math.min(15, Number(track.channel) || 0))
      events.push({ tick: 0, order: order += 1, bytes: [0xc0 | channel, Math.max(0, Math.min(127, Number(track.program) || 0))] })
    }
    for (const marker of track.markers || []) {
      events.push({ tick: Math.max(0, Math.round(Number(marker.tick) || 0)), order: order += 1, bytes: textEvent(0x06, String(marker.text || '')) })
    }
    const channel = Math.max(0, Math.min(15, Number(track.channel) || 0))
    for (const note of track.notes || []) {
      const midi = Math.max(0, Math.min(127, Math.round(Number(note.midi) || 60)))
      const velocity = Math.max(1, Math.min(127, Math.round(Number(note.velocity) || 90)))
      const tick = Math.max(0, Math.round(Number(note.tick) || 0))
      const dur = Math.max(1, Math.round(Number(note.dur) || ppq / 2))
      events.push({ tick, order: order += 1, bytes: [0x90 | channel, midi, velocity] })
      events.push({ tick: tick + dur, order: order += 1, bytes: [0x80 | channel, midi, 0x40] })
    }
    chunks.push(trackWithEvents(events))
  }

  const header = Buffer.from([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
    0x00, 0x01,
    (chunks.length >> 8) & 0xff, chunks.length & 0xff,
    (ppq >> 8) & 0xff, ppq & 0xff,
  ])
  return Buffer.concat([header, ...chunks])
}

/** Composition -> MIDI: conductor + chords + bass + melody + drums on channel 10. */
export function writeCompositionMidi(composition, options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const ppq = Math.max(24, Math.round(Number(input.ppq) || DEFAULT_PPQ))
  const meter = (composition && composition.meter) || { beats: 4, unit: 4, barTicks: ppq * 4 }
  const barTicks = Number(meter.barTicks) > 0 ? Number(meter.barTicks) : ppq * 4
  const denominatorPower = Math.round(Math.log2(Number(meter.unit) || 4))
  const sections = Array.isArray(composition && composition.sections) ? composition.sections : []
  const markers = []
  const chords = []
  const bass = []
  const melody = []
  const drums = []
  const counter = []
  for (const section of sections) {
    markers.push({ tick: section.startBar * barTicks, text: section.label + ' · ' + section.bars + ' bars' })
    for (const chord of section.chords || []) {
      for (const value of chord.notes) chords.push({ tick: chord.startTick, midi: value, dur: Math.max(1, chord.beats * ppq - 20), velocity: 66 })
    }
    for (const note of section.bass || []) bass.push(note)
    for (const note of section.melody || []) melody.push(note)
    for (const note of section.drums || []) drums.push(note)
    for (const note of section.counter || []) counter.push(note)
  }
  const trackList = [
    { name: 'Conductor', channel: 0, program: -1, markers, notes: [] },
    { name: 'Chords', channel: 1, program: 4, notes: chords },
    { name: 'Bass', channel: 2, program: 38, notes: bass },
    { name: 'Melody', channel: 3, program: 73, notes: melody },
    { name: 'Drums', channel: 9, program: -1, notes: drums },
  ]
  // The counter line only appears when it was actually written, so existing files stay identical.
  if (counter.length > 0) trackList.push({ name: 'Counter', channel: 4, program: 42, notes: counter })
  const buffer = writeMidi({ bpm: composition.bpm || 120, ppq, beatsPerBar: Number(meter.beats) || 4, denominatorPower, tracks: trackList })
  return {
    buffer,
    summary: {
      format: 1,
      tracks: trackList.length,
      ppq,
      bpm: composition.bpm || 120,
      meter: String(meter.id || '4/4'),
      bars: composition.totals ? composition.totals.bars : 0,
      chords: chords.length,
      bassNotes: bass.length,
      melodyNotes: melody.length,
      drumHits: drums.length,
      markers: markers.length,
    },
  }
}
