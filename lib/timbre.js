// Timbre fingerprints: turn a rendered buffer into a few numbers that describe its sound,
// so "换了音色" can be a measurement instead of an opinion.
import { fft } from './onsets.js'

const FRAME = 2048

function analyseFrames(buffer, sampleRate) {
  const mono = new Float32Array(buffer.left.length)
  for (let index = 0; index < mono.length; index += 1) mono[index] = (buffer.left[index] + buffer.right[index]) / 2
  const hop = FRAME / 2
  const frames = Math.max(0, Math.floor((mono.length - FRAME) / hop))
  const centroid = []
  const bandwidth = []
  const slope = []
  const energy = []
  for (let frame = 0; frame < frames; frame += 1) {
    const re = new Float32Array(FRAME)
    const im = new Float32Array(FRAME)
    for (let index = 0; index < FRAME; index += 1) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (FRAME - 1))
      re[index] = mono[frame * hop + index] * window
    }
    fft(re, im)
    let sum = 0
    let weighted = 0
    let total = 0
    let low = 0
    let high = 0
    for (let bin = 1; bin < FRAME / 2; bin += 1) {
      const magnitude = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin])
      const hz = (bin * sampleRate) / FRAME
      sum += magnitude
      weighted += hz * magnitude
      total += magnitude * magnitude
      if (hz < 500) low += magnitude
      if (hz > 4000) high += magnitude
    }
    if (sum <= 1e-9) continue
    centroid.push(weighted / sum)
    const mean = weighted / sum
    let variance = 0
    for (let bin = 1; bin < FRAME / 2; bin += 1) {
      const magnitude = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin])
      const hz = (bin * sampleRate) / FRAME
      variance += magnitude * (hz - mean) * (hz - mean)
    }
    bandwidth.push(Math.sqrt(variance / sum))
    slope.push(high / Math.max(1e-9, low + high))
    energy.push(total)
  }
  return { centroid, bandwidth, slope, energy, mono, sampleRate }
}

function median(values) {
  if (values.length === 0) return 0
  const sorted = values.slice().sort((left, right) => left - right)
  return sorted[Math.floor(sorted.length / 2)]
}

function mean(values) {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

/** Attack time: how long the envelope takes to reach 90% of its max, in ms. */
function attackTimeMs(energy, sampleRate) {
  if (energy.length === 0) return 0
  const peak = Math.max.apply(null, energy)
  if (peak <= 0) return 0
  for (let index = 0; index < energy.length; index += 1) {
    if (energy[index] >= peak * 0.9) return Math.round(((index * FRAME) / 2 / sampleRate) * 1000)
  }
  return Math.round(((energy.length * FRAME) / 2 / sampleRate) * 1000)
}

/** Harmonic-to-noise ratio in dB, from the frame-level periodicity of the spectrum. */
function harmonicToNoise(energy) {
  if (energy.length < 2) return 0
  const meanEnergy = mean(energy)
  if (meanEnergy <= 0) return 0
  let variance = 0
  for (const value of energy) variance += (value - meanEnergy) * (value - meanEnergy)
  variance /= energy.length
  const ratio = meanEnergy / Math.max(1e-9, Math.sqrt(variance))
  return Math.round((20 * Math.log10(ratio + 1e-9)) * 10) / 10
}

/**
 * Fingerprint a rendered stem.
 * @returns {{centroidHz:number, bandwidthHz:number, attackMs:number, hnrDb:number, highRatio:number, frames:number}}
 */
export function fingerprintBuffer(buffer, options) {
  const input = options || {}
  const sampleRate = Number(input.sampleRate) || buffer.sampleRate || 44100
  const frames = analyseFrames(buffer, sampleRate)
  const safe = (value) => (Number.isFinite(value) ? value : 0)
  return {
    centroidHz: safe(Math.round(median(frames.centroid))),
    bandwidthHz: safe(Math.round(median(frames.bandwidth))),
    attackMs: safe(attackTimeMs(frames.energy, sampleRate)),
    hnrDb: safe(harmonicToNoise(frames.energy)),
    highRatio: safe(Math.round(mean(frames.slope) * 1000) / 1000),
    frames: frames.centroid.length,
  }
}

const WEIGHTS = { centroidHz: 1 / 4000, bandwidthHz: 1 / 4000, attackMs: 1 / 200, hnrDb: 1 / 20, highRatio: 1 }

/**
 * Difference between two fingerprints, 0..1.
 * 0 = same sound; the score is a weighted sum of normalised per-axis differences.
 */
export function compareFingerprints(a, b) {
  if (a === null || b === null || a === undefined || b === undefined) return null
  let total = 0
  let weightSum = 0
  const byAxis = {}
  for (const [axis, weight] of Object.entries(WEIGHTS)) {
    const left = Number(a[axis])
    const right = Number(b[axis])
    if (!Number.isFinite(left) || !Number.isFinite(right)) continue
    const diff = Math.min(1, Math.abs(left - right) * weight)
    byAxis[axis] = Math.round(diff * 1000) / 1000
    total += diff * 10
    weightSum += 10
  }
  return { distance: weightSum === 0 ? 0 : Math.round((total / weightSum) * 1000) / 1000, byAxis }
}

export function renderFingerprint(fingerprint) {
  if (fingerprint === null || fingerprint === undefined) return '—'
  return '质心 ' + String(fingerprint.centroidHz) + ' Hz · 带宽 ' + String(fingerprint.bandwidthHz) + ' Hz · attack ' + String(fingerprint.attackMs) + ' ms · HNR ' + String(fingerprint.hnrDb) + ' dB · 高频比 ' + String(fingerprint.highRatio)
}
