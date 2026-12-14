// 走带读数就地编辑：一次编辑 → plan 参数 + 校验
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
const { buildPlanOverride } = captured.factory(fakeRequire).__internals

const plan = {
  title: '夜路驾车',
  bpm: 108,
  key: 'F# minor',
  meter: { id: '4/4' },
  sections: [{ kind: 'intro', bars: 8 }, { kind: 'verse', bars: 8 }],
}
const spec = { title: '夜路驾车', artist: 'Neon', genreId: 'synthwave', language: 'en' }

test('改 BPM：只动 bpm，其余与结构原样带回', () => {
  const out = buildPlanOverride(plan, spec, { label: 'BPM', value: '120' })
  assert.equal(out.ok, true)
  assert.equal(out.payload.bpm, 120)
  assert.equal(out.payload.meter, '4/4')
  assert.equal(out.payload.key, 'F# minor')
  assert.equal(out.payload.genre, 'synthwave')
  assert.equal(out.payload.title, '夜路驾车')
  assert.deepEqual(out.payload.structure, [{ kind: 'intro', bars: 8 }, { kind: 'verse', bars: 8 }])
})

test('改 KEY：规范成 “F# minor” 形式', () => {
  const out = buildPlanOverride(plan, spec, { label: 'KEY', value: 'f#  minor' })
  assert.equal(out.ok, true)
  assert.equal(out.payload.key, 'F# minor')
  assert.equal(out.payload.bpm, 108)
})

test('改 METER：合法拍号通过', () => {
  const out = buildPlanOverride(plan, spec, { label: 'METER', value: '6/8' })
  assert.equal(out.ok, true)
  assert.equal(out.payload.meter, '6/8')
})

test('BPM 越界 / 非整数被拒绝', () => {
  assert.equal(buildPlanOverride(plan, spec, { label: 'BPM', value: '20' }).ok, false)
  assert.equal(buildPlanOverride(plan, spec, { label: 'BPM', value: '300' }).ok, false)
  assert.equal(buildPlanOverride(plan, spec, { label: 'BPM', value: '1e3' }).ok, false)
  assert.match(buildPlanOverride(plan, spec, { label: 'BPM', value: '999' }).error, /40–220/)
})

test('KEY / METER 乱写被拒绝并给出提示', () => {
  assert.match(buildPlanOverride(plan, spec, { label: 'KEY', value: 'H minor' }).error, /F# minor/)
  assert.match(buildPlanOverride(plan, spec, { label: 'METER', value: '4-4' }).error, /4\/4/)
  assert.match(buildPlanOverride(plan, spec, { label: 'METER', value: '' }).error, /不能为空/)
})

test('不支持的项被拒绝；空工程也能给出安全默认', () => {
  assert.equal(buildPlanOverride(plan, spec, { label: 'BARS', value: '72' }).ok, false)
  const out = buildPlanOverride({}, {}, { label: 'BPM', value: '90' })
  assert.equal(out.ok, true)
  assert.equal(out.payload.title, 'Untitled')
  assert.equal(out.payload.genre, 'pop')
  assert.equal(out.payload.bpm, 90)
  assert.equal(out.payload.structure, undefined)
})
