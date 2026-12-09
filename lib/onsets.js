// Learn a groove from a reference loop: onset detection (spectral flux), tempo estimation,
// grid fitting and swing-ratio measurement. This is an analysis of a rendered file, not a model.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)
const DEFAULT_RATE = 22050

/** Decode a file to mono float PCM with ffmpeg. */
export async function decodeMono(path, options) {
  const input = options || {}
  const seconds = Math.max(2, Math.min(60, Number(input.seconds) || 20))
  const sampleRate = Number(input.sampleRate) || DEFAULT_RATE
  if (!existsSync(String(path || ''))) return { ok: false, error: '文件不存在：' + String(path) }
  try {
    const { stdout } = await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-t', String(seconds), '-i', String(path), '-ac', '1', '-ar', String(sampleRate), '-f', 'f32le', '-'],
      { timeout: 120000, maxBuffer: 128 * 1024 * 1024, windowsHide: true, encoding: 'buffer' })
    const buffer = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout)
    const frames = Math.floor(buffer.length / 4)
    const samples = new Float32Array(frames)
    for (let index = 0; index < frames; index += 1) samples[index] = buffer.readFloatLE(index * 4)
    return { ok: true, samples, sampleRate }
  } catch (error) {
    const message = String(error && error.message ? error.message : error)
    if (/ENOENT|not recognized|找不到/i.test(message)) return { ok: false, error: '找不到 ffmpeg。' }
    return { ok: false, error: '解码失败：' + message }
  }
}

/** In-place radix-2 FFT on separate real/imag arrays. */
export function fft(re, im) {
  const size = re.length
  for (let i = 1, j = 0; i < size; i += 1) {
    let bit = size >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      let temp = re[i]; re[i] = re[j]; re[j] = temp
      temp = im[i]; im[i] = im[j]; im[j] = temp
    }
  }
  for (let length = 2; length <= size; length <<= 1) {
    const angle = (-2 * Math.PI) / length
    const wRe = Math.cos(angle)
    const wIm = Math.sin(angle)
    for (let start = 0; start < size; start += length) {
      let curRe = 1
      let curIm = 0
      for (let offset = 0; offset < length / 2; offset += 1) {
        const evenRe = re[start + offset]
        const evenIm = im[start + offset]
        const oddRe = re[start + offset + length / 2] * curRe - im[start + offset + length / 2] * curIm
        const oddIm = re[start + offset + length / 2] * curIm + im[start + offset + length / 2] * curRe
        re[start + offset] = evenRe + oddRe
        im[start + offset] = evenIm + oddIm
        re[start + offset + length / 2] = evenRe - oddRe
        im[start + offset + length / 2] = evenIm - oddIm
        const nextRe = curRe * wRe - curIm * wIm
        curIm = curRe * wIm + curIm * wRe
        curRe = nextRe
      }
    }
  }
  return { re, im }
}

/** Spectral flux per frame plus band energies, used for onsets and drum classification. */
export function onsetEnvelope(samples, sampleRate, options) {
  const input = options || {}
  const frameSize = 1024
  const hop = Number(input.hop) || 256
  const bins = frameSize / 2
  const frames = Math.max(0, Math.floor((samples.length - frameSize) / hop))
  const flux = new Float32Array(frames)
  const low = new Float32Array(frames)
  const mid = new Float32Array(frames)
  const high = new Float32Array(frames)
  const nyquist = sampleRate / 2
  const binHz = nyquist / bins
  let previous = new Float32Array(bins)
  for (let frame = 0; frame < frames; frame += 1) {
    const re = new Float32Array(frameSize)
    const im = new Float32Array(frameSize)
    for (let index = 0; index < frameSize; index += 1) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (frameSize - 1))
      re[index] = samples[frame * hop + index] * window
    }
    fft(re, im)
    const magnitude = new Float32Array(bins)
    let lowSum = 0
    let midSum = 0
    let highSum = 0
    for (let bin = 1; bin < bins; bin += 1) {
      const value = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin])
      magnitude[bin] = value
      const hz = bin * binHz
      if (hz < 150) lowSum += value
      else if (hz < 2000) midSum += value
      else highSum += value
      const delta = value - previous[bin]
      if (delta > 0) flux[frame] += delta
    }
    low[frame] = lowSum
    mid[frame] = midSum
    high[frame] = highSum
    previous = magnitude
  }
  return { flux, low, mid, high, frames, frameRate: sampleRate / hop }
}

/**
 * Peak-pick onsets with an adaptive threshold.
 * @returns {Array<{time:number, frame:number, strength:number, band:string}>}
 */
export function pickOnsets(envelope, options) {
  const input = options || {}
  const frameRate = Number(envelope.frameRate) || 86
  const minGapFrames = Math.round((Number(input.minGapMs) || 70) * frameRate / 1000)
  const flux = envelope.flux
  const onsets = []
  let lastIndex = -minGapFrames
  for (let frame = 1; frame < flux.length - 1; frame += 1) {
    const windowStart = Math.max(0, frame - 12)
    const windowEnd = Math.min(flux.length, frame + 12)
    let sum = 0
    for (let index = windowStart; index < windowEnd; index += 1) sum += flux[index]
    const mean = sum / Math.max(1, windowEnd - windowStart)
    const threshold = mean * 1.5
    const isPeak = flux[frame] > threshold && flux[frame] >= flux[frame - 1] && flux[frame] >= flux[frame + 1]
    if (!isPeak || frame - lastIndex < minGapFrames) continue
    // Walk back to the attack start: the peak of the flux lags the true onset, and how much
    // it lags depends on which drums hit together. Attack start is more consistent.
    let attack = frame
    for (let back = frame - 1; back >= Math.max(0, frame - 5); back -= 1) {
      if (flux[back] < flux[frame] * 0.3) break
      attack = back
    }
    const low = envelope.low[attack] || 0
    const mid = envelope.mid[attack] || 0
    const high = envelope.high[attack] || 0
    // Loose band split: a kick has most of its energy below 150 Hz, a hat most above 2 kHz.
    const band = low > high && low > mid * 0.8 ? 'kick' : (high > mid * 1.1 ? 'hat' : 'snare')
    onsets.push({ time: attack / frameRate, frame: attack, strength: flux[frame], band })
    lastIndex = frame
  }
  return onsets
}

/** Tempo from the autocorrelation of the onset envelope. */
export function estimateTempo(flux, frameRate, options) {
  const input = options || {}
  const minBpm = Number(input.minBpm) || 60
  const maxBpm = Number(input.maxBpm) || 190
  const minLag = Math.round((60 / maxBpm) * frameRate)
  const maxLag = Math.round((60 / minBpm) * frameRate)
  let bestLag = 0
  let bestScore = -Infinity
  let total = 0
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let score = 0
    for (let frame = 0; frame + lag < flux.length; frame += 1) score += flux[frame] * flux[frame + lag]
    if (score > bestScore) { bestScore = score; bestLag = lag }
    total += score
  }
  if (bestLag === 0) return { ok: false, bpm: null }
  // Prefer a musically plausible octave (fold extremely fast results down).
  let bpm = (60 * frameRate) / bestLag
  while (bpm > 190) bpm /= 2
  while (bpm < 60) bpm *= 2
  const mean = total / Math.max(1, maxLag - minLag + 1)
  const prominence = bestScore / (mean + 1e-9)
  return { ok: true, bpm: Math.round(bpm * 10) / 10, prominence: Math.round(prominence * 10) / 10 }
}

/**
 * Fit onsets to a 16th grid and measure the swing ratio (position of the 2nd 8th within the beat).
 * @returns {{swing8:number, shuffle:number, gridOffsets:number[], confidence:number}}
 */
export function fitToGrid(onsets, bpm) {
  const beatSeconds = 60 / bpm
  const stepSeconds = beatSeconds / 4
  // Phase: the grid must be aligned to the performance, not to t=0. Use the median deviation.
  const deviations = onsets.map((onset) => {
    const step = onset.time / stepSeconds
    return step - Math.round(step)
  })
  const sorted = deviations.slice().sort((left, right) => left - right)
  const phase = sorted.length === 0 ? 0 : sorted[Math.floor(sorted.length / 2)]
  const offsets = new Array(16).fill(0)
  const counts = new Array(16).fill(0)
  let within = 0
  let offSum = 0
  let offCount = 0
  let onSum = 0
  let onCount = 0
  for (const onset of onsets) {
    const beats = onset.time / beatSeconds - phase / 4
    // Snap to the nearest *eighth*: that handles both a 0.48 and a 0.67 off-beat.
    const nearestEighth = Math.round(beats * 2) / 2
    const deviation = beats - nearestEighth
    if (Math.abs(deviation) > 0.18) continue
    within += 1
    // Swing is carried by the hats/cymbals: a kick's attack starts earlier in the frame and biases the mean.
    const carrier = onset.band !== 'kick'
    const isOffBeat = Math.abs(nearestEighth - Math.floor(nearestEighth) - 0.5) < 1e-9
    if (carrier && isOffBeat) { offSum += deviation; offCount += 1 }
    else if (carrier) { onSum += deviation; onCount += 1 }
    const step = onset.time / stepSeconds - phase
    const nearestStep = Math.round(step)
    const slot = ((nearestStep % 16) + 16) % 16
    offsets[slot] += step - nearestStep
    counts[slot] += 1
  }
  const gridOffsets = offsets.map((sum, index) => (counts[index] === 0 ? 0 : Math.round((sum / counts[index]) * 1000) / 1000))
  const confidence = onsets.length === 0 ? 0 : within / onsets.length
  const averageOff = offCount === 0 ? 0 : offSum / offCount
  const averageOn = onCount === 0 ? 0 : onSum / onCount
  // The swing ratio is where the off-beat eighth actually sits inside the beat (in beats).
  const swing8 = Math.max(0.5, Math.min(0.75, 0.5 + averageOff - averageOn))
  const shuffle = Math.max(0, Math.min(1, (swing8 - 0.5) / 0.25))
  return { swing8: Math.round(swing8 * 1000) / 1000, shuffle: Math.round(shuffle * 100) / 100, gridOffsets, confidence: Math.round(confidence * 100) / 100 }
}

/**
 * Full pipeline: decode → onsets → tempo → grid → swing template.
 * Returns a groove the workbench can feed into humanisation, or an explicit rejection.
 */
export async function learnFeel(path, options) {
  const input = options || {}
  const decoded = await decodeMono(path, { seconds: input.seconds, sampleRate: input.sampleRate })
  if (decoded.ok !== true) return decoded
  const envelope = onsetEnvelope(decoded.samples, decoded.sampleRate, { hop: input.hop })
  const onsets = pickOnsets(envelope, { minGapMs: input.minGapMs })
  if (onsets.length < 8) {
    return { ok: false, error: '没有检测到稳定律动：只找到 ' + String(onsets.length) + ' 个起音（至少要 8 个）。', onsets: onsets.length }
  }
  const tempo = estimateTempo(envelope.flux, envelope.frameRate, { minBpm: input.minBpm, maxBpm: input.maxBpm })
  if (tempo.ok !== true) return { ok: false, error: '无法估计速度：起音包络没有周期性。' }
  const grid = fitToGrid(onsets, tempo.bpm)
  if (grid.confidence < 0.35) {
    return { ok: false, error: '律动不够稳：只有 ' + Math.round(grid.confidence * 100) + '% 的起音落在网格附近。', bpm: tempo.bpm, confidence: grid.confidence }
  }
  const byBand = { kick: 0, snare: 0, hat: 0 }
  for (const onset of onsets) byBand[onset.band] = (byBand[onset.band] || 0) + 1
  const dominant = Object.entries(byBand).sort((left, right) => right[1] - left[1])[0][0]
  return {
    ok: true,
    file: String(path),
    seconds: Math.round((decoded.samples.length / decoded.sampleRate) * 10) / 10,
    bpm: tempo.bpm,
    prominence: tempo.prominence,
    confidence: grid.confidence,
    swing8: grid.swing8,
    shuffle: grid.shuffle,
    gridOffsets: grid.gridOffsets,
    onsets: onsets.length,
    bands: byBand,
    dominant,
    template: { id: 'learned', swing8: grid.swing8, shuffle: grid.shuffle, timingScale: 1, feel: 'learned' },
    note: '从音频学到的只是「时值落点」与 swing 比例，不含音色、力度与演奏法；置信度 ' + String(Math.round(grid.confidence * 100)) + '%。',
  }
}

export function renderFeel(report) {
  if (report === null || report === undefined) return '# 学律动\n\n没有结果。'
  if (report.ok !== true) return '# 学律动\n\n❌ ' + String(report.error)
  const lines = ['# 学到的律动', '',
    '- ' + String(report.onsets) + ' 个起音 · ' + String(report.seconds) + 's · 置信度 ' + String(Math.round(report.confidence * 100)) + '%',
    '- 速度 ' + String(report.bpm) + ' BPM（自相关突出度 ' + String(report.prominence) + '）',
    '- swing ' + String(report.swing8) + ' · shuffle ' + String(report.shuffle) + ' · 主要声部 ' + String(report.dominant),
    '- 槽位偏移 ' + report.gridOffsets.map((value, index) => (value === 0 ? null : String(index) + ':' + String(value))).filter(Boolean).join(' '),
    '',
    '> ' + String(report.note || '')]
  return lines.join('\n')
}
