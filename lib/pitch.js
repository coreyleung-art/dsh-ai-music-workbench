// 音高追踪：单音哼唱 → 音高轮廓 → 音符切分。
// 用 YIN（累积均值归一化差分）而不是神经网络：哼唱是单音、干净、时长短，
// YIN 在这个场景比多音转录模型更准、更快、零依赖。多音乐器转录才需要 Basic Pitch。
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const SAMPLE_RATE = 22050
const FRAME = 2048
const HOP = 256
const MIN_HZ = 65
const MAX_HZ = 1200

/** ffmpeg 解码为 mono float32（与 analyze-audio 同一套路，避免循环依赖）。 */
export function decodeMono(path, sampleRate) {
  const rate = Number(sampleRate) || SAMPLE_RATE
  if (existsSync(String(path)) === false) return { ok: false, error: '找不到音频文件：' + String(path) }
  try {
    const buffer = execFileSync('ffmpeg', ['-v', 'error', '-i', String(path), '-f', 'f32le', '-acodec', 'pcm_f32le', '-ac', '1', '-ar', String(rate), '-'], { maxBuffer: 1024 * 1024 * 128 })
    const samples = new Float32Array(buffer.buffer, buffer.byteOffset, Math.floor(buffer.byteLength / 4))
    return { ok: true, samples, sampleRate: rate, seconds: samples.length / rate }
  } catch (error) {
    return { ok: false, error: 'ffmpeg 解码失败：' + String(error && error.message ? error.message : error) }
  }
}

/** 一帧的 YIN 基频估计。返回 {hz, confidence}，静音返回 hz=0。 */
function yinFrame(frame, sampleRate) {
  const minTau = Math.max(2, Math.floor(sampleRate / MAX_HZ))
  const maxTau = Math.min(frame.length - 1, Math.floor(sampleRate / MIN_HZ))
  const size = frame.length - maxTau

  // 能量门限：几乎无声的帧直接判为静音
  let energy = 0
  for (let index = 0; index < frame.length; index += 1) energy += frame[index] * frame[index]
  if (energy / frame.length < 1e-6) return { hz: 0, confidence: 0 }

  const difference = new Float32Array(maxTau + 1)
  for (let tau = minTau; tau <= maxTau; tau += 1) {
    let sum = 0
    for (let index = 0; index < size; index += 1) {
      const delta = frame[index] - frame[index + tau]
      sum += delta * delta
    }
    difference[tau] = sum
  }

  // 累积均值归一化
  const normalized = new Float32Array(maxTau + 1)
  normalized[0] = 1
  let running = 0
  for (let tau = 1; tau <= maxTau; tau += 1) {
    running += difference[tau]
    normalized[tau] = running === 0 ? 1 : (difference[tau] * tau) / running
  }

  // 绝对阈值 + 取第一个局部极小
  const threshold = 0.15
  let tau = minTau
  let found = -1
  while (tau <= maxTau) {
    if (normalized[tau] < threshold) {
      while (tau + 1 <= maxTau && normalized[tau + 1] < normalized[tau]) tau += 1
      found = tau
      break
    }
    tau += 1
  }
  if (found < 0) {
    // 没有低于阈值：取全局最小，但置信度低
    let best = minTau
    for (let index = minTau; index <= maxTau; index += 1) if (normalized[index] < normalized[best]) best = index
    found = best
  }

  // 抛物线插值
  let refined = found
  if (found > minTau && found < maxTau) {
    const left = normalized[found - 1]
    const center = normalized[found]
    const right = normalized[found + 1]
    const denominator = 2 * (2 * center - left - right)
    if (denominator !== 0) refined = found + (right - left) / denominator
  }

  const hz = sampleRate / refined
  const confidence = Math.max(0, Math.min(1, 1 - normalized[found]))
  if (!Number.isFinite(hz) || hz < MIN_HZ || hz > MAX_HZ) return { hz: 0, confidence: 0 }
  return { hz, confidence }
}

function hzToMidi(hz) {
  return Math.round(69 + 12 * Math.log2(hz / 440))
}

/**
 * 追踪整段音频的音高轮廓。
 * @returns {{ok:boolean, frames:Array<{time:number,hz:number,midi:number|null,confidence:number}>, seconds:number}}
 */
export function pitchContour(samples, sampleRate, options) {
  const input = options || {}
  const rate = Number(sampleRate) || SAMPLE_RATE
  const minConfidence = Number(input.minConfidence) || 0.6
  const frames = []
  for (let start = 0; start + FRAME <= samples.length; start += HOP) {
    const frame = samples.subarray(start, start + FRAME)
    const result = yinFrame(frame, rate)
    const voiced = result.hz > 0 && result.confidence >= minConfidence
    frames.push({
      time: Math.round((start / rate) * 1000) / 1000,
      hz: voiced ? Math.round(result.hz * 10) / 10 : 0,
      midi: voiced ? hzToMidi(result.hz) : null,
      confidence: Math.round(result.confidence * 100) / 100,
    })
  }
  return { ok: true, frames, seconds: Math.round((samples.length / rate) * 100) / 100 }
}

/**
 * 把音高轮廓切成音符：同音高连续帧合并，静音或跳音就断开。
 * @returns {Array<{startSec:number, durationSec:number, midi:number, hz:number}>}
 */
export function segmentNotes(frames, options) {
  const input = options || {}
  const minDuration = Number(input.minDurationSec) || 0.08
  const hopSec = HOP / (Number(input.sampleRate) || SAMPLE_RATE)
  const notes = []
  let current = null
  for (const frame of frames) {
    if (frame.midi === null) {
      if (current !== null) { notes.push(current); current = null }
      continue
    }
    if (current === null) {
      current = { startSec: frame.time, endSec: frame.time + hopSec, midi: frame.midi, hzSum: frame.hz, frames: 1 }
      continue
    }
    const jumped = Math.abs(frame.midi - current.midi) >= 1
    if (jumped) {
      notes.push(current)
      current = { startSec: frame.time, endSec: frame.time + hopSec, midi: frame.midi, hzSum: frame.hz, frames: 1 }
      continue
    }
    current.endSec = frame.time + hopSec
    current.hzSum += frame.hz
    current.frames += 1
  }
  if (current !== null) notes.push(current)
  return notes
    .map((note) => ({
      startSec: Math.round(note.startSec * 1000) / 1000,
      durationSec: Math.round((note.endSec - note.startSec) * 1000) / 1000,
      midi: note.midi,
      hz: Math.round((note.hzSum / note.frames) * 10) / 10,
    }))
    .filter((note) => note.durationSec >= minDuration)
}

/** 从一个音频文件得到音符序列（这是 humming 真正需要的输入）。 */
export function notesFromFile(path, options) {
  const decoded = decodeMono(path, (options && options.sampleRate) || SAMPLE_RATE)
  if (decoded.ok !== true) return decoded
  const contour = pitchContour(decoded.samples, decoded.sampleRate, options)
  const notes = segmentNotes(contour.frames, { sampleRate: decoded.sampleRate, minDurationSec: (options && options.minDurationSec) || 0.08 })
  if (notes.length === 0) return { ok: false, error: '没有检测到稳定的音高：可能是静音、噪声，或不是单音哼唱。', seconds: decoded.seconds }
  return {
    ok: true,
    notes,
    contour: contour.frames.filter((frame) => frame.midi !== null).map((frame) => frame.midi),
    seconds: decoded.seconds,
    noteCount: notes.length,
  }
}

export function renderPitch(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 音高追踪\n\n❌ ' + String((report && report.error) || '没有结果')
  const lines = ['# 哼唱 → 音符', '', '- 时长 ' + String(report.seconds) + 's · 检测到 ' + String(report.noteCount) + ' 个音']
  for (const note of report.notes) {
    lines.push('- ' + note.startSec.toFixed(2) + 's · ' + String(note.midi) + '（' + String(note.hz) + ' Hz）· 持续 ' + note.durationSec.toFixed(2) + 's')
  }
  lines.push('', '> 单音哼唱用 YIN（自相关），不是神经网络转录；多音乐器转录才需要 Basic Pitch。')
  return lines.join('\n')
}
