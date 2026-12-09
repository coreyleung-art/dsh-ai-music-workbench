import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { applyPlan } from '../lib/store.js'
import { GM_PROGRAMS, gmPlan, programFor, renderEngineReport } from '../lib/gm.js'
import { automix, LIMITS, TARGETS } from '../lib/automix.js'
import { renderCompositionAudio, renderFluidSynthAudio } from '../lib/render.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

test('gm mapping covers the stems and respects overrides', () => {
  assert.equal(programFor('chords').program, GM_PROGRAMS.chords.program)
  assert.equal(programFor('drums').channel, 9)
  assert.equal(programFor('melody', { melody: { program: 81, name: 'Lead', channel: 3 } }).program, 81)
  const composition = compose({ plan: buildPlan({ title: 'GM', genre: 'pop' }) })
  const plan = gmPlan(composition)
  const stems = plan.map((entry) => entry.stem)
  assert.ok(stems.includes('chords') && stems.includes('bass') && stems.includes('melody') && stems.includes('drums'))
  assert.ok(plan.every((entry) => Number.isInteger(entry.program) && entry.program >= 0 && entry.program <= 127))
  const withCounter = gmPlan(compose({ plan: buildPlan({ title: 'GM2', genre: 'pop' }), counterpoint: true }))
  assert.ok(withCounter.some((entry) => entry.stem === 'counter'), 'the counter stem gets a program too')
})

test('render engine report documents the path that was used', () => {
  const builtin = renderEngineReport({ engine: 'builtin', fallback: '未安装', plan: [{ stem: 'chords', program: 89, name: 'Warm Pad' }] })
  assert.match(builtin, /^render-engine: builtin$/m)
  assert.match(builtin, /fallback: 未安装/)
  assert.match(builtin, /chords\t89\tWarm Pad/)
  const fluid = renderEngineReport({ engine: 'fluidsynth', fluidsynthVersion: '2.3', soundfont: 'x.sf2', plan: [] })
  assert.match(fluid, /^soundfont: x\.sf2$/m)
})

test('fluidsynth falls back to the built-in engine and says why', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'engine-'))
  try {
    const composition = compose({ plan: buildPlan({ title: 'Engine', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }] }) })
    const result = await renderFluidSynthAudio(composition, dir, {})
    assert.equal(result.ok, true)
    assert.ok(['builtin', 'fluidsynth'].includes(result.engine))
    if (result.engine === 'builtin') {
      assert.ok(result.fallback, 'a fallback must explain itself')
      assert.ok(result.gmPlan.length >= 3)
    } else {
      assert.ok(existsSync(join(dir, 'render-engine.txt')))
    }
    assert.ok(existsSync(join(dir, 'mix.wav')))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('band EQ changes the spectrum and stays inside the limits', () => {
  const dir = mkdtempSync(join(tmpdir(), 'eq-'))
  try {
    const composition = compose({ plan: buildPlan({ title: 'EQ', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] }) })
    const flat = renderCompositionAudio(composition, dir, { keepStems: false })
    const eq = renderCompositionAudio(composition, dir, { keepStems: false, eq: { bass: { low: 4, mid: 0, high: -4 } } })
    assert.equal(flat.ok, true)
    assert.equal(eq.ok, true)
    assert.ok(eq.mix.rmsAfter !== flat.mix.rmsAfter || eq.mix.crestAfter !== flat.mix.crestAfter, 'EQ should change the mix')
    assert.ok(Math.abs(eq.mix.crestAfter) < 40)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('automix converges toward the plan within its limits', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'automix-'))
  try {
    const composition = compose({ plan: buildPlan({ title: 'Auto', genre: 'pop', structure: [{ kind: 'verse', bars: 4 }, { kind: 'chorus', bars: 4 }], bpm: 100 }) })
    const report = await automix({ composition, dir, rounds: 3 })
    assert.equal(report.ok, true, report.error)
    assert.ok(report.history.length >= 2, 'at least two rounds of measurement')
    const last = report.history[report.history.length - 1]
    assert.ok(last.worstErrorDb <= 2.5, 'worst balance error after 3 rounds: ' + last.worstErrorDb)
    for (const [, value] of Object.entries(report.gains)) assert.ok(Math.abs(value) <= LIMITS.gainDb)
    for (const [, value] of Object.entries(report.eq)) {
      for (const band of ['low', 'mid', 'high']) assert.ok(Math.abs(value[band]) <= LIMITS.eqDb, band + ' out of range')
    }
    assert.ok(existsSync(join(dir, 'automix.json')))
    const saved = JSON.parse(readFileSync(join(dir, 'automix.json'), 'utf8'))
    assert.equal(saved.converged, report.converged)
    assert.ok(Object.keys(TARGETS).length >= 4)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('automix and render run through the operation table', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wave4-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Wave Four', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }] }))
    const rendered = await runOperation(ctx, 'mix', { projectPath: dir, slug: 'wave-four', topic: 'render', engine: 'fluidsynth' })
    assert.equal(rendered.ok, true, rendered.error)
    assert.ok(['builtin', 'fluidsynth'].includes(rendered.render.engine))
    const mixed = await runOperation(ctx, 'mix', { projectPath: dir, slug: 'wave-four', topic: 'automix', rounds: 2 })
    assert.equal(mixed.ok, true, mixed.error)
    assert.ok(mixed.automix.rounds >= 1)
    assert.ok(Array.isArray(mixed.automix.history))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
