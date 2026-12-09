import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { AXES, compareCritiques, critique, renderCritique } from '../lib/critic.js'
import { searchCompositions, MAX_CANDIDATES } from '../lib/search.js'
import { arrangeComposition, buildFill, DENSITY_BUDGET, fillKindFor } from '../lib/arrange.js'
import { applyPlan } from '../lib/store.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

function goodComposition(genre) {
  return compose({ plan: buildPlan({ title: 'Critic ' + (genre || 'pop'), genre: genre || 'pop', humanize: 'mpc58' }) })
}

/** A deliberately broken composition: chromatic everywhere, no cadence, off-beat drums, bad voice leading. */
function brokenComposition() {
  const composition = JSON.parse(JSON.stringify(goodComposition()))
  const tonicPc = composition.key.tonicPc
  for (const section of composition.sections) {
    section.cadence = { type: 'none', label: '无终止' }
    section.chords = section.chords.map((chord, index) => Object.assign({}, chord, { rootPc: (tonicPc + 1 + index) % 12, degree: null }))
    // Every drum hit lands between beats.
    section.drums = section.drums.map((note) => Object.assign({}, note, { tick: note.tick + 240, fill: false }))
  }
  // Density no longer follows energy: invert the energy curve.
  const energies = composition.sections.map((section) => section.energy)
  composition.sections.forEach((section, index) => { section.energy = energies[energies.length - 1 - index] })
  composition.voiceLeading = { stats: { parallels: 8, crossings: 5, spacings: 4, unresolvedLeading: 4 }, findings: [] }
  composition.melodyFindings = Array.from({ length: 20 }, () => ({ ruleId: 'motif/leap-recovery', severity: 'info', message: 'x' }))
  composition.arrangement = null
  return composition
}

test('critic scores every axis and grades the song', () => {
  const composition = goodComposition()
  const result = critique({ composition, plan: { spec: {} } })
  assert.equal(result.ok, true)
  assert.ok(result.score >= 0 && result.score <= 100)
  for (const axis of AXES) {
    assert.equal(typeof result.axes[axis].score, 'number', axis + ' missing')
    assert.ok(result.axes[axis].score >= 0 && result.axes[axis].score <= 100)
  }
  assert.ok(['A', 'B', 'C', 'D', 'E'].includes(result.grade))
  assert.ok(result.findings.every((entry) => entry.ruleId.startsWith('critic/')))
  assert.match(renderCritique(result), /质量评分/)
})

test('a composition in a lifted key is not punished as chromatic', () => {
  const plan = buildPlan({ title: 'Lift Check', genre: 'pop', finalChorusUp: 1 })
  const lifted = critique({ composition: compose({ plan }), plan })
  const plain = critique({ composition: compose({ plan: buildPlan({ title: 'Lift Check', genre: 'pop' }) }), plan: { spec: {} } })
  assert.equal(lifted.axes.harmony.detail.chromatic, 0, 'modulation must not count as chromaticism')
  assert.ok(lifted.axes.harmony.score >= 80)
  assert.ok(Math.abs(lifted.axes.harmony.score - plain.axes.harmony.score) < 15)
})

test('a broken composition scores far below a good one', () => {
  const good = critique({ composition: goodComposition(), plan: { spec: {} } })
  const broken = critique({ composition: brokenComposition(), plan: { spec: {} }, qc: { score: 30, findings: [] } })
  assert.ok(broken.score < 40, 'broken scored ' + broken.score)
  assert.ok(good.score - broken.score > 20, 'gap ' + (good.score - broken.score))
  assert.ok(broken.axes.harmony.score < 30)
  assert.ok(broken.axes.groove.score < 70)
  assert.ok(broken.findings.length > 0)
})

test('compareCritiques reports per-axis deltas', () => {
  const plan = buildPlan({ title: 'AB', genre: 'pop', humanize: 'mpc58' })
  const before = critique({ composition: compose({ plan }), plan })
  const after = critique({ composition: compose({ plan, arrange: true }), plan })
  const comparison = compareCritiques(before, after)
  assert.equal(comparison.ok, true)
  assert.ok(comparison.byAxis.arrangement >= 10, 'arranging should raise the arrangement axis, got ' + comparison.byAxis.arrangement)
  assert.equal(comparison.verdict, 'better')
})

test('arrangement adds a fill at every boundary without crossing into the next section', () => {
  const composition = goodComposition()
  const arranged = arrangeComposition(composition, {})
  assert.equal(arranged.ok, true)
  const boundaries = composition.sections.length - 1
  assert.equal(arranged.stats.fillCount, boundaries)
  const barTicks = composition.meter.barTicks
  for (let index = 0; index < arranged.composition.sections.length - 1; index += 1) {
    const section = arranged.composition.sections[index]
    const endTick = (section.startBar + section.bars) * barTicks
    const fills = section.drums.filter((note) => note.fill === true)
    assert.ok(fills.length > 0, 'section ' + index + ' has no fill')
    assert.ok(fills.every((note) => note.tick < endTick), 'fill crosses the boundary in section ' + index)
  }
})

test('density budget removes the weakest notes instead of dropping the whole part', () => {
  const composition = goodComposition()
  const section = composition.sections[1]
  const barTicks = composition.meter.barTicks
  section.bars = 1
  section.drums = Array.from({ length: 200 }, (_, index) => ({ tick: section.startBar * barTicks + index * 24, midi: 42, dur: 60, velocity: 80 }))
  const arranged = arrangeComposition(composition, { fills: false })
  const thinned = arranged.composition.sections[1].drums.filter((note) => note.fill !== true)
  assert.ok(thinned.length <= DENSITY_BUDGET.drums + 8, 'got ' + thinned.length + ' drum notes for one bar')
  assert.ok(arranged.stats.thinned.length > 0)
})

test('fill kinds follow the energy change', () => {
  assert.equal(fillKindFor(20, 90), 'tom-run')
  assert.equal(fillKindFor(20, 70), 'snare-roll')
  assert.equal(fillKindFor(-20, 40), 'cymbal-swell')
  assert.equal(fillKindFor(0, 60), 'simple')
  const fill = buildFill({ kind: 'snare-roll', beats: 2, endTick: 3840, ppq: 480 })
  assert.ok(fill.notes.length >= 8)
  assert.ok(fill.notes.every((note) => note.tick >= fill.startTick && note.tick < fill.endTick))
})

test('search is deterministic, bounded and fast', () => {
  const plan = buildPlan({ title: 'Search', genre: 'pop', humanize: 'mpc58' })
  const started = Date.now()
  const first = searchCompositions({ plan, candidates: 8, base: { humanize: 'mpc58' } })
  const elapsed = Date.now() - started
  assert.equal(first.ok, true)
  assert.equal(first.scorecard.length, 8)
  assert.ok(elapsed < 5000, 'search took ' + elapsed + 'ms')
  const scores = first.scorecard.map((entry) => entry.score)
  assert.equal(Math.max.apply(null, scores), first.best.score, 'best must be the top score')
  const second = searchCompositions({ plan, candidates: 8, base: { humanize: 'mpc58' } })
  assert.deepEqual(first.scorecard, second.scorecard, 'same search, same ranking')
  assert.equal(second.best.variantSeed, first.best.variantSeed)
  assert.ok(MAX_CANDIDATES >= 8)
})

test('search proposes a candidate that is at least as good as the first', () => {
  const plan = buildPlan({ title: 'Search Quality', genre: 'indie-folk', humanize: 'mpc58' })
  const result = searchCompositions({ plan, candidates: 6, base: { humanize: 'mpc58', arrange: true } })
  const baseline = result.scorecard.find((entry) => entry.variantSeed === 0)
  assert.ok(result.best.score >= baseline.score)
  assert.ok(result.runnerUps.length >= 1)
})

test('critic action works through the operation table', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'critic-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Critic Op', genre: 'pop', humanize: 'mpc58' }))
    const result = await runOperation(ctx, 'critic', { projectPath: dir, slug: 'critic-op' })
    assert.equal(result.ok, true, result.error)
    assert.ok(result.critique.score > 0)
    const composed = await runOperation(ctx, 'compose', { projectPath: dir, slug: 'critic-op', search: 4, arrange: true })
    assert.equal(composed.ok, true, composed.error)
    assert.equal(composed.search.scorecard.length, 4)
    assert.ok(composed.composition.arrangement.fillCount > 0)
    assert.ok(composed.critique.score >= 0)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
