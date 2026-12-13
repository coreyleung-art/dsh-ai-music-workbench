// 可视化数据：和弦轨、响度曲线、频谱、音域、歌词与旋律对齐。
// 一次算完给面板用；按 (slug + project mtime + mix mtime) 缓存，避免每次轮询重跑 compose。
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { compose } from './compose.js'
import { parseWav, buildEnvelope } from './levels.js'

const cache = new Map()
// 只分析前 6 秒：频谱用来判断音色倾向，不需要整首。
const ANALYSIS_SECONDS = 6
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

function noteName(midi) {
  const value = Math.round(Number(midi))
  return NAMES[((value % 12) + 12) % 12] + String(Math.floor(value / 12) - 1)
}

/** 从混音算每条频段能量（24 个对数频段，取前 30 秒平均）。 */
function spectrumBands(path, bandCount) {
  if (existsSync(path) === false) return null
  const parsed = parseWav(readFileSync(path))
  if (parsed.ok !== true) return null
  const count = Number(bandCount) || 24
  const frame = 2048
  const bands = new Array(count).fill(0)
  const sampleRate = parsed.sampleRate
  const maxFrames = Math.min(Math.floor(parsed.frames / frame), Math.round((6 * sampleRate) / frame))
  let used = 0
  for (let index = 0; index < maxFrames; index += 1) {
    const start = index * frame
    const bins = new Array(count).fill(0)
    // 粗糙 DFT：只算 24 个频段的中心 bin 附近，避免 O(n²)
    for (let band = 0; band < count; band += 1) {
      const lowHz = 40 * Math.pow(2, (band * 7) / count)
      const highHz = 40 * Math.pow(2, ((band + 1) * 7) / count)
      const lowBin = Math.max(1, Math.floor((lowHz * frame) / sampleRate))
      const highBin = Math.max(lowBin + 1, Math.min(frame / 2, Math.ceil((highHz * frame) / sampleRate)))
      let energy = 0
      for (let bin = lowBin; bin < highBin; bin += 1) {
        let real = 0
        let imag = 0
        for (let sample = 0; sample < frame; sample += 32) {
          const angle = (2 * Math.PI * bin * sample) / frame
          const value = parsed.readSample(start + sample, 0)
          real += value * Math.cos(angle)
          imag -= value * Math.sin(angle)
        }
        energy += real * real + imag * imag
      }
      bins[band] = energy
    }
    const max = Math.max.apply(null, bins.concat([1e-9]))
    for (let band = 0; band < count; band += 1) bands[band] += bins[band] / max
    used += 1
  }
  if (used === 0) return null
  return bands.map((value) => Math.round((value / used) * 1000) / 1000)
}

/** 响度曲线：每秒一条（基于 RMS 的近似 LUFS，绝对值不保证是标准 LUFS）。 */
function loudnessCurve(path) {
  const built = buildEnvelope(path)
  if (built.ok !== true) return null
  const perSecond = Math.max(1, Math.round(1000 / built.envelope.frameMs))
  const points = []
  for (let index = 0; index < built.envelope.frames.length; index += perSecond) {
    const slice = built.envelope.frames.slice(index, index + perSecond)
    const rms = Math.sqrt(slice.reduce((sum, frame) => sum + frame.rms * frame.rms, 0) / Math.max(1, slice.length))
    points.push({ t: index / perSecond, db: Math.round(20 * Math.log10(Math.max(1e-9, rms)) * 10) / 10 })
  }
  return points
}

/**
 * 汇总一个工程的可视化数据。
 * @returns {{ok:boolean, chords:Array, loudness:Array, spectrum:Array, range:object, alignment:Array}}
 */
export function projectVisuals(projectDir, slug) {
  const base = join(projectDir, '.music-hub', String(slug || ''))
  const projectFile = join(base, 'project.json')
  if (existsSync(projectFile) === false) return { ok: false, error: '找不到工程：' + String(slug) }
  const mixFile = join(base, 'mix.wav')
  const key = [slug, statSync(projectFile).mtimeMs, existsSync(mixFile) ? statSync(mixFile).mtimeMs : 0].join('|')
  if (cache.has(key)) return { ok: true, cached: true, ...cache.get(key) }

  const project = JSON.parse(readFileSync(projectFile, 'utf8'))
  const spec = (project.plan && project.plan.spec) || {}
  const bpm = Number((project.plan && project.plan.bpm) || spec.bpm) || 100
  const secPerBeat = 60 / bpm
  const composed = compose({ plan: project.plan })

  const chords = []
  const alignment = []
  let melodyLow = null
  let melodyHigh = null
  for (const section of (composed.ok === true ? composed.sections : [])) {
    const baseSec = Number(section.startSec) || 0
    for (const chord of section.chords || []) {
      const startSec = baseSec + (Number(chord.startBeat) || 0) * secPerBeat
      const endSec = startSec + (Number(chord.beats) || 4) * secPerBeat
      chords.push({ section: section.label, name: String(chord.name || ''), roman: String(chord.roman || ''), startSec: Math.round(startSec * 100) / 100, endSec: Math.round(endSec * 100) / 100 })
    }
    for (const note of section.melody || []) {
      if (melodyLow === null || note.midi < melodyLow) melodyLow = note.midi
      if (melodyHigh === null || note.midi > melodyHigh) melodyHigh = note.midi
    }
    const melodyCount = (section.melody || []).length
    const planSection = (project.plan.sections || []).find((entry) => entry.id === section.id) || {}
    const target = Array.isArray(planSection.syllableTarget) ? planSection.syllableTarget : null
    alignment.push({
      section: section.label,
      lines: Number(planSection.lines) || 0,
      target: target === null ? null : target[0] + '–' + target[1],
      melody: melodyCount,
      syllables: (section.melody || []).filter((note) => String(note.syllable || '') !== '').length,
      ok: target === null ? null : melodyCount >= target[0] && melodyCount <= target[1] * 2,
    })
  }

  const result = {
    slug: String(slug),
    bpm,
    seconds: chords.length > 0 ? chords[chords.length - 1].endSec : 0,
    chords,
    loudness: existsSync(mixFile) ? loudnessCurve(mixFile) : null,
    spectrum: existsSync(mixFile) ? spectrumBands(mixFile, 24) : null,
    range: melodyLow === null ? null : { low: melodyLow, high: melodyHigh, lowName: noteName(melodyLow), highName: noteName(melodyHigh), notes: melodyHigh - melodyLow + 1 },
    alignment,
    note: chords.length === 0 ? '还没有和弦数据：先作曲。' : '和弦轨来自 compose 结果；响度是基于 RMS 的近似值，不是标准 LUFS 表。',
  }
  cache.set(key, result)
  if (cache.size > 12) cache.delete(cache.keys().next().value)
  return { ok: true, ...result }
}

export function clearVisualsCache() {
  cache.clear()
}
