// A small built-in synthesiser: enough to hear the arrangement and the melody without a DAW.
// It is intentionally a sketch instrument — a GM soundfont via FluidSynth sounds far better.
import { writeFileSync } from 'node:fs'
import { delayStereo, reverbStereo, svf } from './dsp.js'

export const SAMPLE_RATE = 44100
const TWO_PI = Math.PI * 2

export const VOICES = {
  chords: { wave: 'saw', attack: 0.06, decay: 0.22, sustain: 0.55, release: 0.35, gain: 0.16, cutoff: 2400, detune: 4, pan: 0.18 },
  bass: { wave: 'triangle', attack: 0.012, decay: 0.12, sustain: 0.7, release: 0.12, gain: 0.34, cutoff: 420, detune: 0, pan: 0 },
  melody: { wave: 'saw', attack: 0.012, decay: 0.14, sustain: 0.62, release: 0.22, gain: 0.22, cutoff: 2600, q: 1.2, detune: 5, pan: 0, sends: { reverb: 0.14, delay: 0.12 } },
  drums: { gain: 0.5, pan: 0 },
}

function freqOf(midi) {
  return 440 * Math.pow(2, (Number(midi) - 69) / 12)
}

// polyBLEP：在跳变处补一段多项式，压掉锯齿/方波的混叠（否则高音会像 8-bit 机声）
function polyBlep(t, dt) {
  if (dt <= 0) return 0
  if (t < dt) { const x = t / dt; return 2 * x - x * x - 1 }
  if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + 2 * x + 1 }
  return 0
}

function waveAt(shape, phase, dt) {
  const p = phase - Math.floor(phase)
  const step = dt > 0 ? dt : 0
  if (shape === 'sine') return Math.sin(TWO_PI * p)
  if (shape === 'square') {
    const v = p < 0.5 ? 1 : -1
    return v + 2 * polyBlep(p, step) - 2 * polyBlep((p + 0.5) % 1, step)
  }
  if (shape === 'saw') return 2 * p - 1 - polyBlep(p, step)
  // triangle
  return 4 * Math.abs(p - 0.5) - 1
}

function envelope(index, total, sampleRate, spec) {
  const t = index / sampleRate
  const attack = spec.attack
  const decay = spec.decay
  const held = Math.max(0, total / sampleRate)
  const release = spec.release
  if (t < attack) return t / Math.max(0.0001, attack)
  if (t < attack + decay) return 1 - (1 - spec.sustain) * ((t - attack) / Math.max(0.0001, decay))
  if (t < held) return spec.sustain
  const releaseT = t - held
  if (releaseT > release) return 0
  return spec.sustain * (1 - releaseT / Math.max(0.0001, release))
}

function onePole(samples, cutoff, sampleRate) {
  if (!(cutoff > 0) || cutoff >= sampleRate / 2) return samples
  const rc = 1 / (TWO_PI * cutoff)
  const dt = 1 / sampleRate
  const alpha = dt / (rc + dt)
  let previous = 0
  for (let index = 0; index < samples.length; index += 1) {
    previous += alpha * (samples[index] - previous)
    samples[index] = previous
  }
  return samples
}

function addSample(left, right, index, value, pan) {
  if (index < 0 || index >= left.length) return
  const l = Math.cos(((pan + 1) * Math.PI) / 4)
  const r = Math.sin(((pan + 1) * Math.PI) / 4)
  left[index] += value * l
  right[index] += value * r
}

/** Kick, snare, clap and hats, synthesised by pitch: 36/38/39/42/46. */
function renderDrum(left, right, note, index, sampleRate, random) {
  const midi = Number(note.midi)
  const gain = (Number(note.velocity) || 90) / 127
  if (midi === 36) {
    const length = Math.round(sampleRate * 0.32)
    let phase = 0
    for (let i = 0; i < length; i += 1) {
      const t = i / sampleRate
      const freq = 130 * Math.exp(-t * 24) + 42
      phase += freq / sampleRate
      const env = Math.exp(-t * 9)
      addSample(left, right, index + i, Math.sin(TWO_PI * phase) * env * gain * 0.9, 0)
    }
    return
  }
  if (midi === 38) {
    const length = Math.round(sampleRate * 0.22)
    let tone = 0
    for (let i = 0; i < length; i += 1) {
      const t = i / sampleRate
      tone += (TWO_PI * 186) / sampleRate
      const env = Math.exp(-t * 22)
      const noise = (random() * 2 - 1) * Math.exp(-t * 26) * 0.7
      addSample(left, right, index + i, (Math.sin(tone) * 0.3 + noise) * env * gain * 0.8, 0.02)
    }
    return
  }
  if (midi === 39) {
    // Clap: three short noise bursts.
    for (let burst = 0; burst < 3; burst += 1) {
      const offset = index + Math.round(sampleRate * 0.012 * burst)
      const length = Math.round(sampleRate * 0.09)
      for (let i = 0; i < length; i += 1) {
        const t = i / sampleRate
        const env = Math.exp(-t * 30)
        addSample(left, right, offset + i, (random() * 2 - 1) * env * gain * 0.42, -0.15)
      }
    }
    return
  }
  // Toms (41/43/45/47/48/50) and the crash (49): a pitched thump, not a hat.
  if (midi >= 41 && midi <= 50 && midi !== 42 && midi !== 46) {
    const crash = midi === 49
    const baseFreq = crash ? 420 : freqOf(midi) * 1.6
    const length = Math.round(sampleRate * (crash ? 0.9 : 0.28))
    let phase = 0
    for (let i = 0; i < length; i += 1) {
      const t = i / sampleRate
      const freq = crash ? baseFreq : baseFreq * Math.exp(-t * 14) + 70
      phase += freq / sampleRate
      const env = Math.exp(-t * (crash ? 3.2 : 12))
      const noise = crash ? (random() * 2 - 1) * 0.25 : 0
      addSample(left, right, index + i, (Math.sin(TWO_PI * phase) * 0.7 + noise) * env * gain * 0.55, crash ? -0.1 : -0.05)
    }
    return
  }
  // Hats (42 closed, 46 open)
  const closed = midi !== 46
  const length = Math.round(sampleRate * (closed ? 0.06 : 0.22))
  let previous = 0
  for (let i = 0; i < length; i += 1) {
    const t = i / sampleRate
    const env = Math.exp(-t * (closed ? 90 : 26))
    const noise = random() * 2 - 1
    const high = noise - previous
    previous = noise
    addSample(left, right, index + i, high * env * gain * 0.36, 0.22)
  }
}

/**
 * Render one stem to stereo float buffers.
 * @returns {{left:Float32Array, right:Float32Array, peak:number}}
 */
export function renderStem(notes, options) {
  const input = options || {}
  const sampleRate = Number(input.sampleRate) || SAMPLE_RATE
  const ppq = Number(input.ppq) || 480
  const bpm = Number(input.bpm) || 120
  const kind = String(input.kind || 'melody')
  const totalTicks = Number(input.totalTicks) > 0 ? Number(input.totalTicks) : 8 * ppq
  const seconds = (totalTicks / ppq) * (60 / bpm) + 2
  const length = Math.max(1, Math.ceil(seconds * sampleRate))
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  const ticksToSamples = (ticks) => (Number(ticks) / ppq) * (60 / bpm) * sampleRate
  // A patch (lib/patches.js) may override the built-in voice for this stem.
  const spec = input.patch !== null && input.patch !== undefined ? input.patch : (VOICES[kind] || VOICES.melody)
  let seed = 1234567
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }

  for (const note of Array.isArray(notes) ? notes : []) {
    const start = Math.round(ticksToSamples(note.tick))
    if (!Number.isFinite(start) || start < 0 || start >= left.length) continue
    if (kind === 'drums') {
      renderDrum(left, right, note, start, sampleRate, random)
      continue
    }
    const durationSamples = Math.max(1, Math.round(ticksToSamples(note.dur)))
    const releaseSamples = Math.round(spec.release * sampleRate)
    const total = durationSamples + releaseSamples
    const freq = freqOf(note.midi)
    const gain = ((Number(note.velocity) || 84) / 127) * spec.gain
    const detune = spec.detune || 0
    const detuneRatio = Math.pow(2, detune / 1200)
    let phase = 0
    for (let i = 0; i < total; i += 1) {
      // The attack starts at 0, so never break on the first zero-envelope sample.
      const env = envelope(i, durationSamples, sampleRate, spec)
      const vibrato = kind === 'melody' ? 1 + 0.004 * Math.sin((TWO_PI * 5.2 * i) / sampleRate) : 1
      phase += (freq * vibrato) / sampleRate
      const inc = (freq * vibrato) / sampleRate
      const value = detune === 0
        ? waveAt(spec.wave, phase, inc)
        : (waveAt(spec.wave, phase, inc) + waveAt(spec.wave, phase * detuneRatio, inc / detuneRatio)) * 0.5
      addSample(left, right, start + i, value * env * gain, spec.pan || 0)
    }
  }

  // Timbre shaping: the patch decides the filter and the sends.
  const cutoff = Number(spec.cutoff) > 0 ? Number(spec.cutoff) : 4000
  const q = Number(spec.q) > 0 ? Number(spec.q) : 0.9
  const sends = spec.sends !== null && typeof spec.sends === "object" ? spec.sends : {}
  if (kind === "drums") {
    // a kit is left raw: the drum synthesis already has its own spectral shape
  } else {
    const filteredL = svf(left, { cutoff, q, sampleRate })
    const filteredR = svf(right, { cutoff, q, sampleRate })
    left.set(filteredL)
    right.set(filteredR)
  }
  if (Number(sends.reverb) > 0) reverbStereo(left, right, { mix: Math.min(0.5, Number(sends.reverb)), roomSize: 0.76, damp: 0.42, sampleRate })
  if (Number(sends.delay) > 0) delayStereo(left, right, { timeMs: 300, feedback: 0.2, mix: Math.min(0.4, Number(sends.delay)), sampleRate })
  if (Number(spec.noise) > 0) {
    // Breath layer: noise gated by the signal envelope so it does not hiss through silence.
    let seed = 987654321
    const random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
    const ratio = Math.min(0.6, Number(spec.noise))
    let envelope = 0
    for (let frame = 0; frame < left.length; frame += 1) {
      const level = Math.abs(left[frame]) + Math.abs(right[frame])
      envelope += (level - envelope) * 0.002
      const n = (random() * 2 - 1) * ratio * envelope
      left[frame] += n
      right[frame] += n * 0.9
    }
  }
  let peak = 0
  for (let index = 0; index < left.length; index += 1) {
    const magnitude = Math.max(Math.abs(left[index]), Math.abs(right[index]))
    if (magnitude > peak) peak = magnitude
  }
  return { left, right, peak, seconds: left.length / sampleRate }
}

export function mixBuffers(buffers, sampleRate) {
  const rate = Number(sampleRate) || SAMPLE_RATE
  const length = buffers.reduce((max, buffer) => Math.max(max, buffer.left.length), 1)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  for (const buffer of buffers) {
    for (let index = 0; index < buffer.left.length; index += 1) {
      left[index] += buffer.left[index]
      right[index] += buffer.right[index]
    }
  }
  return { left, right, sampleRate: rate, seconds: length / rate }
}

/** Soft clip with tanh, then normalise to the requested peak. */
export function master(buffer, options) {
  const input = options || {}
  const targetPeak = input.targetPeakDb === undefined ? -1 : Number(input.targetPeakDb)
  const drive = Number(input.drive) > 0 ? Number(input.drive) : 1.8
  const target = Math.pow(10, targetPeak / 20)
  let peak = 0
  for (let index = 0; index < buffer.left.length; index += 1) {
    buffer.left[index] = Math.tanh(buffer.left[index] * drive)
    buffer.right[index] = Math.tanh(buffer.right[index] * drive)
    const magnitude = Math.max(Math.abs(buffer.left[index]), Math.abs(buffer.right[index]))
    if (magnitude > peak) peak = magnitude
  }
  if (peak > 0) {
    const scale = target / peak
    for (let index = 0; index < buffer.left.length; index += 1) {
      buffer.left[index] *= scale
      buffer.right[index] *= scale
    }
  }
  return { peak: target, gainApplied: peak > 0 ? target / peak : 1 }
}

/** Write 16-bit PCM WAV. */
export function writeWav(file, buffer, options) {
  const input = options || {}
  const sampleRate = Number(buffer.sampleRate) || Number(input.sampleRate) || SAMPLE_RATE
  const channels = 2
  const frames = buffer.left.length
  const dataBytes = frames * channels * 2
  const header = Buffer.alloc(44)
  header.write('RIFF', 0, 'latin1')
  header.writeUInt32LE(36 + dataBytes, 4)
  header.write('WAVE', 8, 'latin1')
  header.write('fmt ', 12, 'latin1')
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * channels * 2, 28)
  header.writeUInt16LE(channels * 2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36, 'latin1')
  header.writeUInt32LE(dataBytes, 40)
  const pcm = Buffer.alloc(dataBytes)
  for (let frame = 0; frame < frames; frame += 1) {
    const l = Math.max(-1, Math.min(1, buffer.left[frame]))
    const r = Math.max(-1, Math.min(1, buffer.right[frame]))
    pcm.writeInt16LE(Math.round(l * 32767), frame * 4)
    pcm.writeInt16LE(Math.round(r * 32767), frame * 4 + 2)
  }
  writeFileSync(file, Buffer.concat([header, pcm]))
  return { bytes: 44 + dataBytes, frames, sampleRate, seconds: frames / sampleRate }
}

export function renderSummary(buffer) {
  return {
    sampleRate: buffer.sampleRate || SAMPLE_RATE,
    seconds: Math.round(((buffer.left.length || 0) / (buffer.sampleRate || SAMPLE_RATE)) * 100) / 100,
    frames: buffer.left.length,
    channels: 2,
  }
}
