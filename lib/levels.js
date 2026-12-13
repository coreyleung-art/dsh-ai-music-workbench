// 每轨真实电平：解析 WAV → 每 100ms 一帧 RMS → 面板按播放位置取。
// 只读本地文件、无依赖；结果按 (路径 + mtime) 缓存，避免每次轮询都重算。
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const dbFromAmplitude = (amplitude) => 20 * Math.log10(Math.max(1e-9, Number(amplitude) || 0))

const FRAME_MS = 100
const cache = new Map()

/** 解析 WAV（PCM 16/24/32-bit 或 float32），返回 {ok, sampleRate, channels, frames, read} */
export function parseWav(buffer) {
  if (buffer.length < 44) return { ok: false, error: '文件太短，不是 WAV' }
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    return { ok: false, error: '不是 RIFF/WAVE 文件' }
  }
  let offset = 12
  let format = null
  let dataStart = -1
  let dataLength = 0
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4)
    const size = buffer.readUInt32LE(offset + 4)
    const body = offset + 8
    if (id === 'fmt ') {
      format = {
        audioFormat: buffer.readUInt16LE(body),
        channels: buffer.readUInt16LE(body + 2),
        sampleRate: buffer.readUInt32LE(body + 4),
        bitsPerSample: buffer.readUInt16LE(body + 14),
      }
    } else if (id === 'data') {
      dataStart = body
      dataLength = Math.min(size, buffer.length - body)
      break
    }
    offset = body + size + (size % 2)
  }
  if (format === null || dataStart < 0) return { ok: false, error: '缺少 fmt 或 data 块' }
  const bytesPerSample = Math.max(1, Math.floor(format.bitsPerSample / 8))
  const frameBytes = bytesPerSample * format.channels
  const frames = Math.floor(dataLength / frameBytes)
  const readSample = (frameIndex, channel) => {
    const position = dataStart + frameIndex * frameBytes + channel * bytesPerSample
    if (format.audioFormat === 3 && format.bitsPerSample === 32) return buffer.readFloatLE(position)
    if (format.bitsPerSample === 16) return buffer.readInt16LE(position) / 32768
    if (format.bitsPerSample === 24) {
      const low = buffer.readUInt16LE(position)
      const high = buffer.readInt8(position + 2)
      return ((high << 16) | low) / 8388608
    }
    if (format.bitsPerSample === 32) return buffer.readInt32LE(position) / 2147483648
    return 0
  }
  return { ok: true, sampleRate: format.sampleRate, channels: format.channels, bitsPerSample: format.bitsPerSample, frames, readSample }
}

/** 计算整条轨的电平包络（每 FRAME_MS 一帧）。 */
export function buildEnvelope(path) {
  if (existsSync(path) === false) return { ok: false, error: '找不到音频：' + path }
  const stat = statSync(path)
  const key = path + '|' + stat.mtimeMs
  if (cache.has(key)) return { ok: true, envelope: cache.get(key), cached: true }
  const parsed = parseWav(readFileSync(path))
  if (parsed.ok !== true) return parsed
  const frameSamples = Math.max(1, Math.round((parsed.sampleRate * FRAME_MS) / 1000))
  const frames = []
  for (let start = 0; start < parsed.frames; start += frameSamples) {
    const end = Math.min(parsed.frames, start + frameSamples)
    let sum = 0
    let peak = 0
    for (let index = start; index < end; index += 1) {
      for (let channel = 0; channel < parsed.channels; channel += 1) {
        const value = parsed.readSample(index, channel)
        sum += value * value
        const magnitude = Math.abs(value)
        if (magnitude > peak) peak = magnitude
      }
    }
    const count = Math.max(1, (end - start) * parsed.channels)
    frames.push({ rms: Math.sqrt(sum / count), peak })
  }
  const envelope = { sampleRate: parsed.sampleRate, frameMs: FRAME_MS, frames, seconds: parsed.frames / parsed.sampleRate }
  cache.set(key, envelope)
  if (cache.size > 40) cache.delete(cache.keys().next().value)
  return { ok: true, envelope, cached: false }
}

/** 取某个时间点的电平（0–1 归一化 + dB）。 */
export function levelAt(envelope, seconds) {
  if (envelope === undefined || envelope.frames.length === 0) return { norm: 0, rmsDb: -90, peakDb: -90 }
  const index = Math.max(0, Math.min(envelope.frames.length - 1, Math.round((seconds * 1000) / envelope.frameMs)))
  const frame = envelope.frames[index]
  // 参考 -60 dBFS：低于它算静音，高于 -6 dBFS 算满格
  const norm = Math.max(0, Math.min(1, (dbFromAmplitude(frame.rms) + 60) / 54))
  return {
    norm: Math.round(norm * 1000) / 1000,
    rmsDb: Math.round(dbFromAmplitude(frame.rms) * 10) / 10,
    peakDb: Math.round(dbFromAmplitude(frame.peak) * 10) / 10,
    at: Math.round(((index * envelope.frameMs) / 1000) * 100) / 100,
  }
}

const STEMS = ['chords', 'bass', 'melody', 'counter', 'drums']

/** 一个工程在某个时间点的所有轨道电平。 */
export function projectLevels(projectDir, slug, seconds) {
  // 兼容两种布局：<dir>/.music-hub/<slug>（旧）与 <home>/projects/<slug>（仓库）
  const candidates = [
    join(projectDir, '.music-hub', String(slug || '')),
    join(projectDir, 'projects', String(slug || '')),
  ]
  const base = candidates.find((candidate) => existsSync(candidate)) || candidates[0]
  const stems = []
  for (const stem of STEMS) {
    const file = join(base, 'stems', stem + '.wav')
    const built = buildEnvelope(file)
    if (built.ok !== true) continue
    const level = levelAt(built.envelope, Number(seconds) || 0)
    stems.push({ id: stem, file: 'stems/' + stem + '.wav', seconds: Math.round(built.envelope.seconds * 100) / 100, ...level })
  }
  return {
    ok: true,
    slug: String(slug || ''),
    at: Math.round((Number(seconds) || 0) * 100) / 100,
    available: stems.length > 0,
    stems,
    note: stems.length === 0 ? '还没有分轨：先渲染一次（audio 或 mix render）再来看电平。' : '电平来自分轨 WAV 的 100ms RMS 包络，不是假数据。',
  }
}

/**
 * 峰值波形：把整首混音压成 buckets 个 [min,max] 峰值对，供 SVG 画波形。
 * 与包络共用 WAV 解析与缓存思路，但按"整首"等比切分，适合静态显示。
 */
export function waveformPeaks(path, buckets) {
  if (existsSync(path) === false) return { ok: false, error: '找不到音频：' + path }
  const stat = statSync(path)
  const key = 'peaks|' + path + '|' + stat.mtimeMs + '|' + String(buckets || 240)
  if (cache.has(key)) return { ok: true, peaks: cache.get(key), cached: true }
  const parsed = parseWav(readFileSync(path))
  if (parsed.ok !== true) return parsed
  const count = Math.max(16, Math.min(2000, Number(buckets) || 240))
  const perBucket = Math.max(1, Math.floor(parsed.frames / count))
  const peaks = []
  for (let bucket = 0; bucket < count; bucket += 1) {
    const start = bucket * perBucket
    const end = Math.min(parsed.frames, start + perBucket)
    let min = 0
    let max = 0
    for (let index = start; index < end; index += 1) {
      for (let channel = 0; channel < parsed.channels; channel += 1) {
        const value = parsed.readSample(index, channel)
        if (value < min) min = value
        if (value > max) max = value
      }
    }
    peaks.push([Math.round(min * 1000) / 1000, Math.round(max * 1000) / 1000])
  }
  const result = { peaks, seconds: parsed.frames / parsed.sampleRate, buckets: peaks.length, sampleRate: parsed.sampleRate }
  cache.set(key, result)
  return { ok: true, peaks: result, cached: false }
}
