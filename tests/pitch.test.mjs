import assert from 'node:assert/strict'
import test from 'node:test'
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decodeMono, notesFromFile, pitchContour, segmentNotes } from '../lib/pitch.js'
import { humming } from '../lib/intake.js'

const RATE = 22050

/** Minimal 16-bit mono WAV writer so the test owns its fixture. */
function writeWav(path, samples, sampleRate) {
  const bytes = samples.length * 2
  const buffer = Buffer.alloc(44 + bytes)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + bytes, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(bytes, 40)
  for (let index = 0; index < samples.length; index += 1) {
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[index] * 32767))), 44 + index * 2)
  }
  writeFileSync(path, buffer)
}

function makeHum(path, melody, noteSec) {
  const total = Math.floor(RATE * (melody.length * noteSec + 0.2))
  const samples = new Float32Array(total)
  melody.forEach((midi, index) => {
    const hz = 440 * Math.pow(2, (midi - 69) / 12)
    const start = Math.floor(index * noteSec * RATE)
    const length = Math.floor(noteSec * 0.92 * RATE)
    for (let offset = 0; offset < length; offset += 1) {
      const t = offset / RATE
      const envelope = Math.min(1, t / 0.02) * Math.min(1, (noteSec * 0.92 - t) / 0.03)
      samples[start + offset] += Math.sin(2 * Math.PI * hz * t) * 0.6 * envelope
    }
  })
  writeWav(path, samples, RATE)
  return path
}

test('YIN traces a hummed melody note for note', () => {
  const path = makeHum(join(tmpdir(), 'hum-test.wav'), [60, 62, 64, 67, 69], 0.3)
  const report = notesFromFile(path)
  assert.equal(report.ok, true, report.error)
  assert.equal(report.noteCount, 5)
  const detected = report.notes.map((note) => note.midi)
  assert.deepEqual(detected, [60, 62, 64, 67, 69], 'detected: ' + detected.join(','))
  assert.ok(report.seconds > 1)
})

test('the traced notes feed the melody quantiser and stay in scale', () => {
  const path = makeHum(join(tmpdir(), 'hum-quantise.wav'), [60, 61, 63, 66], 0.28)
  const traced = notesFromFile(path)
  assert.equal(traced.ok, true, traced.error)
  const melody = humming(traced.notes.map((note) => note.midi), { scale: 'major', tonicPc: 0 })
  assert.equal(melody.ok, true)
  assert.ok(melody.melody.length >= 3)
  const steps = [0, 2, 4, 5, 7, 9, 11]
  for (const note of melody.melody) assert.ok(steps.includes(((note.midi % 12) + 12) % 12), 'out of scale: ' + note.midi)
})

test('silence and missing files fail with readable errors', () => {
  const silent = new Float32Array(RATE)
  const path = join(tmpdir(), 'hum-silent.wav')
  writeWav(path, silent, RATE)
  const report = notesFromFile(path)
  assert.equal(report.ok, false)
  assert.match(report.error, /没有检测到稳定的音高/)
  assert.equal(decodeMono(join(tmpdir(), 'nope-does-not-exist.wav')).ok, false)
})

test('contour and segmentation are separate, checkable steps', () => {
  const path = makeHum(join(tmpdir(), 'hum-steps.wav'), [57, 59, 60], 0.25)
  const decoded = decodeMono(path, RATE)
  assert.equal(decoded.ok, true)
  const contour = pitchContour(decoded.samples, RATE)
  assert.ok(contour.frames.length > 50)
  const voiced = contour.frames.filter((frame) => frame.midi !== null)
  assert.ok(voiced.length > 30, 'voiced frames: ' + voiced.length)
  const notes = segmentNotes(contour.frames, { sampleRate: RATE })
  assert.equal(notes.length, 3)
  assert.ok(notes.every((note) => note.durationSec >= 0.08))
})
