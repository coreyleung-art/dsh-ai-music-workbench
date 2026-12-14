// 步骤条 / 循环区间 / 段落定位：纯函数单测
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
const helpers = captured.factory(fakeRequire).__internals

const project = {
  plan: { title: '夜路驾车', spec: { title: '夜路驾车', brief: '霓虹与雨' }, bpm: 108, meter: { id: '4/4' }, sections: [{ kind: 'intro', bars: 8 }] },
  composition: { bpm: 108 },
}
const artifacts = { exists: true, dir: 'x', files: [{ name: 'mix.wav', bytes: 100 }] }

test('四步都完成时全为 true', () => {
  assert.deepEqual(helpers.computeStepDone({ project }, artifacts), { direction: true, plan: true, compose: true, render: true })
})

test('没有工程时四步全 false', () => {
  assert.deepEqual(helpers.computeStepDone(null, null), { direction: false, plan: false, compose: false, render: false })
})

test('有蓝图无作曲、无产物', () => {
  const partial = { project: { plan: project.plan } }
  assert.deepEqual(helpers.computeStepDone(partial, { exists: false, files: [] }), { direction: true, plan: true, compose: false, render: false })
})

test('产物里没有 wav 就不算渲染完成', () => {
  const onlyMidi = { exists: true, files: [{ name: 'composition.mid', bytes: 10 }] }
  assert.equal(helpers.computeStepDone({ project }, onlyMidi).render, false)
})

test('循环区间：4/4、120 BPM 时 1–3 小节 = 0–6 秒', () => {
  const out = helpers.loopRangeSeconds({ from: 1, to: 3 }, 120, '4/4')
  assert.equal(out.ok, true)
  assert.equal(out.start, 0)
  assert.equal(out.end, 6)
  assert.equal(out.secondsPerBar, 2)
})

test('循环区间：3/4 拍号会缩短每小节时长', () => {
  const out = helpers.loopRangeSeconds({ from: 2, to: 3 }, 120, '3/4')
  assert.equal(out.ok, true)
  assert.equal(out.start, 1.5)
  assert.equal(out.end, 4.5)
})

test('循环区间：非法输入给出中文原因', () => {
  assert.match(helpers.loopRangeSeconds({ from: 0, to: 4 }, 120, '4/4').error, /至少第 1 小节/)
  assert.match(helpers.loopRangeSeconds({ from: 4, to: 4 }, 120, '4/4').error, /必须大于起点/)
  assert.match(helpers.loopRangeSeconds({ from: 'a', to: 4 }, 120, '4/4').error, /小节数/)
})

test('段落起点：第 3 段（前两段各 8 小节）在 108 BPM 4/4 下约 35.6 秒', () => {
  const sections = [{ bars: 8 }, { bars: 8 }, { bars: 4 }]
  const out = helpers.sectionStartSeconds(sections, 2, 108, '4/4')
  assert.ok(Math.abs(out.start - 35.5555) < 0.01, '实际 ' + out.start)
  assert.equal(helpers.sectionStartSeconds(sections, 0, 108, '4/4').start, 0)
  assert.equal(helpers.sectionStartSeconds([], 3, 108, '4/4').start, 0)
})
