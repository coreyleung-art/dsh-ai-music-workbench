import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { getPatch } from '../lib/patches.js'
import { STYLES, STYLE_IDS, STYLE_TRAITS, findStyle, styleDistance, styleSummary } from '../lib/library/styles.js'
import { ERAS, ERA_IDS, eraStyleCompatibility, findEra } from '../lib/library/eras.js'
import { LYRIC_STYLES, LYRIC_STYLE_IDS, LYRIC_ERAS, LYRIC_ERA_IDS, LYRIC_GENRES, FORMS, RHYME_SCHEMES, IMAGERY_BANKS, clicheCheck, imageryFor, lyricProfile } from '../lib/library/lyric.js'
import { applyCompositionStyle, checkConsistency, libraryOverview, validateLibrary } from '../lib/library/index.js'
import { GENRES } from '../lib/presets.js'
import { genreEraHints } from '../lib/library/index.js'

test('the style library has at least sixteen styles with complete fields', () => {
  assert.ok(STYLE_IDS.length >= 16, 'styles: ' + STYLE_IDS.length)
  for (const id of STYLE_IDS) {
    const entry = STYLES[id]
    assert.equal(entry.id, id, 'id mismatch for ' + id)
    assert.ok(typeof entry.label === 'string' && entry.label.length > 0)
    assert.ok(typeof entry.family === 'string')
    for (const trait of STYLE_TRAITS) {
      const value = Number(entry.traits[trait])
      assert.ok(Number.isFinite(value) && value >= 0 && value <= 1, id + '.' + trait + ' = ' + value)
    }
    assert.ok(Array.isArray(entry.bpm) && entry.bpm[0] < entry.bpm[1], id + ' bpm band')
    for (const stem of ['chords', 'melody', 'bass', 'counter', 'drums']) {
      assert.ok(getPatch(entry.patches[stem]) !== null, id + ' maps ' + stem + ' to a missing patch: ' + entry.patches[stem])
    }
    assert.ok(Array.isArray(entry.promptTags) && entry.promptTags.length >= 2, id + ' needs prompt tags')
    assert.ok(Array.isArray(entry.avoid), id + ' needs avoid list')
    assert.ok(entry.arrangement.layers >= 2 && entry.arrangement.layers <= 8, id + ' layer count')
  }
})

test('style ids and labels are unique', () => {
  const labels = new Set()
  for (const entry of Object.values(STYLES)) {
    assert.equal(labels.has(entry.label), false, 'duplicate label: ' + entry.label)
    labels.add(entry.label)
  }
  assert.equal(new Set(STYLE_IDS).size, STYLE_IDS.length)
})

test('the era library covers the decades and stays coherent', () => {
  assert.ok(ERA_IDS.length >= 8, 'eras: ' + ERA_IDS.length)
  for (const id of ERA_IDS) {
    const entry = ERAS[id]
    assert.ok(Array.isArray(entry.range) && entry.range[1] - entry.range[0] === 9, id + ' must span one decade')
    const recording = entry.recording
    for (const field of ['tape', 'hiss', 'brickwall', 'gatedReverb', 'dry', 'saturation']) {
      const value = Number(recording[field])
      assert.ok(Number.isFinite(value) && value >= 0 && value <= 1, id + '.recording.' + field + ' = ' + value)
    }
    assert.ok(Array.isArray(entry.instruments) && entry.instruments.length >= 3)
    assert.ok(Array.isArray(entry.lyricThemes) && entry.lyricThemes.length >= 3)
    assert.ok(Array.isArray(entry.tempoBand) && entry.tempoBand[0] < entry.tempoBand[1])
  }
  // The decade order must be monotone.
  const years = ERA_IDS.map((id) => ERAS[id].range[0])
  for (let index = 1; index < years.length; index += 1) assert.ok(years[index] > years[index - 1], 'eras must be ordered')
})

test('finding a style or era by text works', () => {
  assert.equal(findStyle('piano-ballad').id, 'piano-ballad')
  assert.equal(findStyle('钢琴叙事').id, 'piano-ballad')
  assert.equal(findStyle('city pop').id, 'city-night-synth')
  assert.equal(findStyle('完全不存在的风格'), null)
  assert.equal(findEra('1980s').id, '1980s')
  assert.equal(findEra('1985').id, '1980s')
  assert.equal(findEra('1999').id, '1990s')
  assert.equal(findEra(''), null)
})

test('era and style compatibility catches technical clashes', () => {
  const era50s = findEra('1950s')
  const trap = findStyle('trap-dark')
  const bad = eraStyleCompatibility(trap, era50s)
  assert.equal(bad.ok, true)
  assert.ok(bad.clashes.length > 0, 'trap in the 1950s must clash')
  const good = eraStyleCompatibility(findStyle('retro-soul'), findEra('1970s'))
  assert.equal(good.level === 'conflicting', false)
  assert.equal(eraStyleCompatibility(null, era50s).ok, false)
})

test('style summaries stay lightweight and distance is symmetric', () => {
  const summary = styleSummary()
  assert.equal(summary.length, STYLE_IDS.length)
  for (const entry of summary) {
    assert.ok(entry.traits !== undefined && entry.patches !== undefined)
    assert.equal(entry.promptTags, undefined, 'summary must not carry the heavy fields')
  }
  const left = findStyle('jazz-lounge')
  const right = findStyle('folk-story')
  assert.equal(styleDistance(left, right), styleDistance(right, left))
  assert.equal(styleDistance(left, left), 0)
})

test('the lyric libraries are complete and self-consistent', () => {
  assert.ok(LYRIC_STYLE_IDS.length >= 10, 'lyric styles: ' + LYRIC_STYLE_IDS.length)
  for (const id of LYRIC_STYLE_IDS) {
    const entry = LYRIC_STYLES[id]
    assert.ok(Array.isArray(entry.lineChars) && entry.lineChars[0] < entry.lineChars[1], id + ' line width')
    assert.ok(entry.rhymeDensity >= 0 && entry.rhymeDensity <= 1, id + ' rhyme density')
    assert.ok(entry.imageryDensity >= 0 && entry.imageryDensity <= 1, id + ' imagery density')
    assert.ok(Array.isArray(entry.do) && entry.do.length > 0, id + ' needs do')
    assert.ok(Array.isArray(entry.avoid) && entry.avoid.length > 0, id + ' needs avoid')
    for (const bank of Object.keys(entry.imagery)) assert.ok(IMAGERY_BANKS[bank] !== undefined, id + ' references unknown bank ' + bank)
  }
  assert.ok(Object.keys(LYRIC_ERAS).length >= 6)
  assert.ok(Object.keys(LYRIC_GENRES).length >= 8)
  assert.ok(Object.keys(FORMS).length >= 6)
  assert.ok(['AABB', 'ABAB', 'ABBA', 'AAAA', 'free'].every((id) => RHYME_SCHEMES[id] !== undefined))
  for (const bank of Object.values(IMAGERY_BANKS)) assert.ok(bank.items.length >= 8, bank.id + ' needs items')
})

test('the library validates cross references', () => {
  const report = validateLibrary()
  assert.equal(report.ok, true, report.problems.join('；'))
  const overview = libraryOverview()
  assert.ok(overview.composition.styles >= 16)
  assert.ok(overview.composition.eras >= 8)
  assert.ok(overview.lyric.styles >= 10)
})

test('applying a style rewrites the patches of a composition', () => {
  const plan = buildPlan({ title: 'Style Test', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] })
  const composition = compose({ plan })
  const applied = applyCompositionStyle(composition, 'jazz-lounge')
  assert.equal(applied.ok, true, applied.error)
  assert.equal(applied.style.id, 'jazz-lounge')
  assert.deepEqual(applied.composition.patches, applied.patches)
  const target = STYLES['jazz-lounge'].patches
  assert.equal(applied.patches.melody, target.melody)
  assert.equal(applied.articulation, 'grace')
  assert.equal(applyCompositionStyle(composition, 'nope').ok, false)
  assert.equal(applyCompositionStyle(null, 'jazz-lounge').ok, false)
})

test('compose accepts a style and reports it', () => {
  const plan = buildPlan({ title: 'Style Compose', genre: 'pop', structure: [{ kind: 'chorus', bars: 2 }] })
  const composed = compose({ plan, style: 'industrial-rock' })
  assert.equal(composed.style, 'industrial-rock')
  assert.equal(composed.patches.chords, STYLES['industrial-rock'].patches.chords)
  assert.ok(composed.warnings.some((entry) => entry.ruleId === 'compose/style'))
})

test('consistency checking catches era clashes, clichés and unknown ids', () => {
  const clash = checkConsistency({ style: 'trap-dark', era: '1950s' })
  assert.equal(clash.level, 'conflicting')
  assert.ok(clash.findings.some((entry) => entry.ruleId === 'era/style-clash'))
  const clean = checkConsistency({ style: 'retro-soul', era: '1970s' })
  assert.equal(clean.level, 'clean')
  const unknown = checkConsistency({ style: 'does-not-exist' })
  assert.ok(unknown.findings.some((entry) => entry.ruleId === 'check/unknown-style'))
  const withText = checkConsistency({ style: 'retro-soul', text: '你的璀璨是我灵魂深处的永恒' })
  assert.ok(withText.findings.some((entry) => entry.ruleId === 'check/cliche'))
})

test('cliché detection hits and stays quiet on clean text', () => {
  const dirty = clicheCheck('璀璨 永恒 灵魂深处')
  assert.ok(dirty.count >= 3)
  assert.notEqual(dirty.level, 'clean')
  const clean = clicheCheck('三月的站台上，我把车票折成纸飞机')
  assert.equal(clean.level, 'clean')
  assert.equal(clean.count, 0)
  assert.equal(clicheCheck('').ok, true)
})

test('lyric profiles and imagery follow the style', () => {
  const profile = lyricProfile('classical-chinese', 'hk-80s')
  assert.equal(profile.ok, true)
  assert.equal(profile.rhymeScheme, 'AABB', 'high rhyme density maps to AABB')
  assert.ok(profile.lineChars[0] < profile.lineChars[1])
  const urban = imageryFor('urban-monologue', 3)
  assert.equal(urban.ok, true)
  assert.equal(urban.banks[0].bank, 'city')
  assert.ok(urban.banks[0].items.length === 3)
  assert.equal(lyricProfile('nope').ok, false)
})

test('the genre library reaches eighteen with aliases and era hints', () => {
  assert.ok(GENRES.length >= 18, 'genres: ' + GENRES.length)
  for (const genre of GENRES) {
    assert.ok(Array.isArray(genre.aliases) && genre.aliases.length > 0, genre.id + ' needs aliases')
    assert.ok(Array.isArray(genre.bpm) && genre.bpm[0] < genre.bpm[1], genre.id + ' bpm band')
    assert.ok(typeof genre.vocal === 'string' && genre.vocal.length > 0, genre.id + ' needs a vocal descriptor')
  }
  const hint = genreEraHints('gospel')
  assert.equal(hint.ok, true)
  assert.ok(hint.eras.length > 0)
  assert.equal(genreEraHints('nope').ok, false)
})
