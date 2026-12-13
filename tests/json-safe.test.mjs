import assert from 'node:assert/strict'
import test from 'node:test'
import { toJsonSafe } from '../index.js'

test('undefined properties are dropped so the host JSON check passes', () => {
  const payload = { ok: true, value: 3, missing: undefined, nested: { also: undefined, keep: 'x' } }
  const safe = toJsonSafe(payload)
  const roundTrip = JSON.parse(JSON.stringify(safe))
  assert.deepEqual(roundTrip, { ok: true, value: 3, nested: { keep: 'x' } })
  assert.equal('missing' in safe, false)
})

test('non-finite numbers become null instead of null-ish garbage', () => {
  const safe = toJsonSafe({ nan: Number.NaN, inf: Infinity, neg: -Infinity, fine: 1.5 })
  const roundTrip = JSON.parse(JSON.stringify(safe))
  assert.deepEqual(roundTrip, { nan: null, inf: null, neg: null, fine: 1.5 })
})

test('arrays keep their length and turn holes into null', () => {
  const safe = toJsonSafe([1, undefined, Number.NaN, { a: undefined, b: 2 }])
  const roundTrip = JSON.parse(JSON.stringify(safe))
  assert.equal(roundTrip.length, 4)
  assert.equal(roundTrip[1], null)
  assert.equal(roundTrip[2], null)
  assert.deepEqual(roundTrip[3], { b: 2 })
})

test('Dates, Maps and Sets survive as JSON values', () => {
  const when = new Date('2026-12-13T00:00:00.000Z')
  const safe = toJsonSafe({ when, map: new Map([['a', 1]]), set: new Set(['x']) })
  const roundTrip = JSON.parse(JSON.stringify(safe))
  assert.equal(roundTrip.when, when.toISOString())
  assert.deepEqual(roundTrip.map, { a: 1 })
  assert.deepEqual(roundTrip.set, ['x'])
})

test('functions and symbols are dropped rather than serialized', () => {
  const safe = toJsonSafe({ fn: () => 1, sym: Symbol('s'), keep: true })
  assert.deepEqual(Object.keys(safe), ['keep'])
})
