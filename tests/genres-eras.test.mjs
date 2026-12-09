import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { renderCompositionAudio } from '../lib/render.js'
import { analyzeAudio } from '../lib/analyze-audio.js'
import { applyEraCharacter } from '../lib/era-master.js'
import { ERAS } from '../lib/library/eras.js'
import { GENRES, findGenreStrict } from '../lib/presets.js'
import { genreDetail, genreEraMatrix, genreLibraryList } from '../lib/library/index.js'
import { applyPlan } from '../lib/store.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

test('the genre library has eighteen entries with aliases and era hints', () => {
  assert.ok(GENRES.length >= 18, 'genres: ' + GENRES.length)
  const extras = ['disco-funk', 'shoegaze', 'ambient', 'orchestral', 'gospel', 'children']
  for (const id of extras) {
    const genre = findGenreStrict(id)
    assert.ok(genre !== null, 'missing genre ' + id)
    assert.ok(genre.aliases.length > 0, id + ' needs aliases')
    assert.ok(Array.isArray(genre.eras) && genre.eras.length > 0, id + ' needs era hints')
  }
  // Aliases resolve to the canonical id, and unknown values do not silently become pop.
  assert.equal(findGenreStrict('迪斯科').id, 'disco-funk')
  assert.equal(findGenreStrict('choir').id, 'gospel')
  assert.equal(findGenreStrict('nope-nope'), null)
})

test('the library action exposes genres and the era matrix', () => {
  const list = genreLibraryList()
  assert.equal(list.count, GENRES.length)
  assert.ok(list.aliases >= 60, 'aliases: ' + list.aliases)
  const detail = genreDetail('gospel')
  assert.equal(detail.ok, true)
  assert.equal(detail.genre.style, 'gospel-choir')
  const matrix = genreEraMatrix('ambient')
  assert.equal(matrix.ok, true)
  assert.ok(matrix.recommended.length > 0)
  assert.equal(genreDetail('nope').ok, false)
})

test('era character measurably changes the buffer', () => {
  const length = 22050
  const build = () => {
    const left = new Float32Array(length)
    const right = new Float32Array(length)
    for (let index = 0; index < length; index += 1) {
      left[index] = Math.sin((2 * Math.PI * 220 * index) / 44100) * 0.5
      right[index] = left[index] * 0.8
    }
    return { left, right }
  }
  const tape = build()
  const modern = build()
  const tapeResult = applyEraCharacter(tape, ERAS['1970s'].recording, 44100)
  const modernResult = applyEraCharacter(modern, ERAS['2020s'].recording, 44100)
  assert.equal(tapeResult.ok, true)
  assert.ok(tapeResult.applied.some((entry) => entry.includes('saturate')))
  assert.ok(modernResult.applied.some((entry) => entry.includes('brickwall')))
  assert.ok(tapeResult.peakAfter > 0.1, 'tape buffer must not be silent: ' + tapeResult.peakAfter)
  assert.ok(modernResult.crestAfter !== tapeResult.crestAfter, 'crest must differ between eras')

  const mono = applyEraCharacter(build(), { ...ERAS['1950s'].recording, mono: true }, 44100)
  assert.equal(mono.ok, true)
  assert.ok(mono.applied.includes('mono'))
  assert.equal(applyEraCharacter(null, ERAS['1970s'].recording, 44100).ok, false)
})

test('rendering the same composition in two eras gives different measurements', () => {
  const plan = buildPlan({ title: 'Era AB', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }] })
  const composition = compose({ plan })
  const dirA = mkdtempSync(join(tmpdir(), 'era-a-'))
  const dirB = mkdtempSync(join(tmpdir(), 'era-b-'))
  try {
    const old = renderCompositionAudio(composition, dirA, { era: '1970s' })
    const modern = renderCompositionAudio(composition, dirB, { era: '2020s' })
    assert.equal(old.ok, true, old.error)
    assert.equal(modern.ok, true, modern.error)
    assert.equal(old.mix.era, '1970s')
    assert.equal(modern.mix.era, '2020s')
    assert.ok(old.mix.eraApplied.length > 0)
    assert.notDeepEqual(old.mix.eraApplied, modern.mix.eraApplied)

    const a = analyzeAudio(old.mix.path, { seconds: 15 })
    const b = analyzeAudio(modern.mix.path, { seconds: 15 })
    assert.equal(a.ok, true, a.error)
    assert.equal(b.ok, true, b.error)
    // The tape era must carry a higher noise floor and more dynamics than the brickwalled one.
    assert.ok(a.noiseFloorDb > b.noiseFloorDb, 'noise floor 1970s ' + a.noiseFloorDb + ' vs 2020s ' + b.noiseFloorDb)
    assert.ok(Math.abs(a.crestDb - b.crestDb) > 0.5, 'crest must differ: ' + a.crestDb + ' vs ' + b.crestDb)
  } finally {
    rmSync(dirA, { recursive: true, force: true })
    rmSync(dirB, { recursive: true, force: true })
  }
})

test('prosody reports lyric-style advice and warns when the line width is off', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lyric-advice-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Advice', genre: 'pop', structure: [{ kind: 'verse', bars: 4 }] }))
    const report = await runOperation(ctx, 'prosody', {
      projectPath: dir,
      slug: 'advice',
      lyrics: 'walking down the avenue at midnight\nthinking about the things we never said',
      lyricStyle: 'children-rhyme',
    })
    assert.equal(report.ok, true, report.error)
    assert.ok(report.lyricAdvice !== null && report.lyricAdvice !== undefined, 'lyricAdvice must be present')
    assert.equal(report.lyricAdvice.style, 'children-rhyme')
    assert.ok(Array.isArray(report.lyricAdvice.lineChars))
    assert.ok(report.lyricAdvice.rhymeScheme !== null)
    // Children's rhyme wants 4–8 characters per line; these lines are far longer.
    assert.equal(report.lyricAdvice.inBand, false)
    assert.match(report.lyricAdvice.warning, /超出/)

    const fine = await runOperation(ctx, 'prosody', {
      projectPath: dir,
      slug: 'advice',
      lyrics: 'walking down the avenue at midnight\nthinking about the things we never said',
    })
    assert.equal(fine.ok, true)
    assert.equal(fine.lyricAdvice, undefined, 'no style requested means no advice block')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
