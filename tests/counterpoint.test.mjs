import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { writeCompositionMidi } from '../lib/midi.js'
import {
  checkCounterpoint, imitate, intervalClass, invertible, isConsonant, SPECIES, writeCounterpoint,
} from '../lib/counterpoint.js'

const MAJOR = [0, 2, 4, 5, 7, 9, 11]

function cantus() {
  return [60, 62, 64, 65, 67, 69, 71, 72].map((midi, index) => ({ tick: index * 480, dur: 480, midi }))
}

test('counterpoint writes a legal second voice in every species', () => {
  for (const species of SPECIES) {
    const result = writeCounterpoint(cantus(), { species, mode: 'above', low: 64, high: 84, steps: MAJOR, tonicPc: 0, seed: 3 })
    assert.equal(result.ok, true, species + ' failed')
    assert.ok(result.notes.length >= 6, species + ' wrote too few notes')
    assert.equal(result.stats.parallels, 0, species + ' has parallel fifths/octaves')
    assert.equal(result.stats.crossings, 0, species + ' crosses the cantus')
    assert.ok(result.stats.consonance >= 0.8, species + ' consonance ' + result.stats.consonance)
    assert.equal(result.inverted.legal, true, species + ' is not invertible')
    for (const note of result.notes) {
      assert.ok(Number.isInteger(note.tick) && note.tick >= 0)
      assert.ok(note.midi > 60 && note.midi <= 84, 'counter stays above the cantus in this range')
    }
  }
})

test('counterpoint is deterministic for a seed', () => {
  const first = writeCounterpoint(cantus(), { species: '2:1', low: 64, high: 84, steps: MAJOR, seed: 11 })
  const second = writeCounterpoint(cantus(), { species: '2:1', low: 64, high: 84, steps: MAJOR, seed: 11 })
  assert.deepEqual(first.notes, second.notes)
  const other = writeCounterpoint(cantus(), { species: '2:1', low: 64, high: 84, steps: MAJOR, seed: 12 })
  assert.notDeepEqual(first.notes, other.notes, 'a different seed should write a different line')
})

test('the rules checker catches what the writer avoids', () => {
  const base = [{ tick: 0, dur: 480, midi: 60 }, { tick: 480, dur: 480, midi: 62 }]
  // Parallel fifths: C/G then D/A.
  const parallel = [{ tick: 0, dur: 480, midi: 67 }, { tick: 480, dur: 480, midi: 69 }]
  const report = checkCounterpoint(parallel, base, { upperIsCounter: true })
  assert.ok(report.parallels >= 1)
  assert.ok(report.findings.some((entry) => entry.ruleId === 'counter/parallel'))

  // Crossing: the upper voice drops below the cantus.
  const crossing = [{ tick: 0, dur: 480, midi: 55 }, { tick: 480, dur: 480, midi: 57 }]
  assert.ok(checkCounterpoint(crossing, base, { upperIsCounter: true }).crossings >= 2)

  assert.equal(isConsonant(60, 64), true, 'major third is consonant')
  assert.equal(isConsonant(60, 61), false, 'minor second is dissonant')
  assert.equal(intervalClass(60, 67), 7)
})

test('inversion keeps legality even when registers cross', () => {
  const written = writeCounterpoint(cantus(), { species: '1:1', low: 64, high: 84, steps: MAJOR, seed: 5 })
  const inverted = invertible(written.notes, cantus(), { semitones: -12 })
  assert.equal(inverted.legal, true, 'no parallels after inversion')
  assert.ok(inverted.shifted.every((note, index) => note.midi === written.notes[index].midi - 12))
})

test('imitation copies the subject with a delay and optional transposition', () => {
  const subject = cantus().slice(0, 4)
  const copy = imitate(subject, { delayTicks: 960, semitones: 5 })
  assert.equal(copy.ok, true)
  assert.equal(copy.count, 4)
  assert.equal(copy.notes[0].tick, 960)
  assert.equal(copy.notes[0].midi, subject[0].midi + 5)
  assert.equal(copy.notes[0].imitation, true)
})

test('compose can add a sixth counter track without disturbing the rest', () => {
  const plan = buildPlan({ title: 'Counter Test', genre: 'pop', humanize: 'mpc58' })
  const plain = compose({ plan })
  const withCounter = compose({ plan, counterpoint: { species: '1:1', mode: 'below' } })
  const counterSections = withCounter.sections.filter((section) => (section.counter || []).length > 0)
  assert.ok(counterSections.length >= 2, 'choruses and bridges get a counter line')
  for (const section of counterSections) {
    const report = checkCounterpoint(section.counter, section.melody, { upperIsCounter: false })
    assert.equal(report.parallels, 0, section.label + ' has parallels after humanisation')
    assert.equal(report.crossings, 0)
    assert.ok(report.consonance >= 0.8, section.label + ' consonance ' + report.consonance)
  }
  // Everything else stays identical: same melody, same totals.
  assert.deepEqual(plain.sections.map((section) => section.melody), withCounter.sections.map((section) => section.melody))
  assert.deepEqual(plain.totals, withCounter.totals)

  const plainMidi = writeCompositionMidi(plain)
  const counterMidi = writeCompositionMidi(withCounter)
  assert.equal(plainMidi.summary.tracks, 5)
  assert.equal(counterMidi.summary.tracks, 6)
  assert.ok(counterMidi.buffer.length > plainMidi.buffer.length)
})
