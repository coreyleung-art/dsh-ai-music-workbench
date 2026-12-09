import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { buildPrompts } from '../lib/prompt.js'
import { applyPlan, loadProject } from '../lib/store.js'
import { analyzeAudio } from '../lib/audio.js'
import { analyzePhase, suggestGains, twoPassLoudnorm } from '../lib/mixassist.js'
import { applyFeedback, promptFeedback } from '../lib/feedback.js'
import { integrationMatrix, probeIntegrations } from '../lib/integrations.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

test('gain suggestions are relative to the reference stem, not absolute', () => {
  const stems = [
    { id: 'drums', integrated: -20.1 },
    { id: 'bass', integrated: -22.9 },
    { id: 'chords', integrated: -27.5 },
    { id: 'melody', integrated: -24.8 },
  ]
  const plan = suggestGains(stems)
  assert.equal(plan.ok, true)
  assert.equal(plan.reference, 'drums')
  const drums = plan.stems.find((stem) => stem.id === 'drums')
  assert.equal(drums.gainDb, 0, 'the reference never moves')
  const chords = plan.stems.find((stem) => stem.id === 'chords')
  assert.ok(chords.gainDb > 0 && chords.gainDb < 6, 'chords get a modest boost, got ' + chords.gainDb)
  assert.ok(plan.stems.every((stem) => Math.abs(stem.gainDb) <= plan.limitDb))
  assert.match(plan.note, /相对基准轨/)
})

test('two-pass loudnorm lands near the target and keeps it linear', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'loudnorm-'))
  const source = join(dir, 'tone.wav')
  const target = join(dir, 'mastered.wav')
  try {
    try {
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-af', 'volume=-18dB', '-ac', '2', '-ar', '44100', source], { timeout: 60000 })
    } catch {
      return // ffmpeg unavailable
    }
    const result = await twoPassLoudnorm(source, target, { integrated: -16, truePeak: -1.5, lra: 11 })
    assert.equal(result.ok, true, result.error)
    assert.equal(result.mode, 'linear')
    assert.ok(existsSync(target))
    const measured = await analyzeAudio(target)
    assert.ok(Math.abs(measured.loudness.integrated - (-16)) < 2, 'expected ~-16 LUFS, got ' + measured.loudness.integrated)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase analysis measures stereo correlation per stem', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'phase-'))
  try {
    try {
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=110:duration=3', '-ac', '2', '-ar', '8000', join(dir, 'bass.wav')], { timeout: 60000 })
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=80:duration=3', '-ac', '2', '-ar', '8000', join(dir, 'drums.wav')], { timeout: 60000 })
    } catch {
      return
    }
    const report = await analyzePhase(dir, { seconds: 3 })
    assert.equal(report.ok, true, report.error)
    assert.equal(report.stems.length, 2)
    assert.ok(report.stems.every((stem) => stem.correlation > 0.9), 'identical channels are fully correlated')
    assert.ok(typeof report.lowEnd.verdict === 'string')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('prompt feedback turns measurements into concrete edits', () => {
  const plan = buildPlan({ title: 'Feedback', genre: 'pop', vocal: 'female alto, breathy' })
  const prompts = buildPrompts({ plan, engine: 'suno-v5.5' })
  const voice = { profile: { promptLine: 'alto-range voice, median 196 Hz, bright timbre' }, pitch: { medianNote: 'G3' } }
  const feedback = promptFeedback({
    plan,
    prompts,
    voice,
    qc: { findings: [{ ruleId: 'lyrics/syllable-average', actual: '11.2 音节/行' }] },
    audio: { ok: true, loudnessMeasured: true, loudness: { integrated: -7.4 } },
    takes: [{ promptHash: 'a' }, { promptHash: 'a' }],
  })
  assert.equal(feedback.ok, true)
  assert.ok(feedback.suggestions.some((entry) => entry.ruleId === 'feedback/voice-measured' && entry.action === 'add'))
  assert.ok(feedback.suggestions.some((entry) => entry.ruleId === 'feedback/over-limited' && entry.action === 'drop'))
  assert.ok(feedback.suggestions.some((entry) => entry.ruleId === 'feedback/syllable-long'))

  const applied = applyFeedback(prompts, feedback)
  assert.equal(applied.ok, true)
  assert.ok(applied.applied.some((entry) => entry.action === 'add'))
  assert.ok(applied.applied.length >= 2)
  assert.ok(applied.prompts.style.text.length > prompts.style.text.length)
})

test('integration probe reports a capability matrix without throwing', async () => {
  const probe = await probeIntegrations()
  assert.equal(probe.ok, true)
  assert.ok(Array.isArray(probe.tools) && probe.tools.length >= 8)
  assert.ok(probe.tools.some((tool) => tool.id === 'ffmpeg'))
  const matrix = integrationMatrix(probe)
  assert.ok(matrix.some((entry) => entry.feature.includes('loudnorm')))
  assert.ok(matrix.every((entry) => typeof entry.ready === 'boolean'))
})

test('structure editing rewrites the plan and recomposes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'structure-'))
  try {
    const plan = buildPlan({ title: 'Struct Test', genre: 'pop' })
    applyPlan(dir, plan)
    const before = loadProject(dir, 'struct-test')
    const beforeBars = before.plan.totals.bars

    const moved = await runOperation(ctx, 'structure', {
      projectPath: dir,
      slug: 'struct-test',
      sections: [{ kind: 'intro', bars: 4 }, { kind: 'chorus', bars: 8 }, { kind: 'verse', bars: 8 }, { kind: 'outro', bars: 4 }],
    })
    assert.equal(moved.ok, true, moved.error)
    assert.equal(moved.sections.length, 4)
    assert.equal(moved.sections[1].kind, 'chorus', 'order is what we asked for')
    assert.equal(moved.totals.bars, 24)
    assert.notEqual(moved.totals.bars, beforeBars)

    const after = loadProject(dir, 'struct-test')
    assert.equal(after.plan.totals.bars, 24)
    assert.ok(Array.isArray(after.plan.sections))

    const invalid = await runOperation(ctx, 'structure', { projectPath: dir, slug: 'struct-test', sections: [{ kind: 'nonsense', bars: 4 }] })
    assert.equal(invalid.ok, false)
    assert.match(invalid.error, /未知段落类型/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('integrations action is registered and returns the matrix', async () => {
  const result = await runOperation(ctx, 'integrations', {})
  assert.equal(result.ok, true)
  assert.ok(Array.isArray(result.matrix))
  assert.ok(result.matrix.length >= 5)
})
