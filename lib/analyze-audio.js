// 音频特征：把一段音频变成可比较的数字。
// 这里只做"能测量的东西"：速度、疏密、明暗、动态、噪声底、宽度、调性。
// 不做乐器识别、不做和弦识别——那是另一量级的模型，本插件不假装能做。
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { onsetEnvelope, pickOnsets, estimateTempo } from './onsets.js'
import { fingerprintBuffer } from './timbre.js'
import { fft } from './onsets.js'

const PITCH_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** 用 ffmpeg 解码为 float32 PCM（mono 或 stereo）。 */
export function decodePcm(path, options) {
  const input = options || {}
  const sampleRate = Number(input.sampleRate) || 22050
  const channels = input.channels === 2 ? 2 : 1
  if (existsSync(String(path)) === false) return { ok: false, error: '找不到音频文件：' + String(path) }
  try {
    const buffer = execFileSync('ffmpeg', [
      '-v', 'error', '-i', String(path),
      '-f', 'f32le', '-acodec', 'pcm_f32le', '-ac', String(channels), '-ar', String(sampleRate), '-',
    ], { maxBuffer: 1024 * 1024 * 256 })
    const floats = new Float32Array(buffer.buffer, buffer.byteOffset, Math.floor(buffer.byteLength / 4))
    const left = new Float32Array(Math.floor(floats.length / channels))
    const right = channels === 2 ? new Float32Array(left.length) : left
    for (let index = 0; index < left.length; index += 1) {
      left[index] = floats[index * channels]
      if (channels === 2) right[index] = floats[index * channels + 1]
    }
    return { ok: true, left, right, sampleRate, channels, seconds: left.length / sampleRate }
  } catch (error) {
    return { ok: false, error: 'ffmpeg 解码失败：' + String(error && error.message ? error.message : error) }
  }
}

function rms(samples, from, to) {
  let total = 0
  for (let index = from; index < to; index += 1) total += samples[index] * samples[index]
  return Math.sqrt(total / Math.max(1, to - from))
}

/** 噪声底：取最安静 10% 帧的 RMS 中位数（近似 tape/hiss 水平）。 */
function noiseFloorDb(mono, sampleRate) {
  const frame = Math.round(sampleRate * 0.05)
  const levels = []
  for (let start = 0; start + frame <= mono.length; start += frame) levels.push(rms(mono, start, start + frame))
  if (levels.length === 0) return -90
  const sorted = levels.slice().sort((left, right) => left - right)
  const quiet = sorted.slice(0, Math.max(1, Math.floor(sorted.length * 0.1)))
  const level = quiet.reduce((sum, value) => sum + value, 0) / quiet.length
  return Math.round(20 * Math.log10(Math.max(1e-9, level)) * 10) / 10
}

/** 立体声宽度：左右差值与和值的能量比，0=单声道。 */
function stereoWidth(left, right) {
  let side = 0
  let mid = 0
  for (let index = 0; index < left.length; index += 1) {
    const m = (left[index] + right[index]) / 2
    const s = (left[index] - right[index]) / 2
    mid += m * m
    side += s * s
  }
  if (mid + side <= 1e-12) return 0
  return Math.round((side / (mid + side)) * 1000) / 1000
}

/** 低频/高频能量比（截止 200 Hz / 4 kHz）。 */
function bandRatios(mono, sampleRate) {
  const frame = 2048
  let low = 0
  let high = 0
  let total = 0
  for (let start = 0; start + frame <= mono.length; start += frame * 2) {
    const re = new Float32Array(frame)
    const im = new Float32Array(frame)
    for (let index = 0; index < frame; index += 1) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (frame - 1))
      re[index] = mono[start + index] * window
    }
    fft(re, im)
    for (let bin = 1; bin < frame / 2; bin += 1) {
      const magnitude = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin])
      const hz = (bin * sampleRate) / frame
      total += magnitude
      if (hz < 200) low += magnitude
      if (hz > 4000) high += magnitude
    }
  }
  const sum = Math.max(1e-9, total)
  return { lowRatio: Math.round((low / sum) * 1000) / 1000, highRatio: Math.round((high / sum) * 1000) / 1000 }
}

/** chroma 峰值猜测主音与调式（大/小/五声）。 */
function guessKey(mono, sampleRate) {
  const frame = 4096
  const chroma = new Float64Array(12)
  let used = 0
  for (let start = 0; start + frame <= mono.length; start += frame) {
    const re = new Float32Array(frame)
    const im = new Float32Array(frame)
    for (let index = 0; index < frame; index += 1) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (frame - 1))
      re[index] = mono[start + index] * window
    }
    fft(re, im)
    used += 1
    for (let bin = 2; bin < frame / 2; bin += 1) {
      const hz = (bin * sampleRate) / frame
      if (hz < 60 || hz > 2000) continue
      const midi = Math.round(69 + 12 * Math.log2(hz / 440))
      const magnitude = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin])
      chroma[((midi % 12) + 12) % 12] += magnitude
    }
  }
  if (used === 0) return null
  let best = 0
  for (let index = 1; index < 12; index += 1) if (chroma[index] > chroma[best]) best = index
  const profile = Array.from(chroma).map((value, index) => ({ pc: index, name: PITCH_CLASSES[index], value: Math.round(value) })).sort((left, right) => right.value - left.value)
  // 大三/小三由主音的三度决定
  const third = [4, 3].map((offset) => chroma[(best + offset) % 12])
  const mode = third[0] >= third[1] ? 'major' : 'minor'
  const fifth = chroma[(best + 7) % 12]
  const confidence = Math.round((profile[0].value / Math.max(1e-9, profile.slice(1).reduce((sum, entry) => sum + entry.value, 0) / 11)) * 100) / 100
  void fifth
  return { tonicPc: best, tonic: PITCH_CLASSES[best], mode, top: profile.slice(0, 4), confidence }
}

/**
 * 完整音频分析。
 * @param {string} path
 * @param {{seconds?:number, sampleRate?:number}} options
 */
export function analyzeAudio(path, options) {
  const input = options || {}
  const decoded = decodePcm(path, { channels: 2, sampleRate: Number(input.sampleRate) || 22050 })
  if (decoded.ok !== true) return decoded
  const { left, right, sampleRate } = decoded
  const mono = new Float32Array(left.length)
  for (let index = 0; index < mono.length; index += 1) mono[index] = (left[index] + right[index]) / 2

  const windowSeconds = Math.min(decoded.seconds, Number(input.seconds) || 45)
  const limit = Math.floor(windowSeconds * sampleRate)
  const slice = mono.subarray(0, limit)

  const envelope = onsetEnvelope(slice, sampleRate)
  const tempo = estimateTempo(envelope.flux, envelope.frameRate, {})
  const onsets = pickOnsets(envelope, { threshold: 1.4 })
  const onsetDensity = Math.round((onsets.length / Math.max(1, windowSeconds)) * 100) / 100

  const fingerprint = fingerprintBuffer({ left: left.subarray(0, limit), right: right.subarray(0, limit), sampleRate }, { sampleRate })
  const bands = bandRatios(slice, sampleRate)
  const floorDb = noiseFloorDb(slice, sampleRate)
  const width = stereoWidth(left.subarray(0, limit), right.subarray(0, limit))
  const peak = Math.max(1e-9, slice.reduce((max, value) => Math.max(max, Math.abs(value)), 0))
  const rmsAll = rms(slice, 0, slice.length)
  const crestDb = Math.round(20 * Math.log10(peak / Math.max(1e-9, rmsAll)) * 10) / 10
  const key = guessKey(slice, sampleRate)

  return {
    ok: true,
    seconds: Math.round(windowSeconds * 100) / 100,
    sampleRate,
    tempo: tempo === null ? null : { bpm: Math.round(tempo.bpm * 10) / 10, confidence: tempo.confidence === undefined ? null : tempo.confidence },
    onsetDensity,
    onsets: onsets.length,
    fingerprint,
    bands,
    noiseFloorDb: floorDb,
    crestDb,
    stereoWidth: width,
    key,
    mono: width < 0.02,
  }
}

export function renderAudioFeatures(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 音频分析\n\n❌ ' + String((report && report.error) || '没有结果')
  const lines = ['# 音频特征', '',
    '- 时长 ' + String(report.seconds) + 's · 速度 ' + (report.tempo === null ? '未识别' : String(report.tempo.bpm) + ' BPM') + ' · onset 密度 ' + String(report.onsetDensity) + '/s',
    '- 质心 ' + String(report.fingerprint.centroidHz) + ' Hz · 带宽 ' + String(report.fingerprint.bandwidthHz) + ' Hz · 高频比 ' + String(report.bands.highRatio) + ' · 低频比 ' + String(report.bands.lowRatio),
    '- 噪声底 ' + String(report.noiseFloorDb) + ' dB · crest ' + String(report.crestDb) + ' dB · 立体声宽度 ' + String(report.stereoWidth) + (report.mono ? '（近似单声道）' : ''),
    '- 调性猜测 ' + (report.key === null ? '未知' : String(report.key.tonic) + ' ' + String(report.key.mode) + '（置信 ' + String(report.key.confidence) + '）'),
    '', '> 这些是可测量的统计量，不是乐器或和弦识别。']
  return lines.join('\n')
}
