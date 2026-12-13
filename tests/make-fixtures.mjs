// 生成可复现的测试素材（无需联网、无版权问题）：和弦进行 + 贝斯 + 鼓 + 一条哼唱。
// 用法：node tests/make-fixtures.mjs
import { mkdirSync, writeFileSync } from 'node:fs'

const OUT = 'F:/dsh/test-audio'
mkdirSync(OUT, { recursive: true })
const RATE = 44100
const BPM = 100
const BEAT = 60 / BPM
const BAR = BEAT * 4

function writeWav(path, left, right) {
  const frames = left.length
  const bytes = frames * 4
  const buffer = Buffer.alloc(44 + bytes)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + bytes, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(2, 22)
  buffer.writeUInt32LE(RATE, 24)
  buffer.writeUInt32LE(RATE * 4, 28)
  buffer.writeUInt16LE(4, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(bytes, 40)
  for (let index = 0; index < frames; index += 1) {
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(left[index] * 32767))), 44 + index * 4)
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(right[index] * 32767))), 44 + index * 4 + 2)
  }
  writeFileSync(path, buffer)
  return { path, bytes: buffer.length, seconds: frames / RATE }
}

const midiToHz = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

/** 8 小节：C – G – Am – F，每和弦 2 小节；带贝斯与鼓。 */
function makeBand() {
  const bars = 8
  const total = Math.round(RATE * bars * BAR) + RATE
  const left = new Float32Array(total)
  const right = new Float32Array(total)
  const chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
  const bassRoots = [36, 31, 33, 29]
  let seed = 12345
  const noise = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed / 0x7fffffff) * 2 - 1 }

  for (let bar = 0; bar < bars; bar += 1) {
    const chord = chords[Math.floor(bar / 2) % chords.length]
    const bass = bassRoots[Math.floor(bar / 2) % bassRoots.length]
    const barStart = Math.round(bar * BAR * RATE)
    // 和弦垫：整小节，带慢起音
    for (let index = 0; index < BAR * RATE; index += 1) {
      const t = index / RATE
      const envelope = Math.min(1, t / 0.08) * Math.min(1, (BAR - t) / 0.15)
      let value = 0
      for (const note of chord) value += Math.sin(2 * Math.PI * midiToHz(note) * t) * 0.12
      const position = barStart + index
      if (position < total) {
        left[position] += value * envelope
        right[position] += value * envelope * 0.95
      }
    }
    // 贝斯：每拍一下
    for (let beat = 0; beat < 4; beat += 1) {
      const start = barStart + Math.round(beat * BEAT * RATE)
      for (let index = 0; index < BEAT * RATE * 0.8; index += 1) {
        const t = index / RATE
        const envelope = Math.exp(-t * 6)
        const value = Math.sin(2 * Math.PI * midiToHz(bass) * t) * 0.34 * envelope
        const position = start + index
        if (position < total) { left[position] += value; right[position] += value }
      }
    }
    // 鼓：底鼓在 1、3 拍，hi-hat 在八分
    for (let eighth = 0; eighth < 8; eighth += 1) {
      const start = barStart + Math.round(eighth * (BEAT / 2) * RATE)
      const isKick = eighth === 0 || eighth === 4
      const length = Math.round((isKick ? 0.12 : 0.04) * RATE)
      for (let index = 0; index < length; index += 1) {
        const t = index / RATE
        const position = start + index
        if (position >= total) continue
        if (isKick) {
          const value = Math.sin(2 * Math.PI * (70 - 30 * Math.min(1, t / 0.1)) * t) * 0.5 * Math.exp(-t * 18)
          left[position] += value
          right[position] += value
        } else {
          const value = noise() * 0.12 * Math.exp(-t * 60)
          left[position] += value * 0.8
          right[position] += value
        }
      }
    }
  }
  return writeWav(OUT + '/band-100bpm.wav', left, right)
}

/** 一条单音哼唱（YIN 测试）：C D E G A，每音 0.32s。 */
function makeHum() {
  const melody = [60, 62, 64, 67, 69]
  const noteSec = 0.32
  const total = Math.round(RATE * (melody.length * noteSec + 0.2))
  const left = new Float32Array(total)
  const right = new Float32Array(total)
  melody.forEach((midi, index) => {
    const hz = midiToHz(midi)
    const start = Math.round(index * noteSec * RATE)
    const length = Math.round(noteSec * 0.9 * RATE)
    for (let offset = 0; offset < length; offset += 1) {
      const t = offset / RATE
      const envelope = Math.min(1, t / 0.02) * Math.min(1, (noteSec * 0.9 - t) / 0.03)
      const value = Math.sin(2 * Math.PI * hz * t) * 0.5 * envelope
      left[start + offset] += value
      right[start + offset] += value
    }
  })
  return writeWav(OUT + '/hum-cdefg.wav', left, right)
}

const band = makeBand()
const hum = makeHum()
console.log('band:', band.path, band.bytes + 'B', Math.round(band.seconds) + 's')
console.log('hum:', hum.path, hum.bytes + 'B', Math.round(hum.seconds) + 's')
console.log('expected tempo:', BPM, 'BPM · bars:', 8, '· chords: C G Am F')
