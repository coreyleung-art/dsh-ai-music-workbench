import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defaultOutPath, matchMaster, probeMatchering, renderMatchering } from '../lib/matchering.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

test('probing Matchering never throws and always explains itself', () => {
  const probe = probeMatchering()
  assert.equal(probe.ok, true, 'probing must not fail hard')
  assert.equal(typeof probe.available, 'boolean')
  assert.ok(typeof probe.install === 'string' && probe.install.includes('pip install'), 'install hint: ' + probe.install)
  if (probe.available === false) {
    assert.ok(probe.reason === 'missing-package' || probe.reason === 'missing-python')
    const text = renderMatchering(probe)
    assert.match(text, /未就绪/)
    assert.match(text, /pip install/)
  }
})

test('matchMaster rejects bad input with readable errors', () => {
  const missing = matchMaster({})
  assert.equal(missing.ok, false)
  assert.match(missing.error, /target/)

  const dir = mkdtempSync(join(tmpdir(), 'match-'))
  try {
    const real = join(dir, 'a.wav')
    writeFileSync(real, 'not really audio')
    const noRef = matchMaster({ target: real, reference: join(dir, 'nope.wav'), out: join(dir, 'out.wav') })
    assert.equal(noRef.ok, false)
    assert.match(noRef.error, /找不到参考音频/)

    const noTarget = matchMaster({ target: join(dir, 'nope.wav'), reference: real, out: join(dir, 'out.wav') })
    assert.equal(noTarget.ok, false)
    assert.match(noTarget.error, /找不到目标音频/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('when Matchering is missing the call degrades with an install hint', () => {
  const probe = probeMatchering()
  const dir = mkdtempSync(join(tmpdir(), 'match2-'))
  try {
    const target = join(dir, 'mix.wav')
    const reference = join(dir, 'ref.wav')
    writeFileSync(target, 'x')
    writeFileSync(reference, 'y')
    const result = matchMaster({ target, reference, out: join(dir, 'out.wav') })
    if (probe.available === true) {
      // Installed on this machine: it will fail on fake audio, but must not throw.
      assert.equal(typeof result.ok, 'boolean')
    } else {
      assert.equal(result.ok, false)
      assert.match(result.error, /未安装/)
      assert.ok(String(result.install).includes('pip'))
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the mix match topic reports the missing dependency instead of crashing', async () => {
  const probe = probeMatchering()
  const dir = mkdtempSync(join(tmpdir(), 'match3-'))
  try {
    const result = await runOperation(ctx, 'mix', { topic: 'match', slug: 'x', reference: 'whatever.wav', projectPath: dir })
    if (probe.available !== true) {
      assert.equal(result.ok, false)
      assert.match(String(result.error), /Matchering/)
      assert.ok(result.probe !== undefined)
      assert.match(String(result.text), /未就绪/)
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('output path lands under the project directory', () => {
  const pathA = defaultOutPath('F:/dsh', 'lift-me')
  assert.ok(pathA.includes('.music-hub'))
  assert.ok(pathA.endsWith('mastered.wav'))
  assert.ok(pathA.includes('lift-me'))
})
