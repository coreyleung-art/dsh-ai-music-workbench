// Open-source integration probe: what is installed, and what each tool would unlock.
// Probes only — nothing is installed or configured by this module.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { findFluidSynth, findSoundFont } from './render.js'

const run = promisify(execFile)

/**
 * Each entry: how to probe, what category it is, and what it unlocks in this workbench.
 * Licences are noted for redistribution decisions; availability is probed per machine.
 */
export const TOOLS = [
  {
    id: 'ffmpeg', label: 'FFmpeg', category: 'audio-io', probe: ['-version'],
    unlocks: '母带实测（ebur128）、两遍 loudnorm、分轨渲染、相位/响度分析',
    license: 'LGPL/GPL', status: 'required',
  },
  {
    id: 'ffprobe', label: 'ffprobe', category: 'audio-io', probe: ['-version'],
    unlocks: '音频格式/时长/采样率探测', license: 'LGPL/GPL', status: 'recommended',
  },
  {
    id: 'fluidsynth', label: 'FluidSynth', category: 'synth', probe: ['--version'],
    unlocks: '用 SoundFont(.sf2) 把 composition.mid 渲染成更像样的音色（替代内置草图合成器）',
    license: 'LGPL-2.1', status: 'optional',
  },
  {
    id: 'sox', label: 'SoX', category: 'audio-io', probe: ['--version'],
    unlocks: '额外的重采样/抖动/声道处理，以及 normalize 增益（内置合成器之外的批量处理）',
    license: 'GPL-2.0', status: 'optional',
  },
  {
    id: 'lilypond', label: 'LilyPond', category: 'notation', probe: ['--version'],
    unlocks: '从 MIDI 生成排版级五线谱/歌词（midi2ly → .ly → PDF/PNG）', license: 'GPL-3.0', status: 'optional',
  },
  {
    id: 'midi2ly', label: 'midi2ly', category: 'notation', probe: ['--version'],
    unlocks: 'MIDI → LilyPond 源码（LilyPond 自带）', license: 'GPL-3.0', status: 'optional',
  },
  {
    id: 'demucs', label: 'Demucs', category: 'analysis', probe: ['--help'],
    unlocks: '对成品音频做分轨（人声/鼓/贝斯/其他），用于拿回编曲信息或替换音色', license: 'MIT', status: 'optional',
  },
  {
    id: 'basic-pitch', label: 'Basic Pitch', category: 'analysis', probe: ['--help'],
    unlocks: '音频 → MIDI 转写（把一段人声哼唱变成可编辑的旋律）', license: 'Apache-2.0', status: 'optional',
  },
  {
    id: 'rubberband', label: 'Rubber Band CLI', category: 'audio-io', probe: ['--version'],
    unlocks: '高质量变速变调（给副歌升调或做 remix 版本）', license: 'GPL-2.0', status: 'optional',
  },
  {
    id: 'timidity', label: 'TiMidity++', category: 'synth', probe: ['--version'],
    unlocks: '另一种 SoundFont 渲染路径（轻量、老牌）', license: 'GPL-2.0', status: 'optional',
  },
]

async function probeTool(tool) {
  try {
    const { stdout } = await run(tool.id, tool.probe, { timeout: 15000, windowsHide: true, maxBuffer: 2 * 1024 * 1024 })
    const text = String(stdout || '').trim()
    const version = text.split(/\r?\n/).find((line) => line.trim() !== '') || 'installed'
    return { available: true, version: version.slice(0, 120) }
  } catch {
    return { available: false, version: null }
  }
}

/** Probe every tool in parallel and add the SoundFont that FluidSynth would need. */
export async function probeIntegrations() {
  const results = await Promise.all(TOOLS.map(async (tool) => {
    const probe = await probeTool(tool)
    return Object.assign({}, tool, probe, { probe: undefined })
  }))
  const fluidsynth = await findFluidSynth()
  const soundfont = findSoundFont()
  const available = results.filter((entry) => entry.available)
  return {
    ok: true,
    tools: results,
    available: available.map((entry) => entry.id),
    missing: results.filter((entry) => !entry.available).map((entry) => entry.id),
    soundfont,
    fluidsynthReady: fluidsynth.available && soundfont !== null,
    summary: {
      installed: available.length,
      total: results.length,
      notation: results.some((entry) => entry.category === 'notation' && entry.available),
      stemSeparation: results.some((entry) => entry.id === 'demucs' && entry.available),
      transcription: results.some((entry) => entry.id === 'basic-pitch' && entry.available),
    },
    note: '这里只做可执行文件探测，不安装、不配置。标 optional 的工具需要你自己装；装上后对应动作会自动从「不可用」变成可用。',
  }
}

/** Which of this workbench's actions gain capability from what is installed. */
export function integrationMatrix(probe)
 {
  const has = (id) => Array.isArray(probe && probe.available) && probe.available.includes(id)
  return [
    { feature: '母带实测与两遍 loudnorm', requires: ['ffmpeg'], ready: has('ffmpeg'), fallback: '无' },
    { feature: 'WAV 渲染（内置合成器）', requires: [], ready: true, fallback: '无需外部工具' },
    { feature: '更高音色的渲染', requires: ['fluidsynth', '.sf2'], ready: probe !== undefined && probe.fluidsynthReady === true, fallback: '内置草图合成器' },
    { feature: '五线谱/歌词排版', requires: ['lilypond'], ready: has('lilypond'), fallback: '导出 MIDI 与和弦谱（.md）' },
    { feature: '成品音频分轨', requires: ['demucs'], ready: has('demucs'), fallback: '只分析，不分轨' },
    { feature: '音频转 MIDI', requires: ['basic-pitch'], ready: has('basic-pitch'), fallback: '只分析，不转写' },
    { feature: '变速变调', requires: ['rubberband'], ready: has('rubberband'), fallback: '改调式重新生成' },
  ]
}

export function renderIntegrations(probe) {
  if (probe === null || probe === undefined || probe.ok !== true) return '# 开源工具\n\n没有结果。'
  const lines = ['# 开源工具探测', '', '已装 ' + String(probe.summary.installed) + '/' + String(probe.summary.total) + ' · SoundFont：' + (probe.soundfont || '未找到')]
  lines.push('')
  lines.push('| 工具 | 类别 | 状态 | 版本 | 能解锁 |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const tool of probe.tools) {
    lines.push('| ' + tool.label + ' | ' + tool.category + ' | ' + (tool.available ? '✅' : '—') + ' | ' + (tool.version || '未安装') + ' | ' + tool.unlocks + ' |')
  }
  lines.push('')
  lines.push('> ' + probe.note)
  return lines.join('\n')
}
