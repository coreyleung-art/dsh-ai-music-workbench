import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { writeCompositionMidi } from '../lib/midi.js'
import { DIALECTS, findDialect, listDialects } from '../lib/dialects.js'
import {
  analyzeProgression, diatonicChords, identifyKey, inferScaleFromKey, parseChordSymbol,
  pitchHistogram, scaleOf, spellScale, transposeNotes,
} from '../lib/theory.js'

test('theory spells scales letter-correctly', () => {
  const names = (tonic, scale) => spellScale(tonic, scale).map((note) => note.name).join(' ')
  assert.equal(names('F#', 'natural-minor'), 'F# G# A B C# D E')
  assert.equal(names('Eb', 'major'), 'Eb F G Ab Bb C D')
  assert.equal(names('C', 'hirajoshi'), 'C D Eb G Ab')
  assert.equal(names('A', 'blues'), 'A C D Eb E G')
  assert.equal(names('D', 'hijaz'), 'D Eb F# G A Bb C')
  assert.equal(names('A', 'pentatonic-minor'), 'A C D E G')
  assert.equal(names('D', 'dorian'), 'D E F G A B C')
})

test('theory builds tertian chords inside a scale', () => {
  const major = diatonicChords('D', 'major')
  assert.deepEqual(major.map((chord) => chord.symbol), ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#°'])
  assert.deepEqual(major.map((chord) => chord.roman), ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'])
  const sevenths = diatonicChords('A', 'natural-minor', { seventh: true })
  assert.equal(sevenths[0].symbol, 'Am7')
  assert.equal(sevenths[5].symbol, 'Fmaj7')
  assert.equal(diatonicChords('D', 'pentatonic-major').length, 0, 'pentatonic scales have no tertian stack')
})

test('theory analyses progressions, functions and cadences', () => {
  const iiV = analyzeProgression(['Dm7', 'G7', 'Cmaj7'], 'C major')
  assert.deepEqual(iiV.analysis.map((entry) => entry.roman), ['ii7', 'V7', 'Imaj7'])
  assert.equal(iiV.cadence.type, 'authentic')
  assert.equal(iiV.analysis[2].function, 'T')
  assert.equal(iiV.chromatic.length, 0)

  const borrowed = analyzeProgression(['C', 'Bb', 'F', 'C'], 'C major')
  assert.ok(borrowed.chromatic.length >= 1, 'Bb is outside C major')

  const hijaz = analyzeProgression(['D', 'Eb', 'F#', 'G'], 'D hijaz')
  assert.equal(hijaz.scale, 'hijaz')
  assert.equal(hijaz.analysis[1].symbol, 'Eb', 'keeps the caller spelling')
  assert.equal(hijaz.analysis[1].diatonic, true)

  assert.equal(inferScaleFromKey('D hijaz'), 'hijaz')
  assert.equal(inferScaleFromKey('F# minor'), 'natural-minor')
})

test('theory parses symbols, transposes, and identifies keys', () => {
  assert.equal(parseChordSymbol('Dm7').quality, 'min7')
  assert.equal(parseChordSymbol('DM7').quality, 'maj7')
  assert.equal(parseChordSymbol('C7sus4').quality, '7sus4')
  assert.equal(parseChordSymbol('Bb').rootName, 'Bb')
  assert.deepEqual(transposeNotes([60, 64, 67], 2), [62, 66, 69])

  const histogram = pitchHistogram(['D', 'E', 'F#', 'G', 'A', 'B', 'C#'])
  const guess = identifyKey(histogram)
  assert.equal(guess.ok, true)
  assert.equal(guess.best.label, 'D 大调')
  assert.ok(guess.alternatives.length > 0)
})

test('dialect registry is internally consistent', () => {
  assert.ok(DIALECTS.length >= 10)
  for (const dialect of DIALECTS) {
    assert.ok(scaleOf(dialect.scale) !== undefined, dialect.id + ' has a known scale')
    assert.equal(dialect.chords.length, dialect.chordLabels.length, dialect.id + ' chord pool length')
    for (const progression of dialect.progressions) {
      assert.ok(progression.every((index) => index >= 0 && index < dialect.chords.length), dialect.id + ' progression indexes are in range')
    }
    assert.ok(dialect.bpm[0] < dialect.bpm[1])
    assert.ok(dialect.instruments.length > 0 && dialect.promptTags.length > 0)
    assert.ok(Array.isArray(dialect.avoid))
  }
  assert.equal(listDialects().length, DIALECTS.length)
  assert.equal(findDialect('chinese-pentatonic').label, '中国风五声')
  assert.equal(findDialect(''), null)
})

test('composition follows a dialect scale, chord pool and ornaments', () => {
  const plan = buildPlan({ title: 'Jasmine', genre: 'pop', dialect: 'chinese-pentatonic' })
  assert.equal(plan.spec.dialectId, 'chinese-pentatonic')
  assert.equal(plan.spec.scale, 'pentatonic-major')
  assert.equal(plan.spec.bpm, 90, 'dialect tempo band wins over the genre default')

  const lyrics = '[Verse 1]\nWhite jade moon on the river\nA lantern drifting slow\n[Chorus]\nJasmine in the courtyard\nI let the night go\n'
  const composition = compose({ plan, lyricsText: lyrics })
  assert.equal(composition.ok, true)
  assert.equal(composition.dialect.id, 'chinese-pentatonic')

  const allowed = new Set(scaleOf('pentatonic-major').steps.map((step) => ((composition.key.tonicPc + step) % 12 + 12) % 12))
  const notes = composition.sections.flatMap((section) => section.melody)
  assert.ok(notes.length > 0)
  assert.ok(notes.every((note) => allowed.has(((note.midi % 12) + 12) % 12)), 'every melody pitch comes from the pentatonic scale')

  const pool = findDialect('chinese-pentatonic').chords
  for (const section of composition.sections) {
    for (const chord of section.chords) {
      const spec = pool[chord.degree]
      assert.ok(spec !== undefined, 'chord degree points into the dialect pool')
      const rootPc = ((composition.key.tonicPc + spec.offset) % 12 + 12) % 12
      assert.ok(
        chord.notes.some((note) => ((note % 12) + 12) % 12 === rootPc),
        'the inverted voicing still contains the chord root',
      )
    }
  }
  assert.ok(composition.sections.some((section) => section.ornament === 'grace'), 'grace ornaments applied')

  const midi = writeCompositionMidi(composition)
  assert.equal(midi.buffer.readUInt16BE(10), 5)
  assert.equal(midi.summary.tracks, 5)
})

test('dialect changes the harmony compared with the genre default', () => {
  const plan = buildPlan({ title: 'Compare', genre: 'synthwave' })
  const genre = compose({ plan })
  const flamenco = compose({ plan, dialect: 'flamenco' })
  assert.equal(genre.dialect, null)
  assert.equal(flamenco.dialect.id, 'flamenco')
  assert.equal(flamenco.scaleLabel, 'F# – G – A# – B – C# – D – E')
  const genreChords = genre.sections[1].chords.map((chord) => chord.name).join(' ')
  const flamencoChords = flamenco.sections[1].chords.map((chord) => chord.name).join(' ')
  assert.notEqual(genreChords, flamencoChords)
  assert.match(flamencoChords, /F#m/)
})
