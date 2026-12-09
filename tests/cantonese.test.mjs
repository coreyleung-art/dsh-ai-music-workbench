import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { applyPlan } from '../lib/store.js'
import {
  TONES, checkCantonese, fitMelodyToTones, nucleusOf, parseJyutping, rhymeCompare, rhymeReport,
} from '../lib/cantonese.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

test('nine tones are covered with the right contours', () => {
  assert.equal(Object.keys(TONES).length, 9)
  assert.equal(TONES[1].contour, 'level')
  assert.equal(TONES[2].contour, 'rising')
  assert.equal(TONES[4].contour, 'falling')
  assert.equal(TONES[5].contour, 'rising')
  for (const tone of [7, 8, 9]) assert.equal(TONES[tone].checked, true)
})

test('jyutping parses into initial, final and tone', () => {
  const sam = parseJyutping('sam1')
  assert.equal(sam.ok, true)
  assert.equal(sam.initial, 's')
  assert.equal(sam.final, 'am')
  assert.equal(sam.tone, 1)
  assert.equal(sam.contour, 'level')

  const hoeng = parseJyutping('hoeng1')
  assert.equal(hoeng.final, 'oeng')

  // Checked syllables: written with tone 1/3/6 but behave as 7/8/9 and must stay short.
  const jat = parseJyutping('jat6')
  assert.equal(jat.checked, true)
  assert.equal(jat.tone, 9)
  assert.equal(jat.contour, 'short')

  assert.equal(parseJyutping('sam').ok, false, 'a syllable without a tone digit is rejected')
  assert.equal(parseJyutping('').ok, false)
})

test('rhyme families use finals: perfect, near, none', () => {
  assert.equal(nucleusOf('aam'), 'aa')
  assert.equal(nucleusOf('aang'), 'aa')
  assert.equal(nucleusOf('am'), 'a')
  assert.equal(rhymeCompare('aam', 'aam'), 'perfect')
  assert.equal(rhymeCompare('aan', 'aang'), 'near', 'same nucleus, different coda')
  assert.equal(rhymeCompare('aam', 'aap'), 'near', 'checked coda counts as near')
  assert.equal(rhymeCompare('am', 'aan'), 'none', 'different nucleus is not a rhyme')
  const report = rhymeReport(['saam1', 'saam2', 'saan1', 'saang1'])
  const kinds = report.rhymed.map((entry) => entry.kind)
  assert.deepEqual(kinds, ['near', 'near', 'near', 'perfect'])
})

test('tone-melody contradictions are caught with a reason', () => {
  const syllables = [
    { text: '心', jyutping: 'sam1' },   // level
    { text: '中', jyutping: 'zung1' },  // level
    { text: '有', jyutping: 'jau5' },   // rising
    { text: '個', jyutping: 'go3' },    // level
    { text: '你', jyutping: 'nei5' },   // rising
  ]
  const melody = [
    { tick: 0, midi: 60, dur: 480 },
    { tick: 480, midi: 60, dur: 480 },
    { tick: 960, midi: 55, dur: 480 },  // rising tone going down: violation
    { tick: 1440, midi: 72, dur: 480 }, // level tone leaping: violation
    { tick: 1920, midi: 64, dur: 960 },
  ]
  const report = checkCantonese({ syllables, melody })
  assert.equal(report.ok, true)
  assert.ok(report.violations.length >= 2)
  assert.ok(report.violations.some((entry) => entry.ruleId === 'yue/tone-rising'))
  assert.ok(report.violations.some((entry) => entry.ruleId === 'yue/tone-level'))
  assert.ok(report.score < 100)
  for (const entry of report.violations) {
    assert.ok(entry.expected.length > 0 && entry.actual.length > 0 && entry.fix.length > 0)
  }
})

test('checked tones cannot hold a long note', () => {
  const syllables = [{ text: '一', jyutping: 'jat1' }, { text: '八', jyutping: 'baat3' }]
  const melody = [{ tick: 0, midi: 60, dur: 1920 }, { tick: 1920, midi: 62, dur: 1920 }]
  const report = checkCantonese({ syllables, melody })
  assert.ok(report.violations.some((entry) => entry.ruleId === 'yue/checked-duration'))
})

test('fitting the melody reduces violations by more than half', () => {
  const syllables = [
    { text: '心', jyutping: 'sam1' },
    { text: '中', jyutping: 'zung1' },
    { text: '有', jyutping: 'jau5' },
    { text: '個', jyutping: 'go3' },
    { text: '你', jyutping: 'nei5' },
  ]
  const melody = [
    { tick: 0, midi: 60, dur: 480 },
    { tick: 480, midi: 60, dur: 480 },
    { tick: 960, midi: 55, dur: 480 },
    { tick: 1440, midi: 72, dur: 480 },
    { tick: 1920, midi: 64, dur: 960 },
  ]
  const pool = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72]
  const before = checkCantonese({ syllables, melody })
  const fitted = fitMelodyToTones({ syllables, melody, pool })
  const after = checkCantonese({ syllables, melody: fitted.melody })
  assert.ok(fitted.changed > 0, 'something must move')
  assert.ok(after.violations.length <= before.violations.length / 2, 'violations ' + before.violations.length + ' → ' + after.violations.length)
  assert.ok(after.score >= before.score)
})

test('cantonese action serves parse, rhyme, check and fit', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yue-'))
  try {
    const parse = await runOperation(ctx, 'cantonese', { topic: 'parse', jyutping: ['sam1', 'hoeng1', 'gong2'] })
    assert.equal(parse.ok, true)
    assert.equal(parse.syllables.length, 3)
    assert.equal(parse.syllables[1].final, 'oeng')

    const rhyme = await runOperation(ctx, 'cantonese', { topic: 'rhyme', jyutping: ['saam1', 'saang1'] })
    assert.equal(rhyme.ok, true)
    assert.ok(rhyme.rhymed.length === 2)

    applyPlan(dir, buildPlan({ title: 'Yue', genre: 'pop', structure: [{ kind: 'verse', bars: 4 }] }))
    const check = await runOperation(ctx, 'cantonese', { projectPath: dir, slug: 'yue', topic: 'check', jyutping: ['sam1', 'zung1', 'jau5', 'go3'] })
    assert.equal(check.ok, true, check.error)
    assert.ok(typeof check.cantonese.score === 'number')
    assert.ok(Array.isArray(check.cantonese.violations))

    const fit = await runOperation(ctx, 'cantonese', { projectPath: dir, slug: 'yue', topic: 'fit', jyutping: ['sam1', 'zung1', 'jau5', 'go3'] })
    assert.equal(fit.ok, true, fit.error)
    assert.ok(fit.after.score >= fit.before.score)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
