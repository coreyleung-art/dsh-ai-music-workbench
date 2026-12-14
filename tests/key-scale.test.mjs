// 调性 → 音阶 id / 主音 pc：之前传 'minor' 会被后端静默回退成 major（改调了）
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const reactDir = process.env.SEMANTIC_REACT_DIR || 'C:/Users/YOUR_USERNAME/Documents/deepseek-harness/default-workspace/connector-hub'
const probe = createRequire(reactDir + '/noop.js')
const React = probe('react')
const code = readFileSync('client.js', 'utf8')
let captured = null
const loader = { load: (spec) => { captured = spec } }
const fakeRequire = (name) => { if (name === 'react') return React; throw new Error('unexpected ' + name) }
new Function('window', 'require', code)({ __ModuleLoader__: loader, setTimeout, localStorage: undefined }, fakeRequire)
const { keyToScaleTonic } = captured.factory(fakeRequire).__internals

test('F# minor → natural-minor + 主音 6', () => {
  assert.deepEqual(keyToScaleTonic('F# minor'), { scale: 'natural-minor', tonicPc: 6 })
})

test('C major → major + 0；Bbmajor 容错', () => {
  assert.deepEqual(keyToScaleTonic('C major'), { scale: 'major', tonicPc: 0 })
  assert.deepEqual(keyToScaleTonic('Bb major'), { scale: 'major', tonicPc: 10 })
})

test('Eb minor → 3；A minor → 9', () => {
  assert.equal(keyToScaleTonic('Eb minor').tonicPc, 3)
  assert.equal(keyToScaleTonic('Eb minor').scale, 'natural-minor')
  assert.equal(keyToScaleTonic('A minor').tonicPc, 9)
})

test('空/乱写回退 C major，不抛错', () => {
  assert.deepEqual(keyToScaleTonic(''), { scale: 'major', tonicPc: 0 })
  assert.deepEqual(keyToScaleTonic('???'), { scale: 'major', tonicPc: 0 })
  assert.deepEqual(keyToScaleTonic(undefined), { scale: 'major', tonicPc: 0 })
})

test('音阶 id 必须存在于 SCALES（否则后端会静默回退）', async () => {
  const { SCALES } = await import('../lib/theory.js')
  for (const key of ['C major', 'F# minor', 'Bb major', 'A minor']) {
    const tonal = keyToScaleTonic(key)
    assert.equal(Boolean(SCALES[tonal.scale]), true, key + ' → ' + tonal.scale + ' 不在 SCALES 里')
  }
})
