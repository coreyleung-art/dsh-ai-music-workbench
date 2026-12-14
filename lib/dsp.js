// Small DSP toolbox for the built-in renderer: filters, space, glue and safety.
// Everything works on stereo Float32Array buffers in place or as a copy.

const TWO_PI = Math.PI * 2

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function dbToGain(db) {
  return Math.pow(10, Number(db) / 20)
}

/** Multiply a whole buffer by a linear gain. */
export function scale(buffer, gain) {
  for (let frame = 0; frame < buffer.left.length; frame += 1) {
    buffer.left[frame] *= gain
    buffer.right[frame] *= gain
  }
  return buffer
}

/** State-variable filter (Chamberlin), run over a whole buffer. */
export function svf(input, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const cutoff = clamp(Number(spec.cutoff) || 1200, 20, sampleRate / 2 - 100)
  const q = Math.max(0.5, Number(spec.q) || 0.707)
  const type = String(spec.type || 'lowpass')
  // TPT/ZDF 状态变量滤波器：g = tan(π fc/fs)，全频段稳定
  const g = Math.tan((Math.PI * cutoff) / sampleRate)
  const k = 1 / q
  const a1 = 1 / (1 + g * (g + k))
  const a2 = g * a1
  const a3 = g * a2
  let ic1 = 0
  let ic2 = 0
  const out = new Float32Array(input.length)
  for (let index = 0; index < input.length; index += 1) {
    const v3 = input[index] - ic2
    const v1 = a1 * ic1 + a2 * v3
    const v2 = ic2 + a2 * ic1 + a3 * v3
    ic1 = 2 * v1 - ic1
    ic2 = 2 * v2 - ic2
    out[index] = type === 'highpass' ? input[index] - k * v1 - v2 : type === 'bandpass' ? v1 : v2
  }
  return out
}

/** Two-pass filter with a cutoff envelope from `startCutoff` to `cutoff` (per-note brightness). */
export function svfSweep(input, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const type = String(spec.type || 'lowpass')
  const q = Math.max(0.5, Number(spec.q) || 0.707)
  const from = clamp(Number(spec.from) || 400, 20, sampleRate / 2 - 100)
  const to = clamp(Number(spec.to) || 4000, 20, sampleRate / 2 - 100)
  const decay = Number(spec.decay) > 0 ? Number(spec.decay) : 0.2
  const out = new Float32Array(input.length)
  const k = 1 / q
  let ic1 = 0
  let ic2 = 0
  for (let index = 0; index < input.length; index += 1) {
    const t = index / sampleRate
    const cutoff = to + (from - to) * Math.exp(-t / decay)
    const g = Math.tan((Math.PI * clamp(cutoff, 20, sampleRate / 2 - 100)) / sampleRate)
    const a1 = 1 / (1 + g * (g + k))
    const a2 = g * a1
    const a3 = g * a2
    const v3 = input[index] - ic2
    const v1 = a1 * ic1 + a2 * v3
    const v2 = ic2 + a2 * ic1 + a3 * v3
    ic1 = 2 * v1 - ic1
    ic2 = 2 * v2 - ic2
    out[index] = type === 'highpass' ? input[index] - k * v1 - v2 : type === 'bandpass' ? v1 : v2
  }
  return out
}

/** Schroeder reverb: four parallel combs into two allpasses, per channel with slightly different lengths. */
export function reverbStereo(left, right, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const mix = clamp(Number(spec.mix) === 0 || spec.mix === undefined ? 0.22 : Number(spec.mix), 0, 1)
  const room = clamp(Number(spec.roomSize) || 0.72, 0.1, 0.98)
  const damp = clamp(Number(spec.damp) || 0.45, 0, 0.95)
  const combs = [1116, 1188, 1277, 1356]
  const allpasses = [556, 441]
  const process = (input, offset) => {
    const wet = new Float32Array(input.length)
    for (const length of combs) {
      const delay = Math.max(2, Math.round((length * sampleRate) / 44100) + offset)
      const buffer = new Float32Array(delay)
      let index = 0
      let store = 0
      for (let frame = 0; frame < input.length; frame += 1) {
        const delayed = buffer[index]
        store = delayed * (1 - damp) + store * damp
        buffer[index] = input[frame] * 0.25 + store * room
        wet[frame] += delayed
        index = (index + 1) % delay
      }
    }
    for (const length of allpasses) {
      const delay = Math.max(2, Math.round((length * sampleRate) / 44100) + offset)
      const buffer = new Float32Array(delay)
      let index = 0
      for (let frame = 0; frame < input.length; frame += 1) {
        const delayed = buffer[index]
        const value = -wet[frame] + delayed
        buffer[index] = wet[frame] + delayed * 0.5
        wet[frame] = value
        index = (index + 1) % delay
      }
    }
    return wet
  }
  const wetLeft = process(left, 0)
  const wetRight = process(right, 23)
  for (let frame = 0; frame < left.length; frame += 1) {
    left[frame] = left[frame] * (1 - mix) + wetLeft[frame] * mix
    right[frame] = right[frame] * (1 - mix) + wetRight[frame] * mix
  }
  return { left, right, mix }
}

/** Stereo ping-pong delay. */
export function delayStereo(left, right, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const timeMs = clamp(Number(spec.timeMs) || 320, 20, 2000)
  const feedback = clamp(Number(spec.feedback) === undefined ? 0.28 : Number(spec.feedback), 0, 0.9)
  const mix = clamp(Number(spec.mix) === undefined ? 0.18 : Number(spec.mix), 0, 1)
  const delay = Math.max(1, Math.round((timeMs / 1000) * sampleRate))
  const bufferL = new Float32Array(delay)
  const bufferR = new Float32Array(delay)
  let index = 0
  for (let frame = 0; frame < left.length; frame += 1) {
    const delayedL = bufferL[index]
    const delayedR = bufferR[index]
    const inputL = left[frame]
    const inputR = right[frame]
    bufferL[index] = inputL + delayedR * feedback
    bufferR[index] = inputR + delayedL * feedback
    left[frame] = inputL * (1 - mix) + delayedL * mix
    right[frame] = inputR * (1 - mix) + delayedR * mix
    index = (index + 1) % delay
  }
  return { left, right }
}

/** Gentle chorus by modulating a short delay. */
export function chorusStereo(left, right, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const rate = clamp(Number(spec.rate) || 0.6, 0.05, 6)
  const depthMs = clamp(Number(spec.depthMs) || 6, 0.5, 20)
  const mix = clamp(Number(spec.mix) === undefined ? 0.18 : Number(spec.mix), 0, 1)
  const maxDelay = Math.round((20 / 1000) * sampleRate) + 2
  const bufferL = new Float32Array(maxDelay)
  const bufferR = new Float32Array(maxDelay)
  let writeIndex = 0
  for (let frame = 0; frame < left.length; frame += 1) {
    const lfo = Math.sin((TWO_PI * rate * frame) / sampleRate)
    const delaySamples = Math.round(((6 + depthMs * lfo) / 1000) * sampleRate)
    const readL = (writeIndex - delaySamples + maxDelay * 2) % maxDelay
    const readR = (writeIndex - delaySamples - 3 + maxDelay * 2) % maxDelay
    bufferL[writeIndex] = left[frame]
    bufferR[writeIndex] = right[frame]
    left[frame] = left[frame] * (1 - mix) + bufferL[readL] * mix
    right[frame] = right[frame] * (1 - mix) + bufferR[readR] * mix
    writeIndex = (writeIndex + 1) % maxDelay
  }
  return { left, right }
}

/** Stereo-linked bus compressor with an RMS detector and soft knee. */
export function busCompress(left, right, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const thresholdDb = Number(spec.thresholdDb) === undefined ? -18 : Number(spec.thresholdDb)
  const ratio = Math.max(1, Number(spec.ratio) || 2.5)
  const attackMs = Math.max(0.5, Number(spec.attackMs) || 12)
  const releaseMs = Math.max(5, Number(spec.releaseMs) || 180)
  const makeupDb = Number(spec.makeupDb) || 0
  const attack = Math.exp(-1 / ((attackMs / 1000) * sampleRate))
  const release = Math.exp(-1 / ((releaseMs / 1000) * sampleRate))
  const makeup = dbToGain(makeupDb)
  let envelope = 0
  let reduction = 0
  for (let frame = 0; frame < left.length; frame += 1) {
    const mono = (left[frame] + right[frame]) / 2
    const level = mono * mono
    envelope = level > envelope ? attack * envelope + (1 - attack) * level : release * envelope + (1 - release) * level
    const db = 10 * Math.log10(envelope + 1e-12)
    const over = db - thresholdDb
    const target = over > 0 ? over * (1 - 1 / ratio) : 0
    reduction += (target - reduction) * 0.05
    const gain = dbToGain(-reduction) * makeup
    left[frame] *= gain
    right[frame] *= gain
  }
  return { left, right, thresholdDb, ratio }
}

/** Peak limiter with lookahead so transients never clip. */
export function limit(left, right, options) {
  const spec = options || {}
  const sampleRate = Number(spec.sampleRate) || 44100
  const ceiling = dbToGain(Number(spec.ceilingDb) === undefined ? -1 : Number(spec.ceilingDb))
  const lookahead = Math.max(1, Math.round(((Number(spec.lookaheadMs) || 4) / 1000) * sampleRate))
  const frames = left.length
  const peaks = new Float32Array(frames)
  for (let frame = 0; frame < frames; frame += 1) peaks[frame] = Math.max(Math.abs(left[frame]), Math.abs(right[frame]))
  // Sliding-window minimum of the required gain over the lookahead window (monotonic deque of values).
  const required = new Float32Array(frames)
  const deque = []
  for (let frame = frames - 1; frame >= 0; frame -= 1) {
    const value = peaks[frame] > ceiling ? ceiling / peaks[frame] : 1
    while (deque.length > 0 && deque[deque.length - 1].value >= value) deque.pop()
    deque.push({ frame, value })
    while (deque.length > 0 && deque[0].frame > frame + lookahead) deque.shift()
    required[frame] = deque[0].value
  }
  // Release smoothing: gain may fall instantly but rises slowly.
  const release = Math.exp(-1 / (0.08 * sampleRate))
  let gain = 1
  let maxReduction = 1
  for (let frame = 0; frame < frames; frame += 1) {
    const target = required[frame]
    gain = target < gain ? target : release * gain + (1 - release) * target
    required[frame] = gain
    if (gain < maxReduction) maxReduction = gain
  }
  // Apply with a lookahead delay so the reduction is already in place when the peak arrives.
  for (let frame = frames - 1; frame >= lookahead; frame -= 1) {
    left[frame] = left[frame - lookahead] * required[frame]
    right[frame] = right[frame - lookahead] * required[frame]
  }
  for (let frame = 0; frame < Math.min(lookahead, frames); frame += 1) {
    left[frame] = 0
    right[frame] = 0
  }
  return { left, right, ceiling, maxReduction }
}

export function peakOf(buffer) {
  let peak = 0
  for (let frame = 0; frame < buffer.left.length; frame += 1) {
    const magnitude = Math.max(Math.abs(buffer.left[frame]), Math.abs(buffer.right[frame]))
    if (magnitude > peak) peak = magnitude
  }
  return peak
}

export function rmsDb(buffer) {
  let sum = 0
  const frames = buffer.left.length || 1
  for (let frame = 0; frame < buffer.left.length; frame += 1) {
    sum += (buffer.left[frame] * buffer.left[frame] + buffer.right[frame] * buffer.right[frame]) / 2
  }
  const rms = Math.sqrt(sum / frames)
  return rms > 0 ? 20 * Math.log10(rms) : -120
}

export function crestFactorDb(buffer) {
  const peak = peakOf(buffer)
  const rms = rmsDb(buffer)
  if (peak <= 0 || rms <= -120) return 0
  return Math.round((20 * Math.log10(peak) - rms) * 10) / 10
}

/** Tape-style saturation: tanh on a driven signal. Lowers crest factor and glues the mix. */
export function saturate(buffer, drive) {
  const amount = Number(drive) > 0 ? Number(drive) : 1.8
  for (let frame = 0; frame < buffer.left.length; frame += 1) {
    buffer.left[frame] = Math.tanh(buffer.left[frame] * amount)
    buffer.right[frame] = Math.tanh(buffer.right[frame] * amount)
  }
  return buffer
}

/** Normalise to a target peak, softly clipping anything that would exceed full scale. */
export function normalize(buffer, targetPeakDb) {
  const target = dbToGain(Number(targetPeakDb) === undefined ? -1 : Number(targetPeakDb))
  const peak = peakOf(buffer)
  if (peak <= 0) return { gainApplied: 1 }
  const scale = target / peak
  for (let frame = 0; frame < buffer.left.length; frame += 1) {
    buffer.left[frame] = Math.tanh(buffer.left[frame] * scale * 1.02)
    buffer.right[frame] = Math.tanh(buffer.right[frame] * scale * 1.02)
  }
  return { gainApplied: scale }
}
