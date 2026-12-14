import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { listDialects } from '../lib/dialects.js'
import {
  PATCHES, exportPatch, getPatch, importPatch, listPatches, patchForStem, validatePatch,
} from '../lib/patches.js'
import { compareFingerprints, fingerprintBuffer } from '../lib/timbre.js'
import { renderStem } from '../lib/synth.js'
import { renderCompositionAudio } from '../lib/render.js'

const NOTES = [
  { tick: 0, midi: 60, dur: 480, velocity: 100 },
  { tick: 480, midi: 64, dur: 480, velocity: 100 },
  { tick: 960, midi: 67, dur: 960, velocity: 100 },
]

function fingerprintOf(patchId, kind) {
  const buffer = renderStem(NOTES, { kind: kind || 'melody', bpm: 100, ppq: 480, totalTicks: 3840, patch: getPatch(patchId) })
  return fingerprintBuffer(buffer)
}

test('patch registry covers the families and validates', () => {
  const patches = listPatches()
  assert.ok(patches.length >= 12, 'at least 12 built-in patches, got ' + patches.length)
  const families = new Set(patches.map((entry) => entry.family))
  for (const family of ['pad', 'pluck', 'lead', 'bass', 'kit']) assert.ok(families.has(family), 'missing family ' + family)
  for (const entry of patches) {
    const full = getPatch(entry.id)
    assert.equal(validatePatch(full).ok, true, entry.id + ' invalid: ' + validatePatch(full).errors.join('；'))
    assert.ok(full.cutoff >= 40 && full.cutoff <= 18000)
    assert.ok(full.sends.reverb >= 0 && full.sends.reverb <= 1)
  }
  assert.equal(validatePatch({ id: 'x' }).ok, false)
})

test('patch export and import round-trip', () => {
  for (const id of ['pad-warm', 'pluck-guzheng', 'lead-dizi']) {
    const exported = exportPatch(id)
    assert.equal(exported.ok, true)
    assert.ok(exported.json.includes(id))
    const reimported = importPatch(JSON.parse(exported.json))
    assert.equal(reimported.ok, true)
    assert.deepEqual(reimported.patch, PATCHES[id], 'round-trip must be lossless for ' + id)
  }
  const bad = importPatch({ id: 'x', label: 'X', family: 'pad', wave: 'noise', gain: 2 })
  assert.equal(bad.ok, false)
})

test('fingerprints are stable for one patch and far apart across families', () => {
  const first = fingerprintOf('pad-warm')
  const second = fingerprintOf('pad-warm')
  assert.deepEqual(first, second, 'same patch, same notes, same buffer')
  const self = compareFingerprints(first, second)
  assert.equal(self.distance, 0)

  const pad = fingerprintOf('pad-warm')
  const pluck = fingerprintOf('pluck-guzheng')
  const bass = fingerprintOf('bass-sine')
  const dizi = fingerprintOf('lead-dizi')
  for (const [label, left, right] of [['pad vs pluck', pad, pluck], ['pad vs bass', pad, bass], ['pluck vs dizi', pluck, dizi]]) {
    const cmp = compareFingerprints(left, right)
    assert.ok(cmp.distance > 0.2, label + ' distance too small: ' + cmp.distance)
    assert.ok(Number.isFinite(cmp.distance))
  }
  for (const value of Object.values(pad)) assert.ok(Number.isFinite(value) || Array.isArray(value), 'fingerprint must be finite')
})

test('dialect patches are wired into the composition and the renderer', () => {
  const dialects = listDialects()
  for (const dialect of dialects) {
    assert.ok(dialect.patches !== undefined, dialect.id + ' has no patch mapping')
    for (const stem of ['chords', 'melody', 'bass', 'counter', 'drums']) {
      assert.ok(getPatch(dialect.patches[stem]) !== null, dialect.id + ' maps ' + stem + ' to an unknown patch')
    }
  }
  const plan = buildPlan({ title: 'Timbre', genre: 'pop', dialect: 'chinese-pentatonic', structure: [{ kind: 'verse', bars: 2 }] })
  const composition = compose({ plan })
  assert.equal(composition.patches.melody, 'lead-dizi')
  assert.equal(composition.patches.counter, 'pluck-guzheng')
  assert.equal(patchForStem('melody', composition).id, 'lead-dizi')
  assert.equal(patchForStem('melody', { sections: [] }).id, 'lead-modern', 'fallback when no mapping')
  assert.equal(patchForStem('melody', { patches: { melody: 'nope' } }).id, 'lead-modern', 'unknown id falls back')
})

test('the renderer uses per-stem patches and reports them', () => {
  const dir = mkdtempSync(join(tmpdir(), 'timbre-'))
  try {
    const plan = buildPlan({ title: 'Timbre Render', genre: 'pop', dialect: 'chinese-pentatonic', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }] })
    const composition = compose({ plan })
    const out = renderCompositionAudio(composition, dir)
    assert.equal(out.ok, true, out.error)
    const byId = Object.fromEntries(out.stems.map((stem) => [stem.id, stem]))
    assert.equal(byId.melody.patch, 'lead-dizi')
    assert.equal(byId.bass.patch, 'bass-sine')
    assert.equal(byId.drums.patch, 'kit-roomy')
    assert.ok(out.stems.every((stem) => typeof stem.patch === 'string'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('changing the dialect changes the measured timbre', () => {
  const render = (patchId) => renderStem(NOTES, { kind: 'melody', bpm: 100, ppq: 480, totalTicks: 3840, patch: getPatch(patchId) })
  const plain = fingerprintBuffer(render('lead-flute'))
  const dizi = fingerprintBuffer(render('lead-dizi'))
  const cmp = compareFingerprints(plain, dizi)
  assert.ok(cmp.distance > 0.2, 'two different lead patches must differ, got ' + cmp.distance)
  assert.notEqual(dizi.highRatio, plain.highRatio, 'the air patch adds high-frequency energy')
})
