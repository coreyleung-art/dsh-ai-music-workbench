import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildEnvelope, levelAt, parseWav, projectLevels } from '../lib/levels.js'

/** Write a 16-bit mono WAV with a constant-amplitude sine. */
function writeTone(path, amplitude, seconds, rate) {
  const sampleRate = rate || 8000
  const frames = Math.round(sampleRate * seconds)
  const bytes = frames * 2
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
  for (let index = 0; index < frames; index += 1) {
    const value = Math.round(Math.sin((2 * Math.PI * 220 * index) / sampleRate) * amplitude * 32767)
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, value)), 44 + index * 2)
  }
  writeFileSync(path, buffer)
}

test('WAV parsing handles 16-bit PCM', () => {
  const dir = mkdtempSync(join(tmpdir(), 'levels-'))
  try {
    const path = join(dir, 'tone.wav')
    writeTone(path, 0.5, 1, 8000)
    const parsed = parseWav(readFileSync(path))
    assert.equal(parsed.ok, true, parsed.error)
    assert.equal(parsed.sampleRate, 8000)
    assert.equal(parsed.channels, 1)
    assert.equal(parsed.bitsPerSample, 16)
    assert.ok(parsed.frames >= 8000)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('envelope tracks loudness and levelAt maps it to 0..1', () => {
  const dir = mkdtempSync(join(tmpdir(), 'levels2-'))
  try {
    const loud = join(dir, 'loud.wav')
    const quiet = join(dir, 'quiet.wav')
    writeTone(loud, 0.8, 1, 8000)
    writeTone(quiet, 0.02, 1, 8000)
    const loudEnvelope = buildEnvelope(loud)
    const quietEnvelope = buildEnvelope(quiet)
    assert.equal(loudEnvelope.ok, true)
    const loudLevel = levelAt(loudEnvelope.envelope, 0.4)
    const quietLevel = levelAt(quietEnvelope.envelope, 0.4)
    assert.ok(loudLevel.norm > quietLevel.norm, 'loud ' + loudLevel.norm + ' vs quiet ' + quietLevel.norm)
    assert.ok(loudLevel.norm > 0.5, 'a 0.8 amplitude tone should read high: ' + loudLevel.norm)
    assert.ok(quietLevel.rmsDb < -30, 'quiet rms: ' + quietLevel.rmsDb)
    // out-of-range positions clamp instead of throwing
    assert.ok(levelAt(loudEnvelope.envelope, 999).norm >= 0)
    assert.ok(levelAt(loudEnvelope.envelope, -5).norm >= 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the envelope is cached by path and mtime', () => {
  const dir = mkdtempSync(join(tmpdir(), 'levels3-'))
  try {
    const path = join(dir, 'cache.wav')
    writeTone(path, 0.3, 0.5, 8000)
    const first = buildEnvelope(path)
    const second = buildEnvelope(path)
    assert.equal(first.ok, true)
    assert.equal(second.ok, true)
    assert.equal(second.cached, true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('projectLevels reports missing stems instead of inventing data', () => {
  const dir = mkdtempSync(join(tmpdir(), 'levels4-'))
  try {
    const empty = projectLevels(dir, 'no-such-project', 0)
    assert.equal(empty.ok, true)
    assert.equal(empty.available, false)
    assert.deepEqual(empty.stems, [])
    assert.match(empty.note, /还没有分轨/)

    // Provide two stems and make sure they show up with real values.
    const stemsDir = join(dir, '.music-hub', 'proj', 'stems')
    mkdirSync(stemsDir, { recursive: true })
    writeTone(join(stemsDir, 'chords.wav'), 0.6, 0.5, 8000)
    writeTone(join(stemsDir, 'bass.wav'), 0.1, 0.5, 8000)
    const filled = projectLevels(dir, 'proj', 0.2)
    assert.equal(filled.available, true)
    assert.equal(filled.stems.length, 2)
    const chords = filled.stems.find((entry) => entry.id === 'chords')
    const bass = filled.stems.find((entry) => entry.id === 'bass')
    assert.ok(chords.norm > bass.norm, 'chords should be louder than bass')
    assert.ok(typeof chords.rmsDb === 'number')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
