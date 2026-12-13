import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { applyPlan } from '../lib/store.js'
import { clearVisualsCache, projectVisuals } from '../lib/visuals.js'

function writeWav(path, seconds) {
  const rate = 8000
  const frames = Math.round(rate * seconds)
  const bytes = frames * 2
  const buffer = Buffer.alloc(44 + bytes)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + bytes, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(rate, 24)
  buffer.writeUInt32LE(rate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(bytes, 40)
  for (let index = 0; index < frames; index += 1) {
    buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * index) / rate) * 0.4 * 32767), 44 + index * 2)
  }
  writeFileSync(path, buffer)
}

test('visuals expose chords, loudness, spectrum, range and alignment', () => {
  const dir = mkdtempSync(join(tmpdir(), 'visuals-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Visuals', genre: 'pop', structure: [{ kind: 'verse', bars: 4 }, { kind: 'chorus', bars: 4 }] }))
    writeWav(join(dir, '.music-hub', 'visuals', 'mix.wav'), 4)
    clearVisualsCache()
    const visuals = projectVisuals(dir, 'visuals')
    assert.equal(visuals.ok, true, visuals.error)
    assert.ok(visuals.chords.length > 0, 'chords: ' + visuals.chords.length)
    for (const chord of visuals.chords.slice(0, 5)) {
      assert.ok(typeof chord.name === 'string' && chord.name.length > 0)
      assert.ok(typeof chord.startSec === 'number' && chord.endSec > chord.startSec)
    }
    assert.ok(Array.isArray(visuals.loudness) && visuals.loudness.length >= 3, 'loudness points: ' + (visuals.loudness || []).length)
    assert.ok(Array.isArray(visuals.spectrum) && visuals.spectrum.length === 24)
    assert.ok(visuals.range !== null && visuals.range.high >= visuals.range.low)
    assert.ok(Array.isArray(visuals.alignment) && visuals.alignment.length >= 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('visuals are cached and missing projects fail readably', () => {
  const dir = mkdtempSync(join(tmpdir(), 'visuals2-'))
  try {
    const missing = projectVisuals(dir, 'nope')
    assert.equal(missing.ok, false)
    assert.match(missing.error, /找不到工程/)

    applyPlan(dir, buildPlan({ title: 'Cache', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] }))
    clearVisualsCache()
    const first = projectVisuals(dir, 'cache')
    const second = projectVisuals(dir, 'cache')
    assert.equal(first.ok, true)
    assert.equal(second.cached, true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('chords follow the project tempo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'visuals3-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Tempo', genre: 'pop', bpm: 120, structure: [{ kind: 'verse', bars: 4 }] }))
    clearVisualsCache()
    const visuals = projectVisuals(dir, 'tempo')
    assert.equal(visuals.ok, true)
    assert.equal(visuals.bpm, 120)
    const second = visuals.chords[1]
    assert.ok(second.startSec > 0, 'chords should advance in time')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the project file survives a reread (no mutation by visuals)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'visuals4-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Stable', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] }))
    const file = join(dir, '.music-hub', 'stable', 'project.json')
    const before = readFileSync(file, 'utf8')
    clearVisualsCache()
    projectVisuals(dir, 'stable')
    const after = readFileSync(file, 'utf8')
    assert.equal(after, before)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
