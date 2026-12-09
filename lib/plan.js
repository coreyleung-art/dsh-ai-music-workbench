// Deterministic brief -> production blueprint. No randomness: the same brief always yields the same plan.
import { GENRES, LAYERS, SECTION_KINDS, findGenre } from './presets.js'
// Side effect: extends GENRES from 12 to 18 before anything reads it.
import './library/genres-extra.js'
import { findDialect } from './dialects.js'
import { meterOf } from './rhythm.js'

export const BEATS_PER_BAR = 4

export function slugify(value) {
  const text = String(value || '').trim()
  if (text === '') return 'untitled'
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return ascii === '' ? 'untitled' : ascii
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return String(minutes) + ':' + String(rest).padStart(2, '0')
}

/** Bar length depends on the meter: 6/8 is three quarters, 7/8 is three and a half. */
export function barsToSeconds(bars, bpm, meterId) {
  const tempo = Number(bpm) > 0 ? Number(bpm) : 120
  return (Number(bars) || 0) * meterOf(meterId).barQuarters * (60 / tempo)
}

/** Which layers are audible in a section, by role. Values are 'on' (full), 'lite' (low energy) or 'off'. */
const LAYER_RULES = {
  intro: ['keys', 'pads', 'fx', 'guitar'],
  verse: ['drums', 'bass', 'keys', 'lead', 'guitar'],
  'pre-chorus': ['drums', 'bass', 'keys', 'pads', 'lead'],
  chorus: ['drums', 'bass', 'keys', 'pads', 'guitar', 'lead', 'harmony', 'fx'],
  'post-chorus': ['drums', 'bass', 'keys', 'lead', 'harmony'],
  hook: ['drums', 'bass', 'keys', 'lead', 'harmony', 'fx'],
  bridge: ['keys', 'pads', 'lead', 'fx'],
  rap: ['drums', 'bass', 'keys', 'lead'],
  breakdown: ['pads', 'fx'],
  build: ['drums', 'keys', 'pads', 'fx'],
  drop: ['drums', 'bass', 'keys', 'pads', 'fx'],
  groove: ['drums', 'bass', 'keys', 'fx'],
  peak: ['drums', 'bass', 'keys', 'pads', 'fx'],
  break: ['pads', 'fx'],
  solo: ['drums', 'bass', 'keys', 'guitar', 'lead'],
  'dance-break': ['drums', 'bass', 'keys', 'pads', 'fx'],
  theme: ['keys', 'pads', 'fx'],
  climax: ['drums', 'bass', 'keys', 'pads', 'guitar', 'lead', 'harmony', 'fx'],
  resolve: ['keys', 'pads'],
  outro: ['keys', 'pads', 'fx'],
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function normalizeKey(value, fallback) {
  const text = String(value || '').trim()
  if (text === '') return fallback
  return text
}

function toList(value) {
  if (Array.isArray(value)) return value.map((entry) => String(entry).trim()).filter(Boolean)
  if (typeof value === 'string') return value.split(/[,，、;]/).map((entry) => entry.trim()).filter(Boolean)
  return []
}

function readStructure(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return null
  const sections = []
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') return null
    const kind = String(entry.kind || entry.type || '').trim().toLowerCase()
    if (SECTION_KINDS[kind] === undefined) return null
    const bars = Math.round(Number(entry.bars) || 0)
    if (bars < 1) return null
    sections.push({ kind, bars })
  }
  return sections
}

export function buildPlan(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const genre = findGenre(input.genre)
  const dialect = findDialect(input.dialect)
  const meterId = input.meter !== undefined && input.meter !== null && String(input.meter).trim() !== ''
    ? input.meter
    : (dialect !== null && dialect !== undefined && typeof dialect.meter === 'string' ? dialect.meter : undefined)
  const meter = meterOf(meterId)
  // A dialect carries its own tempo band; prefer it when the caller did not set a BPM.
  const defaultBpm = dialect !== null ? Math.round((dialect.bpm[0] + dialect.bpm[1]) / 2) : genre.bpmDefault
  const bpm = clamp(Math.round(Number(input.bpm) || defaultBpm), 40, 220)
  const key = normalizeKey(input.key, genre.key)
  const title = String(input.title || '').trim() || 'Untitled'
  const artist = String(input.artist || '').trim()
  const language = String(input.language || 'en').trim() || 'en'
  const notes = []

  const base = readStructure(input.structure) || genre.structure.map(([kind, bars]) => ({ kind, bars }))
  let structure = base.map((section) => Object.assign({}, section))
  const rawSeconds = structure.reduce((sum, section) => sum + barsToSeconds(section.bars, bpm, meter.id), 0)

  const durationTarget = Number(input.durationSec) > 0 ? Number(input.durationSec) : 0
  if (durationTarget > 0 && rawSeconds > 0) {
    const factor = durationTarget / rawSeconds
    if (Math.abs(factor - 1) > 0.08) {
      structure = structure.map((section) => {
        const scaled = Math.max(2, Math.round((section.bars * factor) / 2) * 2)
        return Object.assign({}, section, { bars: scaled })
      })
      notes.push(
        '时长目标 ' + formatDuration(durationTarget) + ' 与预设结构（' + formatDuration(rawSeconds) + '）相差 '
        + Math.round(Math.abs(factor - 1) * 100) + '%，已按比例把每段小节数调整为偶数。',
      )
    }
  }

  const moods = toList(input.mood).length > 0 ? toList(input.mood) : genre.moods.slice()
  const instruments = toList(input.instruments).length > 0
    ? toList(input.instruments)
    : (dialect !== null ? dialect.instruments.slice(0, 4).concat(genre.instruments).slice(0, 5) : genre.instruments.slice())
  const mix = toList(input.mix).length > 0 ? toList(input.mix) : genre.mix.slice()
  const avoidInput = toList(input.avoid)
  const avoid = dialect !== null ? Array.from(new Set(avoidInput.concat(dialect.avoid || []))) : avoidInput
  const references = toList(input.references)
  const vocal = String(input.vocal || '').trim() || genre.vocal

  const seenKinds = {}
  const sections = []
  let startBar = 0
  let startSec = 0
  const totalSeconds = structure.reduce((sum, section) => sum + barsToSeconds(section.bars, bpm, meter.id), 0)

  for (let index = 0; index < structure.length; index += 1) {
    const entry = structure[index]
    const meta = SECTION_KINDS[entry.kind]
    seenKinds[entry.kind] = (seenKinds[entry.kind] || 0) + 1
    const occurance = seenKinds[entry.kind]
    const seconds = barsToSeconds(entry.bars, bpm, meter.id)
    let energy = meta.energy
    if (entry.kind === 'chorus' && index === structure.length - 1) energy += 5
    if (entry.kind === 'chorus' && occurance >= 2) energy += 3
    energy = clamp(Math.round(energy), 5, 100)
    const layerRule = LAYER_RULES[entry.kind] || []
    const layers = {}
    for (const layer of LAYERS) {
      const active = layerRule.includes(layer.id)
      layers[layer.id] = active ? (energy >= 50 ? 'on' : 'lite') : 'off'
    }
    const lineBudget = meta.instrumental === true ? 0 : Math.max(1, Math.round(entry.bars * (meta.lines || 0)))
    const syllableTarget = genre.syllables[entry.kind] || genre.syllables.default
    sections.push({
      id: entry.kind + '-' + String(occurance),
      index,
      kind: entry.kind,
      role: meta.label,
      label: meta.instrumental === true ? meta.label : meta.label + ' ' + String(occurance),
      bars: entry.bars,
      startBar,
      startSec: Math.round(startSec * 100) / 100,
      seconds: Math.round(seconds * 100) / 100,
      energy,
      instrumental: meta.instrumental === true,
      lines: lineBudget,
      syllableTarget,
      layers,
    })
    startBar += entry.bars
    startSec += seconds
  }

  const totalBars = startBar
  const curve = sections.map((section) => ({
    id: section.id,
    kind: section.kind,
    label: section.label,
    energy: section.energy,
    x: totalSeconds > 0 ? section.startSec / totalSeconds : 0,
    width: totalSeconds > 0 ? section.seconds / totalSeconds : 0,
  }))

  const vocalSections = sections.filter((section) => section.instrumental !== true)
  if (vocalSections.length === 0) notes.push('这套结构没有演唱段落：交付时按纯器乐处理（不需要歌词与歌词体检）。')
  if (dialect === null && (bpm < genre.bpm[0] || bpm > genre.bpm[1])) {
    notes.push('BPM ' + String(bpm) + ' 不在 ' + genre.label + ' 的典型区间 ' + genre.bpm[0] + '–' + genre.bpm[1] + '，AI 引擎可能明显跑偏。')
  }
  if (dialect !== null) {
    notes.push('音乐方言：' + dialect.label + '（' + dialect.scale + '），建议 ' + dialect.bpm[0] + '–' + dialect.bpm[1] + ' BPM；和弦池 ' + (dialect.chordLabels || []).join(' / ') + '。')
    if (bpm < dialect.bpm[0] || bpm > dialect.bpm[1]) {
      notes.push('当前 BPM 在方言区间之外，律动会走样。')
    }
    notes.push('歌词提示：' + dialect.lyricNote)
  }
  if (durationTarget > 0 && totalSeconds > durationTarget * 1.2) {
    notes.push('调整后实际时长 ' + formatDuration(totalSeconds) + '，仍长于目标；可再减一个副歌。')
  }

  const spec = {
    title,
    artist,
    slug: slugify(title),
    genreId: genre.id,
    genre: genre.label,
    bpm,
    key,
    mood: moods,
    vocal,
    instruments,
    mix,
    avoid,
    references,
    language,
    rap: genre.rap === true,
    durationTargetSec: durationTarget,
    words: genre.words,
    lyricsMax: genre.words[1],
    brief: String(input.brief || '').trim(),
    meter: meter.id,
    humanize: input.humanize === undefined || input.humanize === null ? null : input.humanize,
    finalChorusUp: Number(input.finalChorusUp) || 0,
    harmonicRhythm: Number(input.harmonicRhythm) || null,
    bridgeColor: input.bridgeColor !== false,
    dialectId: dialect === null ? null : dialect.id,
    dialect: dialect === null ? null : dialect.label,
    scale: dialect === null ? null : dialect.scale,
  }

  return {
    ok: true,
    spec,
    sections,
    totals: {
      bars: totalBars,
      seconds: Math.round(totalSeconds * 100) / 100,
      duration: formatDuration(totalSeconds),
      sections: sections.length,
      vocalSections: vocalSections.length,
      beatsPerBar: meter.barQuarters,
    meter: meter.id,
    },
    curve,
    arrangement: { layers: LAYERS, sections: sections.map((section) => ({ id: section.id, label: section.label, cells: section.layers })) },
    notes,
  }
}

/** Deterministic SVG for docs/export; the panel draws its own from `curve`. */
export function energyToSvg(curve, width = 640, height = 140, color = 'currentColor') {
  const points = Array.isArray(curve) ? curve : []
  if (points.length === 0) return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="140"></svg>'
  const pad = 16
  const innerW = width - pad * 2
  const innerH = height - pad * 2
  const steps = []
  for (const point of points) {
    const x1 = pad + point.x * innerW
    const x2 = pad + (point.x + point.width) * innerW
    const y = pad + innerH - (point.energy / 100) * innerH
    steps.push({ x1, x2, y, point })
  }
  const line = steps.map((step) => 'M' + step.x1.toFixed(1) + ' ' + step.y.toFixed(1) + 'H' + step.x2.toFixed(1)).join(' ')
  const area = steps.map((step) => 'M' + step.x1.toFixed(1) + ' ' + (height - pad) + 'V' + step.y.toFixed(1) + 'H' + step.x2.toFixed(1) + 'V' + (height - pad)).join(' ')
  const labels = steps.map((step) => '<text x="' + ((step.x1 + step.x2) / 2).toFixed(1) + '" y="' + (height - 4) + '" font-size="9" text-anchor="middle" fill="#888">' + escapeXml(String(Math.round(step.point.energy))) + '</text>').join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">'
    + '<path d="' + area + 'Z" fill="rgba(120,120,120,0.18)" />'
    + '<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2" />'
    + labels
    + '</svg>'
}

function escapeXml(text) {
  return text.replace(/[<>&'"]/g, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[character])
}

export function genreList() {
  return GENRES.map((genre) => ({ id: genre.id, label: genre.label, aliases: genre.aliases, bpm: genre.bpm, bpmDefault: genre.bpmDefault, key: genre.key, structure: genre.structure }))
}
