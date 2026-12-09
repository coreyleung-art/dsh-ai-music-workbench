// Rhythm layer: meters (simple, compound, odd), groove templates, swing quantisation, metric weight.
export const PPQ = 480

/**
 * Meter registry. `beats` counts the written unit (quarter or eighth), `unit` is that note value.
 * `barQuarters` is the bar length in quarter notes — the unit every other module works in.
 */
export const METERS = {
  '4/4': { beats: 4, unit: 4, compound: false, odd: false, label: '4/4 常规拍', grouping: [2, 2] },
  '3/4': { beats: 3, unit: 4, compound: false, odd: false, label: '3/4 华尔兹', grouping: [3] },
  '2/4': { beats: 2, unit: 4, compound: false, odd: false, label: '2/4 进行曲', grouping: [2] },
  '6/8': { beats: 6, unit: 8, compound: true, odd: false, label: '6/8 复合二拍', grouping: [3, 3] },
  '9/8': { beats: 9, unit: 8, compound: true, odd: false, label: '9/8 复合三拍', grouping: [3, 3, 3] },
  '12/8': { beats: 12, unit: 8, compound: true, odd: false, label: '12/8 慢摇/蓝调', grouping: [3, 3, 3, 3] },
  '7/8': { beats: 7, unit: 8, compound: false, odd: true, label: '7/8 奇数拍（2+2+3）', grouping: [2, 2, 3] },
  '5/8': { beats: 5, unit: 8, compound: false, odd: true, label: '5/8 奇数拍（2+3）', grouping: [2, 3] },
  '5/4': { beats: 5, unit: 4, compound: false, odd: true, label: '5/4 奇数拍（3+2）', grouping: [3, 2] },
}

export function meterOf(value) {
  const id = String(value || '4/4').trim()
  const entry = METERS[id] || METERS['4/4']
  const quarterPerUnit = 4 / entry.unit
  const barQuarters = entry.beats * quarterPerUnit
  return {
    id: METERS[id] === undefined ? '4/4' : id,
    beats: entry.beats,
    unit: entry.unit,
    compound: entry.compound,
    odd: entry.odd,
    label: entry.label,
    grouping: entry.grouping.slice(),
    barQuarters,
    barTicks: Math.round(barQuarters * PPQ),
    // Downbeat positions in quarters, derived from the grouping (6/8 → 0 and 1.5).
    accents: accentQuarters(entry.grouping, quarterPerUnit),
    pulseQuarters: entry.compound ? 1.5 : quarterPerUnit,
  }
}

function accentQuarters(grouping, quarterPerUnit) {
  const out = []
  let cursor = 0
  for (const group of grouping) {
    out.push(Math.round(cursor * 100) / 100)
    cursor += group * quarterPerUnit
  }
  return out
}

export function listMeters() {
  return Object.keys(METERS).map((id) => {
    const meter = meterOf(id)
    return { id: meter.id, label: meter.label, beats: meter.beats, unit: meter.unit, compound: meter.compound, odd: meter.odd, barQuarters: meter.barQuarters, grouping: meter.grouping }
  })
}

export function barsToSeconds(bars, bpm, meterId) {
  const meter = meterOf(meterId)
  const tempo = Number(bpm) > 0 ? Number(bpm) : 120
  return (Number(bars) || 0) * meter.barQuarters * (60 / tempo)
}

/** Metric weight of a position inside the bar: 5 = downbeat, 1 = sixteenth offbeat, 0 = off-grid. */
export function metricWeight(positionQuarters, meterId) {
  const meter = meterOf(meterId)
  const positionInBar = ((Number(positionQuarters) || 0) % meter.barQuarters + meter.barQuarters) % meter.barQuarters
  const beatUnit = 4 / meter.unit
  if (Math.abs(positionInBar - Math.round(positionInBar / 0.25) * 0.25) > 0.001) return 0
  if (positionInBar < 0.001) return 5
  if (meter.accents.some((accent) => accent > 0 && Math.abs(accent - positionInBar) < 0.001)) return 4
  const ratio = (unit) => Math.abs(positionInBar / unit - Math.round(positionInBar / unit)) < 0.001
  if (ratio(beatUnit)) return 3
  if (ratio(beatUnit / 2)) return 2
  if (ratio(beatUnit / 4)) return 1
  return 0
}

/**
 * Weighted syncopation: onsets that land on weak positions raise the score.
 * This is a practical approximation of metrical syncopation, not the Longuet-Higgins algorithm.
 */
export function syncopationScore(positions, meterId) {
  const list = (Array.isArray(positions) ? positions : []).filter((value) => Number.isFinite(Number(value)))
  if (list.length === 0) return { score: 0, onsets: 0, weak: 0, byPosition: [] }
  let total = 0
  let weak = 0
  const byPosition = []
  for (const position of list) {
    const weight = metricWeight(position, meterId)
    total += (5 - weight) / 5
    if (weight <= 2) weak += 1
    byPosition.push({ position: Number(position), weight })
  }
  return {
    score: Math.round((total / list.length) * 100) / 100,
    onsets: list.length,
    weak,
    byPosition,
  }
}

/**
 * Snap onsets to a grid, optionally applying swing to the off-beat eighths.
 * `swing` is the position of the off-beat inside its beat: 0.5 straight, 0.667 triplet swing.
 */
export function quantizeOnsets(positions, options) {
  const input = options || {}
  const grid = Number(input.grid) > 0 ? Number(input.grid) : 0.25
  const swing = Number(input.swing) > 0 ? Math.min(0.75, Math.max(0.5, Number(input.swing))) : 0.5
  const list = Array.isArray(positions) ? positions.map(Number) : []
  const snapped = []
  let maxOffset = 0
  for (const value of list) {
    const beat = Math.floor(value)
    const within = value - beat
    let target
    if (grid >= 0.5) {
      const straight = beat
      const swung = beat + swing
      target = Math.abs(within) <= Math.abs(swung - value) ? straight : swung
    } else {
      const quarters = Math.round(within / grid) * grid
      target = beat + (Math.abs(quarters - 0.5) < 0.001 ? swing : quarters)
    }
    maxOffset = Math.max(maxOffset, Math.abs(target - value))
    snapped.push(Math.round(target * 1000) / 1000)
  }
  return {
    grid,
    swing,
    snapped,
    maxOffsetQuarters: Math.round(maxOffset * 1000) / 1000,
    maxOffsetMs: Math.round((maxOffset * (input.bpm ? 60000 / Number(input.bpm) : 500)) * 10) / 10,
  }
}

/** Hat / shaker subdivisions per bar, in quarters. */
export function hatPositions(style, meterId) {
  const meter = meterOf(meterId)
  const out = []
  const push = (value) => { if (value < meter.barQuarters - 0.001) out.push(Math.round(value * 1000) / 1000) }
  if (style === 'none' || style === undefined || style === null) return out
  if (style === 'quarters') for (let value = 0; value < meter.barQuarters; value += 1) push(value)
  else if (style === 'eighths') for (let value = 0; value < meter.barQuarters; value += 0.5) push(value)
  else if (style === 'sixteenths' || style === 'sixteenth-light') for (let value = 0; value < meter.barQuarters; value += 0.25) push(value)
  else if (style === 'offbeat') for (let value = 0.5; value < meter.barQuarters; value += 1) push(value)
  else if (style === 'swing8') {
    for (let beat = 0; beat < meter.barQuarters; beat += 1) { push(beat); push(beat + 0.667) }
  } else if (style === 'triplets') {
    for (let value = 0; value < meter.barQuarters; value += 1 / 3) push(value)
  } else if (style === 'jig') {
    // 3+3+2 lilt expressed over the bar
    for (const value of [0, 1.5, 3]) push(value)
  }
  return out
}

/**
 * Groove templates. Positions are in quarter notes from the bar start, so they can be
 * projected onto any meter; compound meters simply allocate their bar in three-quarter pulses.
 */
export const GROOVES = {
  straight: { label: '直拍摇滚', kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [], feel: 'straight' },
  fourOnFloor: { label: '四踩舞曲', kick: [0, 1, 2, 3], snare: [1, 3], hat: 'offbeat', accent: [], feel: 'house' },
  boomBap: { label: 'Boom bap', kick: [0, 1.75, 2.5], snare: [1, 3], hat: 'eighths', accent: [], feel: 'hip-hop' },
  trap: { label: 'Trap', kick: [0, 2.5], snare: [1, 3], hat: 'sixteenths', accent: [], feel: 'trap' },
  halfTime: { label: 'Half time', kick: [0], snare: [2], hat: 'eighths', accent: [], feel: 'half' },
  swing8: { label: 'Swing 8 分', kick: [0, 2], snare: [1, 3], hat: 'swing8', accent: [], feel: 'swing' },
  shuffle12: { label: 'Shuffle / 12-8', kick: [0, 1.5], snare: [1], hat: 'triplets', accent: [], feel: 'shuffle' },
  bossa: { label: 'Bossa', kick: [0, 2], snare: [0.5, 1.5, 2.5], hat: 'eighths', accent: [], feel: 'bossa' },
  clave32: { label: 'Clave 3-2', kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [0, 0.75, 1.5, 2.5, 3], feel: 'clave' },
  clave23: { label: 'Clave 2-3', kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [0, 1, 1.5, 2.5, 3.75], feel: 'clave' },
  tresillo: { label: 'Tresillo', kick: [0, 1.5, 2], snare: [1, 3], hat: 'eighths', accent: [], feel: 'latin' },
  motown: { label: 'Motown', kick: [0, 1.5, 2], snare: [1, 3], hat: 'eighths', accent: [], feel: 'soul' },
  jig: { label: 'Jig（6/8）', kick: [0, 2], snare: [1], hat: 'eighths', accent: [0, 1.5], feel: 'celtic' },
  bell68: { label: '6/8 Bell', kick: [0], snare: [1.5], hat: 'eighths', accent: [0, 0.5, 1.5, 2, 2.5], feel: 'african' },
}

export function grooveOf(value) {
  const key = String(value || '').trim()
  return GROOVES[key] || null
}

export function listGrooves() {
  return Object.entries(GROOVES).map(([id, groove]) => ({ id, label: groove.label, feel: groove.feel, kick: groove.kick, snare: groove.snare, hat: groove.hat, accent: groove.accent }))
}

/**
 * Project a groove onto a meter: keeps only hits inside the bar, expands the hat pattern,
 * and retimes the compound-meter pulses so 6/8 grooves sit on the dotted-quarter pulse.
 */
export function grooveHits(groove, meterId) {
  const meter = meterOf(meterId)
  const limit = meter.barQuarters
  const keep = (list) => (list || []).filter((value) => value < limit - 0.001)
  return {
    meter: meter.id,
    barQuarters: meter.barQuarters,
    kick: keep(groove.kick),
    snare: keep(groove.snare),
    accent: keep(groove.accent),
    hat: hatPositions(groove.hat, meter.id),
    accents: meter.accents,
  }
}

/** Grooves that only make sense in a specific meter family. */
export function groovesFor(meterId) {
  const meter = meterOf(meterId)
  if (meter.compound) return ['shuffle12', 'bell68', 'jig', 'straight', 'halfTime']
  if (meter.odd) return ['straight', 'tresillo', 'halfTime']
  return ['straight', 'fourOnFloor', 'boomBap', 'trap', 'halfTime', 'swing8', 'bossa', 'clave32', 'clave23', 'tresillo', 'motown']
}
