import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { critique } from '../lib/critic.js'
import { COMPING, VOICING_STYLES, addTensions, bassLine, compingFor, voiceChord } from '../lib/voicing.js'
import { explainChords, legality, reharmonize } from '../lib/reharm.js'
import { busCompress, chorusStereo, crestFactorDb, delayStereo, limit, peakOf, reverbStereo, saturate, svf } from '../lib/dsp.js'
import { mixBuffers, renderStem } from '../lib/synth.js'

const MAJOR = [0, 2, 4, 5, 7, 9, 11]

function pcs(notes) {
  return notes.map((note) => ((note % 12) + 12) % 12).sort((left, right) => left - right)
}

function tone(frequency, seconds, sampleRate) {
  const rate = sampleRate || 44100
  const frames = Math.round(seconds * rate)
  const left = new Float32Array(frames)
  const right = new Float32Array(frames)
  for (let frame = 0; frame < frames; frame += 1) {
    const value = Math.sin((2 * Math.PI * frequency * frame) / rate) * 0.5
    left[frame] = value
    right[frame] = value
  }
  return { left, right, sampleRate: rate }
}

test('voicing styles produce chord tones on the right pitch classes', () => {
  assert.deepEqual(VOICING_STYLES, ['auto', 'close', 'drop2', 'open', 'quartal'])
  const close = voiceChord({ rootPc: 0, quality: 'maj', style: 'close', baseMidi: 48 })
  assert.deepEqual(close.notes, [48, 52, 55])
  assert.deepEqual(pcs(close.notes), [0, 4, 7])

  const drop2 = voiceChord({ rootPc: 0, quality: 'maj', style: 'drop2', baseMidi: 48 })
  assert.equal(drop2.notes.length, 4, 'drop-2 needs four voices')
  assert.deepEqual(pcs(drop2.notes), [0, 0, 4, 7])
  assert.ok(drop2.span > close.span, 'drop-2 is wider than close')

  const open = voiceChord({ rootPc: 0, quality: 'maj', style: 'open', baseMidi: 48 })
  assert.deepEqual(pcs(open.notes), [0, 4, 7])
  assert.ok(open.notes[1] - open.notes[0] >= 7, 'open voicing skips a tone')

  const quartal = voiceChord({ rootPc: 0, quality: 'maj', style: 'quartal', baseMidi: 48 })
  assert.ok(quartal.notes.length >= 3)
  for (let index = 1; index < quartal.notes.length; index += 1) {
    assert.equal(quartal.notes[index] - quartal.notes[index - 1], 5, 'quartal stacks fourths')
  }
  // Root pitch class is respected even when baseMidi is off by a semitone.
  const shifted = voiceChord({ rootPc: 2, quality: 'min', style: 'close', baseMidi: 48 })
  assert.deepEqual(pcs(shifted.notes), [2, 5, 9], 'D minor = D F A')
})

test('tension notes respect the melody gap', () => {
  const safe = addTensions([60, 64, 67], 'maj', { melodyMidi: 62, minGap: 3 })
  assert.ok(safe.added.length > 0)
  for (const note of safe.added) assert.ok(Math.abs(note - 62) >= 3, 'tension ' + note + ' too close to melody')

  // The melody sits exactly on the 9th (74): the tension must be dropped, not doubled.
  const clash = addTensions([60, 64, 67], 'maj', { melodyMidi: 74, minGap: 3 })
  assert.ok(clash.rejected.some((entry) => entry.midi === 74), 'the 9th collides with the melody and must be rejected')
  assert.ok(!clash.added.includes(74))
})

test('bass styles follow the chord roots', () => {
  const chords = [
    { name: 'C', rootPc: 0, startTick: 0, beats: 4 },
    { name: 'F', rootPc: 5, startTick: 1920, beats: 4 },
  ]
  const root = bassLine(chords, { style: 'root', tonicPc: 0 })
  assert.equal(root.length, 2)
  assert.deepEqual(root.map((note) => note.midi % 12), [0, 5])

  const fifth = bassLine(chords, { style: 'root-fifth', tonicPc: 0 })
  assert.equal(fifth.length, 4)
  assert.deepEqual(fifth.map((note) => note.midi % 12), [0, 7, 5, 0])

  const pedal = bassLine(chords, { style: 'pedal', tonicPc: 0 })
  assert.deepEqual(pedal.map((note) => note.midi % 12), [0, 0], 'pedal stays on the tonic')

  const walking = bassLine(chords, { style: 'walking', tonicPc: 0 })
  assert.ok(walking.length >= 4)
})

test('comping patterns fit inside a bar', () => {
  const pop = compingFor('pop')
  assert.equal(pop.id, 'pop')
  for (const [id, pattern] of Object.entries(COMPING)) {
    for (const entry of pattern) {
      assert.ok(entry.beat >= 0 && entry.beat < 4, id + ' starts outside the bar')
      assert.ok(entry.beat + entry.dur <= 4.001, id + ' overruns the bar')
    }
  }
})

test('reharmonisation validates before it rewrites', () => {
  assert.equal(legality(0, 5, { tonicPc: 0, steps: MAJOR }).ok, true, 'tonic is legal')
  assert.equal(legality(1, 0, { tonicPc: 0, steps: MAJOR }).ok, true, 'bII7 resolves down a semitone')
  assert.equal(legality(3, 3, { tonicPc: 0, steps: MAJOR }).ok, false, 'an unrelated chromatic chord is rejected')

  const chords = [
    { name: 'C', rootPc: 0, quality: 'maj', degree: 0, startTick: 0, beats: 4 },
    { name: 'Am', rootPc: 9, quality: 'min', degree: 5, startTick: 1920, beats: 4 },
    { name: 'F', rootPc: 5, quality: 'maj', degree: 3, startTick: 3840, beats: 4 },
    { name: 'G', rootPc: 7, quality: 'maj', degree: 4, startTick: 5760, beats: 4 },
  ]
  const result = reharmonize(chords, { tonicPc: 0, mode: 'major', steps: MAJOR })
  assert.ok(result.applied.some((entry) => entry.operator === 'mixture'), 'IV becomes iv')
  assert.ok(result.chords.every((chord) => explainChords(result.chords, { tonicPc: 0, steps: MAJOR }).find((entry) => entry.name === chord.name) !== undefined))
  const explained = explainChords(result.chords, { tonicPc: 0, steps: MAJOR })
  assert.ok(explained.every((entry) => entry.ok === true), 'every kept chord must be justifiable')

  // Budget: with every budget at zero, nothing may change.
  const blocked = reharmonize(chords, { tonicPc: 0, mode: 'major', steps: MAJOR, budget: { 'tritone-sub': 0, 'secondary-dominant': 0, mixture: 0 } })
  assert.equal(blocked.applied.length, 0)
  assert.deepEqual(blocked.chords.map((chord) => chord.name), chords.map((chord) => chord.name))
})

test('voicing style improves voice leading without losing harmony', () => {
  const plan = buildPlan({ title: 'Voicing Compare', genre: 'pop', humanize: 'mpc58' })
  const plain = compose({ plan })
  const drop2 = compose({ plan, voicing: 'drop2' })
  const plainCritique = critique({ composition: plain, plan })
  const dropCritique = critique({ composition: drop2, plan })
  assert.equal(dropCritique.axes.harmony.score, plainCritique.axes.harmony.score, 'harmony must not regress')
  assert.ok(drop2.voiceLeading.stats.parallels <= plain.voiceLeading.stats.parallels, 'drop-2 should not add parallels')
  assert.ok(dropCritique.axes.voiceLeading.score >= plainCritique.axes.voiceLeading.score)
})

test('dsp building blocks behave', () => {
  const high = tone(6000, 0.3)
  const filtered = svf(high.left, { cutoff: 800, q: 0.7 })
  let before = 0
  let after = 0
  for (let frame = 0; frame < filtered.length; frame += 1) {
    before += high.left[frame] * high.left[frame]
    after += filtered[frame] * filtered[frame]
  }
  assert.ok(after < before * 0.2, 'lowpass must attenuate a 6 kHz tone')

  const silence = { left: new Float32Array(44100), right: new Float32Array(44100), sampleRate: 44100 }
  reverbStereo(silence.left, silence.right, { mix: 0.3 })
  delayStereo(silence.left, silence.right, { timeMs: 200 })
  chorusStereo(silence.left, silence.right, {})
  assert.equal(peakOf(silence), 0, 'silence stays silent')

  const loud = tone(220, 0.5)
  for (let frame = 0; frame < loud.left.length; frame += 1) { loud.left[frame] *= 3; loud.right[frame] *= 3 }
  const limited = limit(loud.left, loud.right, { ceilingDb: -1 })
  assert.ok(peakOf(loud) <= Math.pow(10, -1 / 20) + 1e-3, 'limiter caps at the ceiling, got ' + peakOf(loud))
  assert.ok(limited.maxReduction < 1)

  const compressed = tone(220, 0.5)
  busCompress(compressed.left, compressed.right, { thresholdDb: -30, ratio: 4, attackMs: 2, releaseMs: 100, makeupDb: 3 })
  assert.ok(peakOf(compressed) > 0)
})

test('mastering lowers the crest factor of a real render', () => {
  const plan = buildPlan({ title: 'Crest', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }], bpm: 100 })
  const composition = compose({ plan })
  const ppq = 480
  const total = composition.sections.reduce((sum, section) => sum + section.ticks, 0)
  const flatten = (stem) => composition.sections.flatMap((section) => (stem === 'chords'
    ? (section.chords || []).flatMap((chord) => (chord.notes || []).map((midi) => ({ tick: chord.startTick, midi, dur: chord.beats * ppq - 20, velocity: 66 })))
    : (section[stem] || [])))
  const buffers = ['chords', 'bass', 'melody', 'drums'].map((kind) => renderStem(flatten(kind), { kind, bpm: composition.bpm, ppq, totalTicks: total }))
  const mixed = mixBuffers(buffers)
  const rawCrest = crestFactorDb(mixed)
  saturate(mixed, 2.2)
  const masteredCrest = crestFactorDb(mixed)
  assert.ok(masteredCrest < rawCrest, 'saturation should reduce crest: ' + rawCrest + ' → ' + masteredCrest)
  assert.ok(masteredCrest > 4, 'it should not be a brick: ' + masteredCrest)
})
