import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import {
  DEFAULT_PROFILES, humanizeComposition, humanizeNotes, listTemplates, swingOffset, templateFor, TEMPLATES,
} from '../lib/humanize.js'
import {
  analyzeHarmonicRhythm, chordPcs, chordsPerBarFor, colorBridge, mixtureChord, modulationPlan, secondaryDominant,
} from '../lib/modulation.js'
import { analyzeAudio } from '../lib/audio.js'
import { master, mixBuffers, renderStem, writeWav } from '../lib/synth.js'
import { probeSynth, renderCompositionAudio } from '../lib/render.js'

test('humanisation is deterministic and keeps values in range', () => {
  const notes = [
    { tick: 0, midi: 60, dur: 480, velocity: 90 },
    { tick: 480, midi: 62, dur: 480, velocity: 90 },
    { tick: 720, midi: 64, dur: 240, velocity: 90 },
    { tick: 960, midi: 65, dur: 480, velocity: 90 },
  ]
  const options = { stem: 'melody', bpm: 120, ppq: 480, seed: 42, template: templateFor(null, 'mpc58'), barTicks: 1920, sectionTicks: 1920 }
  const first = humanizeNotes(notes, options)
  const second = humanizeNotes(notes, options)
  assert.deepEqual(first.notes, second.notes, 'same seed, same performance')
  assert.ok(first.notes.every((note) => Number.isInteger(note.tick) && note.tick >= 0))
  assert.ok(first.notes.every((note) => note.velocity >= 1 && note.velocity <= 127))
  assert.ok(first.notes.every((note) => note.dur >= 20))
  const jitter = (DEFAULT_PROFILES.melody.timingMs / 60000) * 120 * 480
  const swing = (0.58 - 0.5) * 480
  assert.ok(first.stats.maxShiftTicks <= Math.ceil(jitter + swing) + 2, 'shift stays inside profile + swing window')
  assert.ok(first.notes.some((note, index) => note.tick !== notes[index].tick), 'timing actually moved')
})

test('swing and shuffle land on the expected slots', () => {
  assert.ok(Math.abs(swingOffset(2, 480, 0.667, 0) - 80) < 1, 'off-beat eighth at triplet swing moves ~80 ticks')
  assert.equal(swingOffset(0, 480, 0.667, 0), 0, 'downbeat never moves')
  assert.ok(swingOffset(3, 480, 0.5, 0.5) > 0, 'sixteenth slot gets a shuffle nudge')
  assert.ok(swingOffset(1, 480, 0.5, 0.5) < 0, 'and the other one is early')
  assert.ok(listTemplates().length >= 8)
  assert.equal(templateFor('boomBap').swing8, TEMPLATES.mpc58.swing8)
})

test('chords move as a block and drums get ghost notes', () => {
  const chord = [
    { tick: 0, midi: 60, dur: 480, velocity: 80 },
    { tick: 0, midi: 64, dur: 480, velocity: 80 },
    { tick: 0, midi: 67, dur: 480, velocity: 80 },
  ]
  const moved = humanizeNotes(chord, { stem: 'chords', bpm: 120, ppq: 480, seed: 7, barTicks: 1920, sectionTicks: 1920 })
  assert.equal(new Set(moved.notes.map((note) => note.tick)).size, 1, 'a chord never smears')

  const hats = Array.from({ length: 14 }, (_, index) => ({ tick: index * 240, midi: 42, dur: 60, velocity: 80 }))
  const drums = humanizeNotes(hats, { stem: 'drums', bpm: 120, ppq: 480, seed: 3, barTicks: 1920, sectionTicks: 1920 })
  assert.ok(drums.stats.ghosts >= 1, 'some hats are played as ghosts')
  assert.ok(drums.notes.some((note) => note.velocity < 60))
})

test('modulation moves the key and harmonic rhythm changes density', () => {
  const plan = buildPlan({ title: 'Mod', genre: 'pop' })
  const shifts = modulationPlan(plan, { finalChorusUp: 1 })
  assert.ok(shifts.events.length === 1)
  const lastChorusIndex = plan.sections.map((section) => section.kind).lastIndexOf('chorus')
  assert.equal(shifts.shifts[lastChorusIndex], 1)

  const plain = compose({ plan })
  const lifted = compose({ plan, finalChorusUp: 1 })
  const plainChorus = plain.sections[lastChorusIndex]
  const liftedChorus = lifted.sections[lastChorusIndex]
  assert.notEqual(plainChorus.chords[0].name, liftedChorus.chords[0].name, 'the final chorus is transposed')
  assert.equal(liftedChorus.shift, 1)

  const dense = compose({ plan, harmonicRhythm: 2 })
  const verse = 1
  assert.ok(dense.harmonicRhythm.perSection[verse].perBar >= 2)
  const analysis = analyzeHarmonicRhythm(plain.sections)
  assert.equal(analysis.perSection.length, plain.sections.length)
  assert.equal(typeof analysis.consistent, 'boolean')
})

test('secondary dominants and mixtures are real chords', () => {
  const dominant = secondaryDominant(7)
  assert.equal(dominant.rootPc, 2, 'V of G is D')
  assert.equal(dominant.quality, '7')
  const mixture = mixtureChord(0, 5, 'major')
  assert.equal(mixture.quality, 'min', 'iv borrowed from minor')
  const chords = [
    { name: 'Am', rootPc: 9, quality: 'min', startTick: 0, beats: 4 },
    { name: 'F', rootPc: 5, quality: 'maj', startTick: 1920, beats: 4 },
    { name: 'C', rootPc: 0, quality: 'maj', startTick: 3840, beats: 4 },
    { name: 'G', rootPc: 7, quality: 'maj', startTick: 5760, beats: 4 },
  ]
  const colored = colorBridge(chords)
  assert.equal(colored.changes.length, 1)
  assert.equal(colored.chords[2].rootPc, 2, 'C became V7 of the following G')
  assert.equal(colored.chords[2].quality, '7')
  assert.deepEqual(chordPcs({ rootPc: 2, quality: '7' }).sort((a, b) => a - b), [0, 2, 6, 9], 'D7 = D F# A C')
})

test('built-in synth renders audible audio and a valid WAV', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'synth-'))
  try {
    const notes = [{ tick: 0, midi: 60, dur: 960, velocity: 100 }, { tick: 960, midi: 64, dur: 960, velocity: 100 }]
    const stem = renderStem(notes, { kind: 'melody', bpm: 100, ppq: 480, totalTicks: 3840 })
    assert.ok(stem.peak > 0.01, 'melody produces sound, got peak ' + stem.peak)
    const mixed = mixBuffers([stem], 44100)
    master(mixed, { targetPeakDb: -1 })
    const file = join(dir, 'test.wav')
    const written = writeWav(file, mixed)
    const bytes = readFileSync(file)
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'RIFF')
    assert.equal(bytes.subarray(8, 12).toString('latin1'), 'WAVE')
    assert.equal(bytes.readUInt16LE(22), 2, 'stereo')
    assert.equal(bytes.readUInt32LE(24), 44100)
    assert.equal(written.bytes, bytes.length)
    assert.ok(statSync(file).size > 44)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('composition renders to stems + mix and ffmpeg agrees on duration', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'render-'))
  try {
    const plan = buildPlan({ title: 'Render Test', genre: 'pop', structure: [{ kind: 'verse', bars: 4 }, { kind: 'chorus', bars: 4 }], bpm: 100, humanize: 'mpc58' })
    const composition = compose({ plan })
    const out = renderCompositionAudio(composition, dir)
    assert.equal(out.ok, true, out.error)
    assert.equal(out.stems.length, 4)
    for (const stem of out.stems) {
      assert.ok(stem.bytes > 44)
      assert.ok(readFileSync(join(dir, stem.file)).subarray(0, 4).toString('latin1') === 'RIFF')
      assert.ok(stem.peak > 0.01, stem.id + ' is audible')
    }
    const expected = composition.sections.reduce((sum, section) => sum + section.ticks, 0) / 480 * 0.6
    assert.ok(Math.abs(out.seconds - expected) < 3, 'rendered length tracks the arrangement')
    const report = await analyzeAudio(join(dir, 'mix.wav'))
    assert.equal(report.ok, true, report.error)
    assert.equal(report.format.sampleRate, 44100)
    assert.ok(report.loudness.truePeak <= 0, 'mastered below full scale')
    assert.ok(report.loudness.integrated > -30 && report.loudness.integrated < -5)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('synth probe reports what is available without throwing', async () => {
  const probe = await probeSynth()
  assert.equal(probe.builtin.available, true)
  assert.equal(typeof probe.fluidsynth.available, 'boolean')
  assert.ok(typeof probe.fluidsynth.hint === 'string')
})

test('plan defaults drive humanisation and modulation in compose', () => {
  const plan = buildPlan({ title: 'Spec Driven', genre: 'pop', humanize: 'mpc54', finalChorusUp: 1, harmonicRhythm: 2 })
  assert.equal(plan.spec.humanize, 'mpc54')
  assert.equal(plan.spec.finalChorusUp, 1)
  const composition = compose({ plan })
  assert.equal(composition.humanize.template, 'mpc54')
  assert.ok(composition.modulation.events.length === 1)
  assert.ok(composition.harmonicRhythm.perSection.some((entry) => entry.perBar >= 2))
})
