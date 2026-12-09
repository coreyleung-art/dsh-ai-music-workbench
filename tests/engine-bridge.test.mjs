import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_COMFY, aceStepWorkflow, probeBasicPitch, probeComfy, renderEngineReport, submitWorkflow } from '../lib/engine-bridge.js'

test('probing ComfyUI never throws and explains how to fix it', () => {
  const probe = probeComfy('http://127.0.0.1:1')
  assert.equal(probe.ok, true)
  assert.equal(probe.available, false)
  assert.equal(probe.reason, 'unreachable')
  assert.match(String(probe.hint), /ComfyUI/)
  const text = renderEngineReport(probe)
  assert.match(text, /未就绪/)
})

test('the ACE-Step workflow is a valid ComfyUI API graph', () => {
  const built = aceStepWorkflow({ prompt: 'city pop, warm bass', lyrics: 'line one\nline two', duration: 24, seed: 7 })
  assert.equal(built.ok, true, built.error)
  const ids = Object.keys(built.workflow)
  assert.ok(ids.length >= 1)
  for (const id of ids) {
    const node = built.workflow[id]
    assert.equal(typeof node.class_type, 'string', 'node ' + id + ' needs class_type')
    assert.equal(typeof node.inputs, 'object', 'node ' + id + ' needs inputs')
  }
  const pipeline = built.workflow['1']
  assert.equal(pipeline.class_type, 'ACEStepPipeline')
  assert.equal(pipeline.inputs.prompt, 'city pop, warm bass')
  assert.equal(pipeline.inputs.duration, 24)
  assert.equal(pipeline.inputs.seed, 7)
  assert.equal(built.summary.seconds, 24)
})

test('the workflow clamps absurd durations and rejects an empty prompt', () => {
  assert.equal(aceStepWorkflow({}).ok, false)
  const short = aceStepWorkflow({ prompt: 'x', duration: 1 })
  assert.equal(short.workflow['1'].inputs.duration, 10, 'clamped to the 10s floor')
  const long = aceStepWorkflow({ prompt: 'x', duration: 99999 })
  assert.equal(long.workflow['1'].inputs.duration, 600, 'clamped to the 10min ceiling')
})

test('submitting without ComfyUI fails with a readable hint', () => {
  const built = aceStepWorkflow({ prompt: 'x' })
  const result = submitWorkflow(built.workflow, { baseUrl: 'http://127.0.0.1:1' })
  assert.equal(result.ok, false)
  assert.match(String(result.error), /不可达/)
  assert.ok(result.probe !== undefined)
  assert.equal(submitWorkflow(null, {}).ok, false)
})

test('Basic Pitch probe returns a pip hint when missing', () => {
  const probe = probeBasicPitch()
  assert.equal(probe.ok, true)
  assert.equal(typeof probe.available, 'boolean')
  if (probe.available === false) {
    assert.ok(String(probe.install).includes('basic-pitch'))
    assert.equal(probe.reason === 'missing-package' || probe.reason === 'missing-python', true)
  }
  assert.equal(DEFAULT_COMFY, 'http://127.0.0.1:8188')
})
