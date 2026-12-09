// Delivery layer: MIDI stems, a REAPER project template, a mix-bus plan, and stem balance analysis.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { analyzeAudio } from './audio.js'
import { DEFAULT_PPQ, writeMidi } from './midi.js'
import { meterOf } from './rhythm.js'

const PPQ = DEFAULT_PPQ

const BUS_LABELS = { drums: '鼓组总线', bass: '低频总线', chords: '键盘/和声总线', melody: '人声/主奏总线', fx: '音效/氛围总线' }

/** Split a composition into one single-track MIDI file per instrument. */
export function midiStems(composition, options) {
  const input = options || {}
  const ppq = Math.max(24, Math.round(Number(input.ppq) || PPQ))
  const meter = (composition && composition.meter) || meterOf('4/4')
  const barTicks = Number(meter.barTicks) > 0 ? Number(meter.barTicks) : ppq * 4
  const denominatorPower = Math.round(Math.log2(Number(meter.unit) || 4))
  const sections = Array.isArray(composition && composition.sections) ? composition.sections : []
  const markers = sections.map((section) => ({ tick: section.startBar * barTicks, text: section.label }))
  const collect = {
    chords: [],
    bass: [],
    melody: [],
    drums: [],
  }
  for (const section of sections) {
    for (const chord of section.chords || []) {
      for (const value of chord.notes) collect.chords.push({ tick: chord.startTick, midi: value, dur: Math.max(1, chord.beats * ppq - 20), velocity: 66 })
    }
    for (const note of section.bass || []) collect.bass.push(note)
    for (const note of section.melody || []) collect.melody.push(note)
    for (const note of section.drums || []) collect.drums.push(note)
  }
  const specs = [
    { id: 'chords', name: 'Chords', channel: 1, program: 4, notes: collect.chords },
    { id: 'bass', name: 'Bass', channel: 2, program: 38, notes: collect.bass },
    { id: 'melody', name: 'Melody', channel: 3, program: 73, notes: collect.melody },
    { id: 'drums', name: 'Drums', channel: 9, program: -1, notes: collect.drums },
  ]
  const stems = specs.map((spec) => {
    const buffer = writeMidi({
      bpm: composition.bpm || 120,
      ppq,
      beatsPerBar: Number(meter.beats) || 4,
      denominatorPower,
      tracks: [{ name: spec.name, channel: spec.channel, program: spec.program, markers, notes: spec.notes }],
    })
    return { id: spec.id, name: spec.name, channel: spec.channel, program: spec.program, notes: spec.notes.length, bytes: buffer.byteLength || buffer.length, buffer }
  })
  return {
    ok: true,
    meter: String(meter.id || '4/4'),
    bpm: composition.bpm || 120,
    ppq,
    stems,
    totalNotes: stems.reduce((sum, stem) => sum + stem.notes, 0),
  }
}

/** Write the stems next to the project and return a manifest. */
export function writeStems(dir, composition) {
  const result = midiStems(composition)
  const stemDir = join(dir, 'stems')
  mkdirSync(stemDir, { recursive: true })
  const files = []
  for (const stem of result.stems) {
    const target = join(stemDir, stem.id + '.midi')
    writeFileSync(target, stem.buffer)
    files.push({ name: 'stems/' + stem.id + '.midi', bytes: stem.buffer.length, notes: stem.notes, channel: stem.channel })
  }
  const manifest = {
    bpm: result.bpm,
    meter: result.meter,
    ppq: result.ppq,
    stems: files,
    generatedAt: new Date().toISOString(),
  }
  writeFileSync(join(stemDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')
  files.push({ name: 'stems/manifest.json', bytes: Buffer.byteLength(JSON.stringify(manifest), 'utf8'), notes: 0, channel: 0 })
  return { ok: true, dir: stemDir, files, manifest }
}

function rppString(value) {
  return '"' + String(value).replace(/"/g, "'") + '"'
}

/**
 * Minimal REAPER project: tempo + metre, one track per MIDI stem, section markers.
 * This is the plain-text RPP format, so it can be generated without a DAW.
 */
export function writeReaperProject(options) {
  const input = options || {}
  const title = String(input.title || 'Untitled')
  const bpm = Number(input.bpm) || 120
  const meter = meterOf(input.meter || '4/4')
  const sections = Array.isArray(input.sections) ? input.sections : []
  const stems = Array.isArray(input.stems) ? input.stems : []
  const barSeconds = (meter.barQuarters * 60) / bpm
  const totalBars = sections.reduce((sum, section) => sum + (Number(section.bars) || 0), 0) || 8
  const length = Math.max(1, totalBars * barSeconds)
  const lines = ['<REAPER_PROJECT 0.1 "7.0" ' + String(Date.now()), '  TEMPO ' + String(bpm) + ' ' + String(meter.beats) + ' ' + String(meter.unit), '  PLAYRATE 1 1 0.25 4', '  SAMPLERATE 48000 0 0']
  for (const stem of stems) {
    lines.push('  <TRACK')
    lines.push('    NAME ' + rppString(stem.name || stem.id))
    lines.push('    VOLPAN 1 0 -1 -1 1')
    lines.push('    <ITEM')
    lines.push('      POSITION 0')
    lines.push('      SNAPOFFS 0')
    lines.push('      LENGTH ' + length.toFixed(6))
    lines.push('      SOFFS 0')
    lines.push('      NAME ' + rppString(stem.id + '.midi'))
    lines.push('      <SOURCE MIDI')
    lines.push('        FILE ' + rppString('stems/' + stem.id + '.midi'))
    lines.push('      >')
    lines.push('    >')
    lines.push('  >')
  }
  let markerIndex = 1
  for (const section of sections) {
    const position = (Number(section.startBar) || 0) * barSeconds
    lines.push('  MARKER ' + String(markerIndex) + ' ' + position.toFixed(6) + ' ' + rppString(section.label || ('Section ' + markerIndex)))
    markerIndex += 1
  }
  lines.push('>')
  return {
    ok: true,
    title,
    bpm,
    meter: meter.id,
    bars: totalBars,
    seconds: Math.round(length * 100) / 100,
    tracks: stems.length,
    markers: markerIndex - 1,
    text: lines.join('\n') + '\n',
  }
}

/**
 * A concrete bus plan: what to do on each bus and what level to hit.
 * Numbers are starting points for a rock/pop mix, scaled by genre and dialect, not masters.
 */
export function mixPlan(options) {
  const input = options || {}
  const genreId = String(input.genreId || 'pop')
  const dialect = input.dialect || null
  const meter = meterOf(input.meter || '4/4')
  const loud = ['hip-hop-trap', 'techno', 'house', 'k-pop'].includes(genreId)
  const organic = ['indie-folk', 'alt-rock', 'rnb-soul'].includes(genreId) || (dialect !== null && ['flamenco', 'celtic-dorian', 'blues-shuffle', 'gospel-soul'].includes(dialect.id))
  const buses = [
    {
      id: 'drums', label: BUS_LABELS.drums,
      processing: [
        '总线胶水压缩：ratio 2:1，attack 20–30 ms，release 150–250 ms，只压 2–3 dB',
        loud ? '底鼓与 808/贝斯做侧链（sidechain），衰减 2–4 dB，release 与拍长对齐' : '底鼓与军鼓的 sum 峰值控制到 -6 dBFS',
        '高通 25–30 Hz 去掉直流与隆隆声',
      ],
      targets: { peakDb: -6, shortTermLufs: loud ? -10 : -13 },
    },
    {
      id: 'bass', label: BUS_LABELS.bass,
      processing: [
        '低通 3.5–5 kHz 给主唱让位；' + (organic ? '保留指弹的瞬态' : '正弦/808 段做饱和增加谐波'),
        '与鼓组共享侧链，确保每次底鼓后低频让出 2–4 dB',
        '单声道化到 120 Hz 以下',
      ],
      targets: { peakDb: -8, shortTermLufs: -16 },
    },
    {
      id: 'chords', label: BUS_LABELS.chords,
      processing: [
        '高通 120–200 Hz 避免与低频打架',
        organic ? '保留动态，少压缩（≤1.5 dB）' : '轻微饱和 + 宽度处理（M/S 中 30% 侧信号）',
        '副歌里可以叠一层高八度或 pad，但保持 -3 dB 以下',
      ],
      targets: { peakDb: -12, shortTermLufs: -18 },
    },
    {
      id: 'melody', label: BUS_LABELS.melody,
      processing: [
        '人声链：高通 80–100 Hz → 去齿音 5–8 kHz → 压缩 3:1（4–6 dB）→ 少量空气感 EQ +2 dB @ 12 kHz',
        '平行压缩（parallel）混 15–20% 提升存在感，不牺牲动态',
        '用短延迟（1/8 或 1/16 note，反馈 15%）做厚度，混响 pre-delay 20–30 ms',
      ],
      targets: { peakDb: -6, shortTermLufs: -16 },
    },
    {
      id: 'fx', label: BUS_LABELS.fx,
      processing: ['整体压低 -18 dBFS 以下，只在段落切换处出现', '避免与主唱的齿音频段冲突（5–8 kHz）'],
      targets: { peakDb: -18, shortTermLufs: -26 },
    },
  ]
  const notes = []
  if (meter.compound) notes.push('复合拍（' + meter.id + '）：侧链 release 要跟复合拍脉冲（每 ' + String(meter.pulseQuarters) + ' 个四分音符）对齐，不要按 4/4 的拍长设。')
  if (meter.odd) notes.push('奇数拍（' + meter.id + '）：压缩器的 release 很难自动跟随，建议用侧链键控或手动画包络。')
  if (dialect !== null) notes.push('方言「' + dialect.label + '」：' + (dialect.avoid || []).slice(0, 2).join('、') + ' 这些元素在混音里也不要出现。')

  return {
    ok: true,
    genre: genreId,
    dialect: dialect === null ? null : dialect.id,
    meter: meter.id,
    buses,
    master: {
      targetLufs: -14,
      truePeakDb: -1,
      processing: ['总线限峰（true peak -1 dBTP）', '最后一遍整体响度对齐到 -14 LUFS-I', '导出 24-bit WAV，44.1/48 kHz'],
    },
    checklist: [
      '每个总线单独 solo 检查：有没有不该出现的低频/齿音',
      '副歌比主歌响 1.5–2 LU（LUFS short-term），不要靠压缩堆',
      '人声在任何段落都要听得清：与伴奏做 A/B 对比',
      '导出前测一次整体 LUFS-I 与 true peak',
    ],
    notes,
  }
}

/**
 * Measure rendered stem WAVs and report relative balance.
 * Expects files named after the stem ids (drums.wav, bass.wav, ...).
 */
export async function analyzeStems(dir) {
  const path = String(dir || '').trim()
  if (path === '') return { ok: false, error: '需要分轨目录。' }
  let entries = []
  try {
    entries = readdirSync(path, { withFileTypes: true })
  } catch (error) {
    return { ok: false, error: '读不到目录：' + String(error && error.message ? error.message : error) }
  }
  const files = entries.filter((entry) => entry.isFile() && /\.(wav|flac|aiff|aif)$/i.test(entry.name))
  if (files.length === 0) return { ok: false, error: '目录里没有 wav/flac/aiff 分轨。' }
  const stems = []
  for (const entry of files) {
    const report = await analyzeAudio(join(path, entry.name))
    stems.push({
      name: entry.name,
      ok: report.ok === true,
      integrated: report.ok === true ? report.loudness.integrated : null,
      truePeak: report.ok === true ? report.loudness.truePeak : null,
      duration: report.ok === true ? report.format.duration : '—',
      error: report.ok === true ? null : report.error,
    })
  }
  const measured = stems.filter((stem) => stem.integrated !== null)
  const loudest = measured.slice().sort((a, b) => b.integrated - a.integrated)[0]
  // Arithmetic mean of the stem loudness values: a sanity indicator, not the loudness of the mix bus.
  const average = measured.length === 0 ? null : measured.reduce((sum, stem) => sum + stem.integrated, 0) / measured.length
  const findings = []
  for (const stem of measured) {
    if (stem.truePeak !== null && stem.truePeak > -0.5) findings.push({ ruleId: 'mix/stem-peak', severity: 'warning', where: stem.name, expected: '≤ -1 dBTP', actual: String(stem.truePeak) + ' dBTP', fix: '分轨头上有削波或限峰过狠，先把这一轨降 1–2 dB。' })
  }
  if (loudest !== undefined && measured.length > 1) {
    const second = measured.slice().sort((a, b) => b.integrated - a.integrated)[1]
    if (Math.abs(loudest.integrated - second.integrated) > 6) {
      findings.push({ ruleId: 'mix/stem-balance', severity: 'info', where: loudest.name, expected: '最响两轨相差 ≤ 6 dB', actual: String(Math.round((loudest.integrated - second.integrated) * 10) / 10) + ' dB', fix: '这两轨的主次关系太强，确认是否是有意的（例如人声压过一切）。' })
    }
  }
  return {
    ok: true,
    dir: path,
    stems,
    balance: {
      count: measured.length,
      loudest: loudest === undefined ? null : loudest.name,
      averageLufs: average === null ? null : Math.round(average * 10) / 10,
      spreadDb: measured.length < 2 ? null : Math.round((measured[0].integrated - measured[measured.length - 1].integrated) * 10) / 10,
    },
    findings,
    note: '分轨平衡是相对判断：分轨的平均响度不等于总线响度（相位与压缩会改变结果），这里只看单轨之间的关系。',
  }
}

export function renderMixPlan(plan) {
  if (plan === null || plan === undefined || plan.ok !== true) return '# 混音\n\n没有结果。'
  const lines = ['# 混音总线建议 · ' + plan.genre + (plan.dialect === null ? '' : ' / ' + plan.dialect), '']
  for (const bus of plan.buses) {
    lines.push('## ' + bus.label)
    for (const step of bus.processing) lines.push('- ' + step)
    lines.push('- 目标：峰值 ' + String(bus.targets.peakDb) + ' dBFS · 短时 ' + String(bus.targets.shortTermLufs) + ' LUFS')
    lines.push('')
  }
  lines.push('## 母带')
  for (const step of plan.master.processing) lines.push('- ' + step)
  lines.push('- 目标：' + String(plan.master.targetLufs) + ' LUFS-I / ' + String(plan.master.truePeakDb) + ' dBTP')
  if (plan.notes.length > 0) {
    lines.push('')
    for (const note of plan.notes) lines.push('> ' + note)
  }
  return lines.join('\n')
}
