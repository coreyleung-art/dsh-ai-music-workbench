import assert from 'node:assert/strict'
import test from 'node:test'
import { SCALES } from '../lib/theory.js'
import { listDialects } from '../lib/dialects.js'
import { EXTENDED_IDS, buildExtendedDialects } from '../lib/dialects-extra.js'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { TECHNIQUES, articulate, articulateComposition, techniqueFor } from '../lib/articulation.js'

const EXTENDED = ['indian-bhairav', 'indian-kafi', 'maqam-rast', 'maqam-bayati', 'maqam-saba', 'indonesian-slendro', 'indonesian-pelog', 'west-african-kora']

test('eight new scales exist and are spelled in 12-TET', () => {
  for (const id of ['bhairav', 'kafi', 'rast', 'bayati', 'saba', 'slendro', 'pelog', 'kora']) {
    assert.ok(SCALES[id] !== undefined, 'missing scale ' + id)
    assert.ok(Array.isArray(SCALES[id].steps) && SCALES[id].steps.length >= 5, id + ' needs at least five steps')
    assert.equal(SCALES[id].steps[0], 0, id + ' must start on the tonic')
    for (const step of SCALES[id].steps) assert.ok(step >= 0 && step < 12, id + ' step out of range')
  }
  // The quarter-tone maqamat must say they are approximations, not claim accuracy.
  for (const id of ['rast', 'bayati', 'saba']) assert.ok(typeof SCALES[id].approximation === 'string' && SCALES[id].approximation.length > 10, id + ' needs an approximation note')
})

test('the registry grew to eighteen dialects with the new families', () => {
  const all = listDialects()
  assert.equal(all.length, 18, '10 original + 8 extended')
  const families = new Set(all.map((entry) => entry.family))
  for (const family of ['indian', 'indonesian', 'african']) assert.ok(families.has(family), 'missing family ' + family)
  for (const id of EXTENDED) {
    const dialect = all.find((entry) => entry.id === id)
    assert.ok(dialect !== undefined, 'missing dialect ' + id)
    assert.equal(typeof dialect.approximation, 'string', id + ' must carry an approximation note')
    assert.ok(dialect.patches !== undefined, id + ' must carry patches')
  }
  assert.deepEqual(EXTENDED_IDS.sort(), EXTENDED.slice().sort())
})

test('extended dialects derive from a coherent base', () => {
  const baseTemplate = (id) => ({
    id, label: id, family: 'template', scale: 'major', bpm: [80, 120],
    chords: [{ offset: 0, quality: 'maj' }, { offset: 7, quality: 'maj' }],
    progressions: [[0, 1]], rhythm: { pattern: [] }, bass: [0],
    chordLabels: ['I', 'V'], ornaments: ['none'], instruments: [], promptTags: [], avoid: [],
    lyricNote: '', theoryNote: '',
  })
  const built = buildExtendedDialects(baseTemplate)
  assert.equal(built.length, 8)
  for (const entry of built) {
    assert.ok(entry.chords.length > 0, entry.id + ' inherited no chord pool')
    assert.ok(entry.derivedFrom !== undefined)
  }
  assert.equal(buildExtendedDialects(() => null).length, 0, 'a missing base must not invent a dialect')
})

test('a dialect can bring its own meter and groove', () => {
  const kora = compose({ plan: buildPlan({ title: 'Kora', genre: 'pop', dialect: 'west-african-kora' }) })
  assert.equal(kora.meter.id, '12/8')
  const bhairav = compose({ plan: buildPlan({ title: 'Bhairav', genre: 'pop', dialect: 'indian-bhairav' }) })
  assert.equal(bhairav.meter.id, '7/8')
  // An explicit meter always wins over the dialect default.
  const override = compose({ plan: buildPlan({ title: 'Override', genre: 'pop', dialect: 'west-african-kora', meter: '4/4' }) })
  assert.equal(override.meter.id, '4/4')
})

test('articulation techniques change the notes in a checkable way', () => {
  const notes = [{ tick: 480, midi: 64, dur: 960, velocity: 80 }, { tick: 1920, midi: 67, dur: 480, velocity: 80 }]
  for (const technique of TECHNIQUES) {
    const result = articulate(notes, technique, { ppq: 480 })
    assert.equal(result.technique, technique === 'none' ? 'none' : technique)
    assert.ok(result.notes.every((note) => note.tick >= 0 && note.midi > 0 && note.dur > 0))
  }
  const grace = articulate(notes, 'grace', { ppq: 480 })
  assert.equal(grace.notes.length, notes.length + 2, 'one grace note before each note')
  assert.ok(grace.notes.some((note) => note.grace === true))

  const tremolo = articulate(notes, 'tremolo', { ppq: 480 })
  assert.ok(tremolo.notes.length > notes.length)

  const bend = articulate(notes, 'bend', { ppq: 480 })
  assert.ok(bend.notes.every((note) => note.bend === -1))

  const chord = [{ tick: 0, midi: 60, dur: 480, velocity: 80 }, { tick: 0, midi: 64, dur: 480, velocity: 80 }, { tick: 0, midi: 67, dur: 480, velocity: 80 }]
  const strum = articulate(chord, 'strum', { ppq: 480 })
  const ticks = new Set(strum.notes.map((note) => note.tick))
  assert.ok(ticks.size > 1, 'a chord becomes staggered onsets')
  assert.equal(techniqueFor('meend'), 'slide')
  assert.equal(techniqueFor('unknown'), 'none')
})

test('compose can apply articulation and reports it', () => {
  const plan = buildPlan({ title: 'Articulate', genre: 'pop', dialect: 'west-african-kora', structure: [{ kind: 'verse', bars: 2 }] })
  const plain = compose({ plan })
  const articulated = compose({ plan, articulation: true })
  const plainNotes = plain.sections.reduce((sum, section) => sum + section.melody.length, 0)
  const articulatedNotes = articulated.sections.reduce((sum, section) => sum + section.melody.length, 0)
  assert.ok(articulated.articulation !== null && articulated.articulation !== undefined)
  assert.ok(articulated.articulation.bySection.length > 0)
  const changed = articulated.articulation.bySection.reduce((sum, entry) => sum + entry.changes, 0)
  assert.ok(changed > 0 || articulatedNotes > plainNotes, 'some technique must actually change the line')
  assert.ok(articulated.warnings.some((entry) => entry.ruleId === 'compose/articulation'))
})

test('articulateComposition refuses a non-composition', () => {
  assert.equal(articulateComposition(null).ok, false)
  assert.equal(articulateComposition({}).ok, false)
})
