import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { applyPlan } from '../lib/store.js'
import { GRAMMAR, checkGrammar, grammarFor, grammarWeight } from '../lib/grammar.js'
import { checkCulture } from '../lib/culture.js'
import { DIALECT_PROGRAMS, recommendPrograms, soundfontAdvice } from '../lib/soundfont.js'
import { countKoreanSyllables, countLine, countMora, countSpanishSyllables, spanishStress } from '../lib/langs.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

test('every dialect family has a grammar entry', () => {
  const ids = ['chinese-pentatonic', 'japanese-hirajoshi', 'maqam-rast', 'indian-bhairav', 'indonesian-slendro', 'west-african-kora', 'bossa-nova']
  for (const id of ids) {
    const grammar = grammarFor(id)
    assert.ok(Number.isInteger(grammar.vadi), id + ' missing vadi')
    assert.ok(Number.isInteger(grammar.samvadi), id + ' missing samvadi')
    assert.ok(Array.isArray(grammar.avoid))
    assert.ok(Array.isArray(grammar.landing) && grammar.landing.length >= 2)
  }
  assert.equal(grammarFor('does-not-exist').vadi, 0, 'unknown dialect gets a neutral grammar')
  assert.ok(grammarWeight(0, grammarFor('indian-bhairav')) === 1 || grammarWeight(8, grammarFor('indian-bhairav')) > 1)
  assert.ok(grammarWeight(8, grammarFor('indian-bhairav')) > grammarWeight(2, grammarFor('indian-bhairav')), 'vadi weighs more than a neutral degree')
})

test('grammar check flags a melody that ignores the dialect', () => {
  const grammar = grammarFor('indian-bhairav')  // vadi 8, samvadi 1, avoid 2/4
  const bad = []
  for (let index = 0; index < 16; index += 1) bad.push({ tick: index * 480, midi: 60 + (index % 2 === 0 ? 2 : 4) })  // only the avoided degrees
  const report = checkGrammar({ melody: bad, tonicPc: 0, grammar })
  assert.equal(report.ok, true)
  assert.ok(report.violations.some((entry) => entry.ruleId === 'grammar/vadi'))
  assert.ok(report.violations.some((entry) => entry.ruleId === 'grammar/avoid'))

  const good = []
  for (let index = 0; index < 16; index += 1) good.push({ tick: index * 480, midi: 60 + (index % 3 === 0 ? 8 : (index % 3 === 1 ? 1 : 0)) })
  const ok = checkGrammar({ melody: good, tonicPc: 0, grammar })
  assert.ok(ok.score > report.score, 'a grammar-respecting line must score higher')
  assert.equal(checkGrammar({ melody: bad.slice(0, 2), tonicPc: 0, grammar }).ok, false, 'short melodies are rejected')
})

test('compose writes melodies that pass their own grammar', () => {
  const plan = buildPlan({ title: 'Grammar', genre: 'pop', dialect: 'chinese-pentatonic', structure: [{ kind: 'verse', bars: 4 }] })
  const composition = compose({ plan })
  const melody = composition.sections.flatMap((section) => section.melody || [])
  const report = checkGrammar({ melody, tonicPc: composition.key.tonicPc, grammar: grammarFor('chinese-pentatonic') })
  assert.equal(report.ok, true)
  assert.ok(report.violations.length <= 2, 'generated melody should mostly respect the grammar, got ' + report.violations.length)
})

test('culture check flags clichés and emits a disclaimer', () => {
  const cliche = checkCulture({ dialectId: 'chinese-pentatonic', genreId: 'house', promptTags: 'exotic oriental', instruments: ['dizi flute'] })
  assert.ok(cliche.score < 100)
  assert.ok(cliche.findings.some((entry) => entry.ruleId === 'culture/exotic-label'))
  assert.match(cliche.disclaimer, /近似/)

  const clean = checkCulture({ dialectId: 'chinese-pentatonic', genreId: 'indie-folk', promptTags: 'guzheng, dizi', instruments: ['guzheng', 'dizi', 'pipa'] })
  assert.ok(clean.score > cliche.score, 'specific instruments beat generic labels')
  assert.equal(checkCulture({ dialectId: 'pop', genreId: 'pop' }).level, 'none')
})

test('soundfont recommendations follow the dialect', () => {
  const rast = recommendPrograms('maqam-rast')
  assert.ok(rast.length === 5)
  assert.ok(rast.every((entry) => Number.isInteger(entry.program) && entry.program >= 0 && entry.program <= 127))
  const rastMelody = rast.find((entry) => entry.stem === 'melody')
  assert.equal(rastMelody.program, DIALECT_PROGRAMS['maqam-rast'].melody)
  const text = soundfontAdvice({ dialectId: 'maqam-rast', probe: { fluidsynthReady: false, fluidsynth: { hint: '未安装' } } })
  assert.match(text, /回退到内置合成器/)
  assert.match(soundfontAdvice({ dialectId: 'maqam-rast', probe: { fluidsynthReady: true, soundfont: 'x.sf2' } }), /已就绪/)
})

test('multi-language counting: mora, Spanish syllables, Korean blocks', () => {
  assert.equal(countMora('きょう'), 2, 'きょ + う')
  assert.equal(countMora('がっこう'), 4, 'が + っ + こ + う')
  assert.equal(countMora('とうきょう'), 4)
  assert.equal(countSpanishSyllables('canción'), 2)
  assert.equal(countSpanishSyllables('corazón'), 3)
  const stress = spanishStress('corazón')
  assert.ok(stress.syllables === 3)
  assert.ok(stress.stress !== null)
  assert.equal(countKoreanSyllables('사랑해'), 3)
  const ja = countLine('きょうは いい てんき', 'ja')
  assert.equal(ja.unit, 'mora')
  assert.ok(ja.mora > 0)
})

test('the dialect action serves grammar, culture and soundfont', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wave6c-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Wave 6C', genre: 'pop', dialect: 'indian-bhairav', structure: [{ kind: 'verse', bars: 4 }] }))
    const grammar = await runOperation(ctx, 'dialect', { projectPath: dir, slug: 'wave-6c', topic: 'grammar' })
    assert.equal(grammar.ok, true, grammar.error)
    assert.ok(typeof grammar.score === 'number')
    const culture = await runOperation(ctx, 'dialect', { projectPath: dir, slug: 'wave-6c', topic: 'culture' })
    assert.equal(culture.ok, true)
    assert.ok(culture.culture.disclaimer.length > 0)
    const soundfont = await runOperation(ctx, 'dialect', { projectPath: dir, slug: 'wave-6c', topic: 'soundfont' })
    assert.equal(soundfont.ok, true)
    assert.match(soundfont.recommendations, /GM program/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
