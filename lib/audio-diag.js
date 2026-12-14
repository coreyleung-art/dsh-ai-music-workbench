// 录音诊断：把"听着有电流声"变成可读的数字——削波、工频哼声（50/100/150Hz）、高频嘶声、底噪、直流偏置
import { decodePcm } from './analyze-audio.js'

const HUM_FREQS = [50, 100, 150, 200, 250]

function goertzel(samples, sampleRate, freq) {
  const k = (2 * Math.PI * freq) / sampleRate
  const coeff = 2 * Math.cos(k)
  let s1 = 0
  let s2 = 0
  for (let index = 0; index < samples.length; index += 1) {
    const s0 = samples[index] + coeff * s1 - s2
    s2 = s1
    s1 = s0
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2
  return Math.sqrt(Math.max(0, power)) / samples.length
}

function dbOf(value) {
  if (!(value > 0)) return -120
  return Math.round(20 * Math.log10(value) * 10) / 10
}

function percentileNoiseFloor(samples, sampleRate) {
  const frame = Math.max(64, Math.round(sampleRate * 0.1))
  const levels = []
  for (let start = 0; start + frame <= samples.length; start += frame) {
    let sum = 0
    for (let index = start; index < start + frame; index += 1) sum += samples[index] * samples[index]
    levels.push(Math.sqrt(sum / frame))
  }
  if (levels.length === 0) return 0
  levels.sort((a, b) => a - b)
  // 第 10 百分位当作"安静片段"，用来估底噪，不受个别静音段影响
  return levels[Math.floor(levels.length * 0.1)]
}

/** 对 PCM 做诊断，纯函数，便于单测。 */
export function diagnosePcm(samples, sampleRate) {
  const rate = Number(sampleRate) || 44100
  if (samples === null || samples === undefined || samples.length === 0) return { ok: false, error: '没有采样数据' }
  const count = samples.length
  let peak = 0
  let sumSquares = 0
  let sum = 0
  let clipped = 0
  for (let index = 0; index < count; index += 1) {
    const value = samples[index]
    sum += value
    sumSquares += value * value
    const abs = Math.abs(value)
    if (abs > peak) peak = abs
    if (abs >= 0.999) clipped += 1
  }
  const rms = Math.sqrt(sumSquares / count)
  const hum = HUM_FREQS.map((freq) => ({ freq, amp: goertzel(samples, rate, freq) }))
  const humTotal = Math.sqrt(hum.reduce((total, item) => total + item.amp * item.amp, 0))
  let hiss = 0
  const hissBands = [4000, 5000, 6000, 7000, 8000, 9000, 10000]
  for (const freq of hissBands) hiss += goertzel(samples, rate, freq) ** 2
  hiss = Math.sqrt(hiss / hissBands.length)

  const metrics = {
    sampleRate: rate,
    seconds: Math.round((count / rate) * 10) / 10,
    peakDb: dbOf(peak),
    rmsDb: dbOf(rms),
    dcOffset: Math.round((sum / count) * 100000) / 100000,
    clippedSamples: clipped,
    clippedRatio: count === 0 ? 0 : Math.round((clipped / count) * 100000) / 100000,
    noiseFloorDb: dbOf(percentileNoiseFloor(samples, rate)),
    humDb: dbOf(humTotal),
    humByFreq: hum.map((item) => ({ freq: item.freq, db: dbOf(item.amp) })),
    hissDb: dbOf(hiss),
  }

  // 结论：每条都带"证据数字"，不靠感觉
  const findings = []
  if (metrics.clippedRatio > 0.001) {
    findings.push({ id: 'clip', level: 'error', text: '削波 ' + String(Math.round(metrics.clippedRatio * 1000) / 10) + '%（峰值 ' + String(metrics.peakDb) + ' dBFS）——麦克风输入过载，把系统/麦克风增益往下调' })
  }
  if (metrics.humDb > -55) {
    findings.push({ id: 'hum', level: 'warn', text: '工频哼声 ' + String(metrics.humDb) + ' dB（50Hz 最可能来自电源/充电器/主板，离电源远一点或换接口）' })
  }
  if (metrics.hissDb > -75) {
    findings.push({ id: 'hiss', level: 'warn', text: '高频嘶声 ' + String(metrics.hissDb) + ' dB（典型是麦克风自噪或增益过高）' })
  }
  if (metrics.rmsDb < -40) {
    findings.push({ id: 'quiet', level: 'info', text: '录得太小声（RMS ' + String(metrics.rmsDb) + ' dBFS）——离麦近一点，或把增益抬 6–10 dB' })
  }
  if (Math.abs(metrics.dcOffset) > 0.01) {
    findings.push({ id: 'dc', level: 'warn', text: '直流偏置 ' + String(metrics.dcOffset) + '——会被高通滤波去掉，不影响听感' })
  }
  if (findings.length === 0) {
    findings.push({ id: 'clean', level: 'ok', text: '没有削波、没有明显工频哼声与嘶声（峰值 ' + String(metrics.peakDb) + ' dBFS，底噪 ' + String(metrics.noiseFloorDb) + ' dBFS）' })
  }
  return Object.assign({ ok: true }, metrics, { findings })
}

/** 读文件并诊断。 */
export function diagnoseFile(path, options) {
  const input = options || {}
  const sampleRate = Number(input.sampleRate) || 44100
  const decoded = decodePcm(String(path), { channels: 1, sampleRate })
  if (decoded.ok !== true) return decoded
  return Object.assign({ file: String(path) }, diagnosePcm(decoded.left, sampleRate))
}
