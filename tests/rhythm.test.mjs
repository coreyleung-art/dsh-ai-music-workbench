import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { writeCompositionMidi } from '../lib/midi.js'
import {
  barsToSeconds, groovesFor, grooveHits, grooveOf, hatPositions, listGrooves, listMeters,
  meterOf, metricWeight, quantizeOnsets, syncopationScore,
} from '../lib/rhythm.js'
import {
  analyzeMelody, applyContour, checkVoiceLeading, contourOf, operationFor, transformContour,
} from '../lib/motif.js'
import { midiStems, mixPlan, writeReaperProject, writeStems } from '../lib/session.js'
import { applyPlan, exportProject } from '../lib/store.js'

test('meter math covers simple, compound and odd meters', () => {
  assert.equal(meterOf('4/4').barQuarters, 4)
  assert.equal(meterOf('6/8').barQuarters, 3)
  assert.equal(meterOf('7/8').barQuarters, 3.5)
  assert.equal(meterOf('12/8').barQuarters, 6)
  assert.deepEqual(meterOf('6/8').accents, [0, 1.5])
  assert.deepEqual(meterOf('7/8').accents, [0, 1, 2])
  assert.equal(meterOf('6/8').barTicks, 1440)
  assert.equal(meterOf('nonsense').id, '4/4', 'unknown meters fall back to 4/4')
  assert.ok(Math.abs(barsToSeconds(4, 120, '6/8') - 6) < 0.001)
  assert.ok(Math.abs(barsToSeconds(4, 120, '4/4') - 8) < 0.001)
  assert.ok(listMeters().length >= 8)
})

test('metric weights follow the meter hierarchy', () => {
  assert.equal(metricWeight(0, '4/4'), 5)
  assert.equal(metricWeight(2, '4/4'), 4, 'half-bar')
  assert.equal(metricWeight(1, '4/4'), 3, 'beat')
  assert.equal(metricWeight(0.5, '4/4'), 2, 'eighth')
  assert.equal(metricWeight(0.25, '4/4'), 1, 'sixteenth')
  assert.equal(metricWeight(1.5, '6/8'), 4, 'compound pulse')
  assert.equal(metricWeight(0.5, '6/8'), 3, 'written eighth beat')
  assert.equal(metricWeight(0.3, '4/4'), 0, 'off-grid')
})

test('syncopation and quantisation behave as expected', () => {
  const straight = syncopationScore([0, 1, 2, 3], '4/4')
  const clave = syncopationScore([0, 0.75, 1.5, 2.5, 3], '4/4')
  assert.ok(clave.score > straight.score, 'clave is more syncopated than on-beats')
  assert.equal(straight.weak, 0)

  const quantized = quantizeOnsets([0.03, 1.49, 2.52], { grid: 0.5, swing: 0.667, bpm: 100 })
  assert.deepEqual(quantized.snapped, [0, 1.667, 2.667])
  assert.ok(quantized.maxOffsetQuarters >= 0)
})

test('groove templates project onto a meter', () => {
  assert.ok(listGrooves().length >= 12)
  const boomBap = grooveHits(grooveOf('boomBap'), '4/4')
  assert.deepEqual(boomBap.kick, [0, 1.75, 2.5])
  assert.equal(boomBap.hat.length, 8)

  const jig = grooveHits(grooveOf('jig'), '6/8')
  assert.deepEqual(jig.accents, [0, 1.5])
  assert.equal(jig.hat.length, 6, 'six eighths in a 6/8 bar')

  const tresillo = grooveHits(grooveOf('tresillo'), '3/4')
  assert.ok(tresillo.kick.every((position) => position < 3), 'hits outside a 3/4 bar are dropped')
  assert.ok(groovesFor('6/8').length > 0 && groovesFor('4/4').length > groovesFor('6/8').length)
  assert.ok(hatPositions('eighths', '7/8').length === 7)
})

test('composition honours compound and odd meters', () => {
  const plan6 = buildPlan({ title: 'Six Eight', genre: 'pop', meter: '6/8' })
  assert.equal(plan6.spec.meter, '6/8')
  const six = compose({ plan: plan6 })
  assert.equal(six.meter.barTicks, 1440)
  assert.equal(six.meter.barQuarters, 3)
  const midi6 = writeCompositionMidi(six)
  const signature = midi6.buffer.indexOf(Buffer.from([0xff, 0x58, 0x04]))
  assert.ok(signature > 0)
  assert.equal(midi6.buffer[signature + 3], 6, 'time signature numerator 6')
  assert.equal(midi6.buffer[signature + 4], 3, 'time signature denominator 2^3 = 8')

  const plan7 = buildPlan({ title: 'Seven Eight', genre: 'alt-rock', meter: '7/8' })
  const seven = compose({ plan: plan7 })
  assert.equal(seven.meter.barTicks, 1680)
  assert.equal(seven.meter.accents.length, 3, '2+2+3 grouping')

  const plan4 = buildPlan({ title: 'Four Four', genre: 'pop' })
  const four = compose({ plan: plan4 })
  assert.equal(four.meter.id, '4/4')
  assert.notEqual(four.totals.bars * 1440, seven.totals.bars * 1680)
})

test('motif transforms change the contour deterministically', () => {
  const contour = [0, 2, 4, 2]
  assert.deepEqual(transformContour(contour, 'repeat').contour, contour)
  assert.deepEqual(transformContour(contour, 'inversion').contour, [0, -2, -4, -2])
  assert.deepEqual(transformContour(contour, 'retrograde').contour, [2, 4, 2, 0])
  assert.deepEqual(transformContour(contour, 'sequence', { step: 3 }).contour, [3, 5, 7, 5])
  assert.equal(transformContour(contour, 'fragment').contour.length, 4)
  assert.equal(operationFor('chorus', 2), 'repeat')
  assert.equal(operationFor('chorus', 3), 'sequence')
  assert.equal(operationFor('verse', 2), 'fragment')

  const notes = [{ tick: 0, midi: 60, dur: 480 }, { tick: 480, midi: 62, dur: 480 }, { tick: 960, midi: 64, dur: 480 }]
  assert.deepEqual(contourOf(notes), [0, 2, 4])
  const pool = [60, 62, 64, 65, 67, 69, 71, 72]
  const transplanted = applyContour(notes.map((note) => Object.assign({}, note, { midi: note.midi + 5 })), [0, 2, 4], pool)
  assert.deepEqual(transplanted.map((note) => note.midi), [65, 67, 69])
})

test('voice-leading and melody checks report concrete findings', () => {
  const parallel = checkVoiceLeading([
    { startTick: 0, beats: 4, notes: [48, 55, 64] },
    { startTick: 1920, beats: 4, notes: [50, 57, 66] },
  ], {})
  assert.ok(parallel.stats.parallels >= 1, 'parallel fifths/octaves detected')

  const melody = [60, 67, 69, 71, 60, 60, 60, 60].map((midi, index) => ({ midi, tick: index * 480, dur: 480 }))
  const report = analyzeMelody(melody, [{ startTick: 0, beats: 32, notes: [60, 64, 67] }], {})
  assert.ok(report.findings.some((entry) => entry.ruleId === 'motif/leap-recovery'), 'leap without stepwise recovery is flagged')
  assert.ok(report.stats.notes === 8)
})

test('stems, REAPER project and mix plan are generated from a composition', () => {
  const plan = buildPlan({ title: 'Stem Test', genre: 'synthwave', meter: '6/8' })
  const composition = compose({ plan })
  const stems = midiStems(composition)
  assert.equal(stems.stems.length, 4)
  assert.deepEqual(stems.stems.map((stem) => stem.id), ['chords', 'bass', 'melody', 'drums'])
  for (const stem of stems.stems) {
    assert.equal(stem.buffer.subarray(0, 4).toString('latin1'), 'MThd')
    assert.equal(stem.buffer.readUInt16BE(10), 1, 'one track per stem')
    assert.ok(stem.notes > 0, stem.id + ' has notes')
  }

  const rpp = writeReaperProject({ title: plan.spec.title, bpm: composition.bpm, meter: composition.meter.id, sections: composition.sections, stems: stems.stems })
  assert.match(rpp.text, /<REAPER_PROJECT/)
  assert.match(rpp.text, /TEMPO 108 6 8/)
  assert.equal(rpp.tracks, 4)
  assert.equal(rpp.markers, composition.sections.length)
  assert.match(rpp.text, /FILE "stems\/chords\.midi"/)

  const mix = mixPlan({ genreId: 'synthwave', meter: '6/8' })
  assert.equal(mix.buses.length, 5)
  assert.ok(mix.buses.every((bus) => Array.isArray(bus.processing) && typeof bus.targets.peakDb === 'number'))
  assert.equal(mix.master.targetLufs, -14)
  assert.ok(mix.notes.some((note) => note.includes('复合拍')))
})

test('export writes stems, session.rpp and mix.md', () => {
  const dir = mkdtempSync(join(tmpdir(), 'music-session-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Export Session', genre: 'pop', meter: '6/8', dialect: 'celtic-dorian' }))
    const out = exportProject(dir, 'export-session')
    assert.equal(out.ok, true)
    const names = out.files.map((file) => file.name)
    for (const name of ['stems/chords.midi', 'stems/bass.midi', 'stems/melody.midi', 'stems/drums.midi', 'stems/manifest.json', 'session.rpp', 'mix.md']) {
      assert.ok(names.includes(name), 'missing ' + name)
    }
    const dirPath = join(dir, '.music-hub', 'export-session')
    assert.ok(existsSync(join(dirPath, 'session.rpp')))
    const rpp = readFileSync(join(dirPath, 'session.rpp'), 'utf8')
    assert.match(rpp, /<REAPER_PROJECT/)
    assert.match(rpp, /MARKER 1/)
    const manifest = JSON.parse(readFileSync(join(dirPath, 'stems', 'manifest.json'), 'utf8'))
    assert.equal(manifest.meter, '6/8')
    assert.equal(manifest.stems.length, 4)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
