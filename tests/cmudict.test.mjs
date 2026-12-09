import assert from 'node:assert/strict'
import test from 'node:test'
import { cmudictStatus, coverage, phonemesOf, rhymeGroupsOf, rhymeKeyOf, rhymeKind, stressPatternOf, syllablesOf } from '../lib/cmudict.js'
import { dictionaryRhymeKey, phonemeRhyme } from '../lib/rhyme.js'

test('CMUdict is bundled and parsed', () => {
  const status = cmudictStatus()
  assert.equal(status.available, true)
  assert.ok(status.entries > 100000, 'entries: ' + status.entries)
  assert.match(status.license, /CMU/)
})

test('phonemes, syllables and stress come from the dictionary', () => {
  assert.deepEqual(phonemesOf('night'), ['N', 'AY1', 'T'])
  assert.equal(syllablesOf('night'), 1)
  assert.equal(syllablesOf('above'), 2)
  assert.equal(stressPatternOf('above'), '01')
  assert.equal(stressPatternOf('fire'), '10')
  assert.equal(phonemesOf('zzzzq'), null, 'unknown words are not invented')
})

test('rhyme keys start at the last stressed vowel', () => {
  assert.equal(rhymeKeyOf('night'), 'AY1 T')
  assert.equal(rhymeKeyOf('light'), 'AY1 T')
  assert.equal(rhymeKeyOf('heart'), 'AA1 R T')
  assert.equal(rhymeKeyOf('fire'), 'AY1 ER0')
})

test('perfect, near and no-rhyme are distinguished', () => {
  assert.equal(rhymeKind('night', 'light').kind, 'perfect')
  // The classic case spelling rules miss: love / above rhyme though they look different.
  assert.equal(rhymeKind('love', 'above').kind, 'perfect')
  assert.equal(rhymeKind('night', 'heart').kind, 'none')
  assert.equal(rhymeKind('night', 'night').kind, 'identical')
  assert.equal(rhymeKind('zzzzq', 'night').keyA, null)
})

test('groups and coverage are honest about gaps', () => {
  const report = rhymeGroupsOf('night light heart love above')
  assert.deepEqual(report.groups.map((group) => group.key).sort(), ['AH1 V', 'AY1 T', 'AA1 R T'].sort())
  const cover = coverage('night zzzzq')
  assert.equal(cover.words, 2)
  assert.equal(cover.hit, 1)
  assert.ok(cover.ratio < 1)
})

test('the rhyme module exposes the phoneme path', () => {
  assert.equal(dictionaryRhymeKey('night'), rhymeKeyOf('night'))
  assert.equal(phonemeRhyme('night', 'light').kind, 'perfect')
  assert.equal(phonemeRhyme('zzzzq', 'night'), null)
})
