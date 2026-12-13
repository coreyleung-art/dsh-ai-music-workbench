// 走带读数与 BPM 解析的单元测试（纯函数，无需 DOM）。
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const packageDir = resolve(here, '..')
const reactDir = process.env.SEMANTIC_REACT_DIR || ''

function loadInternals() {
  const candidates = [reactDir, packageDir].filter(Boolean)
  let requireFrom = null
  for (const candidate of candidates) {
    try {
      const probe = createRequire(join(candidate, 'noop.js'))
      probe.resolve('react')
      requireFrom = probe
      break
    } catch { /* next */ }
  }
  if (requireFrom === null) return null
  const React = requireFrom('react')
  const code = readFileSync(join(packageDir, 'client.js'), 'utf8')
  let captured = null
  const loader = { load: (spec) => { captured = spec } }
  const fakeRequire = (name) => {
    if (name === 'react') return React
    throw new Error('unexpected module: ' + name)
  }
  const run = new Function('window', 'require', code)
  run({ __ModuleLoader__: loader, setTimeout, localStorage: undefined }, fakeRequire)
  return captured.factory(fakeRequire).__internals
}

const internals = loadInternals()
const skip = internals === null
const read = (plan, composition) => Object.fromEntries(internals.computeTransportReadouts({ slug: 'x' }, plan, composition))

test('没有工程时全部为占位符', { skip }, () => {
  const empty = internals.computeTransportReadouts(null, null, null)
  assert.deepEqual(empty.map(([, value]) => value), ['—', '—', '—', '—', '—'])
})

test('plan.bpm 优先，其次 spec，再次 composition', { skip }, () => {
  assert.equal(read({ bpm: 128, spec: { bpm: 100 } }).BPM, '128')
  assert.equal(read({ spec: { bpm: 96 } }).BPM, '96')
  assert.equal(read({}, { bpm: 72 }).BPM, '72')
})

test('key 从 plan / spec / composition.key.name 回退', { skip }, () => {
  assert.equal(read({ key: 'F# minor' }).KEY, 'F# minor')
  assert.equal(read({ spec: { key: 'C major' } }).KEY, 'C major')
  assert.equal(read({}, { key: { name: 'A minor' } }).KEY, 'A minor')
})

test('meter 支持字符串与 { id } 两种形状', { skip }, () => {
  assert.equal(read({ meter: '6/8' }).METER, '6/8')
  assert.equal(read({ meter: { id: '4/4' } }).METER, '4/4')
  assert.equal(read({ spec: { meter: '3/4' } }).METER, '3/4')
})

test('BARS 优先 totals.bars，其次段落求和，再次 composition.midi.bars', { skip }, () => {
  assert.equal(read({ totals: { bars: 64 } }).BARS, '64')
  assert.equal(read({ sections: [{ bars: 8 }, { bars: 4 }] }).BARS, '12')
  assert.equal(read({}, { midi: { bars: 32 } }).BARS, '32')
  assert.equal(read({}).BARS, '—')
})

test('LEN 取 totals.duration 或 plan.duration', { skip }, () => {
  assert.equal(read({ totals: { duration: '2:40' } }).LEN, '2:40')
  assert.equal(read({ duration: '1:05' }).LEN, '1:05')
})

test('transportBpmFallback 只取 40–240 的整数', { skip }, () => {
  assert.equal(internals.transportBpmFallback('108'), 108)
  assert.equal(internals.transportBpmFallback('—'), 100)
  assert.equal(internals.transportBpmFallback(undefined), 100)
  assert.equal(internals.transportBpmFallback('999'), 240)
  assert.equal(internals.transportBpmFallback('12'), 40)
})
