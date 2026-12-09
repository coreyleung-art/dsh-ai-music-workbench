import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { renderCompositionAudio } from '../lib/render.js'
import { getPatch } from '../lib/patches.js'
import { renderStem } from '../lib/synth.js'
import { fingerprintBuffer } from '../lib/timbre.js'
import { buildPatchTable, describeTrack, featuresToTraits, inferTraits, matchEras, matchPatches, matchStyles } from '../lib/reverse.js'
import { analyzeAudio } from '../lib/analyze-audio.js'
import { reverseLyrics } from '../lib/reverse.js'
import { STYLES } from '../lib/library/styles.js'

const NOTES = [60, 64, 67, 72, 67, 64].map((midi, index) => ({ tick: index * 480, midi, dur: 420, velocity: 96 }))

function kindFor(patch) {
  return patch.family === 'bass' ? 'bass' : patch.family === 'pluck' ? 'counter' : patch.family === 'kit' ? 'drums' : 'melody'
}

test('the patch reference table covers every patch and is cached', () => {
  const first = buildPatchTable()
  const second = buildPatchTable()
  assert.equal(first.length, 15)
  assert.equal(first, second, 'the table must be cached')
  for (const row of first) assert.ok(Number.isFinite(row.fingerprint.centroidHz))
})

test('round trip: a rendered patch is identified as top-1', () => {
  const ids = ['pad-dark', 'pluck-guzheng', 'lead-dizi', 'bass-sine', 'kit-tight']
  let hits = 0
  for (const id of ids) {
    const patch = getPatch(id)
    const buffer = renderStem(NOTES, { kind: kindFor(patch), bpm: 100, ppq: 480, totalTicks: 2880, patch })
    const result = matchPatches(fingerprintBuffer(buffer), 3)
    assert.equal(result.ok, true)
    if (result.best.id === id) hits += 1
    assert.ok(result.matches.some((entry) => entry.id === id), id + ' must appear in the top 3')
  }
  assert.equal(hits, ids.length, 'top-1 accuracy: ' + hits + '/' + ids.length)
})

test('traits are inferred from fingerprints in the right direction', () => {
  const bright = inferTraits({ centroidHz: 8000, bandwidthHz: 6000, attackMs: 200, hnrDb: 1, highRatio: 0.8 })
  const dark = inferTraits({ centroidHz: 300, bandwidthHz: 200, attackMs: 1500, hnrDb: 5, highRatio: 0.05 })
  assert.ok(bright.brightness > dark.brightness, 'bright patch must read brighter')
  assert.ok(dark.warmth > bright.warmth, 'dark patch must read warmer')
  for (const value of Object.values(bright)) assert.ok(value >= 0 && value <= 1)
})

test('audio features map to a style ranking', () => {
  const features = {
    tempo: { bpm: 118 }, onsetDensity: 4.2, crestDb: 9,
    noiseFloorDb: -58, mono: false,
    fingerprint: { centroidHz: 3200, bandwidthHz: 2400, attackMs: 120, hnrDb: 2, highRatio: 0.45 },
  }
  const traits = featuresToTraits(features)
  assert.ok(traits.density > 0.5)
  const matched = matchStyles(traits, 3)
  assert.equal(matched.matches.length, 3)
  for (const entry of matched.matches) assert.ok(STYLES[entry.id] !== undefined)
  const eras = matchEras(features, 2)
  assert.equal(eras.matches.length, 2)
  assert.ok(typeof eras.evidence.noiseFloorDb === 'number')
})

test('describeTrack produces a prompt with the matched parts', () => {
  const features = {
    tempo: { bpm: 96 }, onsetDensity: 2, crestDb: 14, noiseFloorDb: -70, mono: false,
    key: { tonic: 'A', mode: 'minor' },
    fingerprint: { centroidHz: 1500, bandwidthHz: 1200, attackMs: 400, hnrDb: 3, highRatio: 0.2 },
  }
  const traits = featuresToTraits(features)
  const description = describeTrack({
    features,
    styleMatch: matchStyles(traits, 3),
    eraMatch: matchEras(features, 2),
    patchMatch: matchPatches(features.fingerprint, 3),
  })
  assert.equal(description.ok, true)
  assert.match(description.prompt, /96 BPM/)
  assert.match(description.prompt, /A minor/)
  assert.ok(description.parts.style !== null && description.parts.era !== null)
  assert.match(description.note, /统计推断/)
})

test('a rendered file is analysed end to end', () => {
  const dir = mkdtempSync(join(tmpdir(), 'reverse-'))
  try {
    const plan = buildPlan({ title: 'Reverse', genre: 'pop', style: 'jazz-lounge', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }] })
    const composition = compose({ plan })
    const rendered = renderCompositionAudio(composition, dir)
    assert.equal(rendered.ok, true, rendered.error)
    const mixPath = rendered.stems.length > 0 ? rendered.stems[0].path : null
    const features = analyzeAudio(mixPath, { seconds: 10 })
    assert.equal(features.ok, true, features.error)
    assert.ok(features.seconds > 0)
    assert.ok(features.fingerprint.centroidHz > 0)
    assert.ok(typeof features.crestDb === 'number')
    const traits = featuresToTraits(features)
    assert.ok(matchStyles(traits, 3).matches.length === 3)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})


test('lyric style is inferred from the text', () => {
  const narrative = reverseLyrics('三月的站台我把车票折成纸飞机\n你说风会把我们带到南方\n行李箱很轻只有一件旧外套\n站台的灯一盏一盏灭掉')
  assert.equal(narrative.ok, true)
  assert.ok(narrative.matches.length === 3)
  assert.ok(narrative.evidence.averageWidth > 5)
  assert.equal(narrative.evidence.pov, 'first')
  assert.ok(narrative.confidence > 0.3)

  const empty = reverseLyrics('')
  assert.equal(empty.ok, false)

  // 古典文本：行宽与韵密度是硬证据。意象库偏现代，风格判定可能仍落到口语——这一点写清楚，不粉饰。
  const classical = reverseLyrics('月上柳梢头\n人约黄昏后\n去年元夜时\n花市灯如昼')
  assert.equal(classical.ok, true)
  assert.ok(classical.evidence.averageWidth <= 6, 'classical lines are short: ' + classical.evidence.averageWidth)
  assert.ok(classical.evidence.rhymeDensity > 0, 'a classical quatrain rhymes: ' + classical.evidence.rhymeDensity)
})
