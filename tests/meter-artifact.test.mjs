// 录音电平表 + 产物选中：纯函数与源码级断言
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
const { meterLevel } = captured.factory(fakeRequire).__internals

test('meterLevel：0 与非法值归零', () => {
  assert.equal(meterLevel(0), 0)
  assert.equal(meterLevel(-0.2), 0)
  assert.equal(meterLevel('x'), 0)
  assert.equal(meterLevel(undefined), 0)
})

test('meterLevel：小音量也看得见，大音量夹到 1', () => {
  assert.ok(Math.abs(meterLevel(0.05) - 0.17) < 0.001, '实际 ' + meterLevel(0.05))
  assert.equal(meterLevel(0.5), 1)
  assert.equal(meterLevel(3), 1)
})

test('录音时接电平表、停止时拆掉', () => {
  assert.ok(code.includes('function startMeter('), '缺少 startMeter')
  assert.ok(code.includes('function stopMeter('), '缺少 stopMeter')
  assert.ok(code.includes('createAnalyser()'), '没接 AnalyserNode')
  assert.ok(code.includes('startMeter(stream)'), '录音开始没接电平表')
  assert.ok(code.includes('stopMeter()'), '录音停止没拆电平表')
  assert.ok(code.includes("role: 'meter'"), '电平表缺 role=meter')
  assert.ok(code.includes('aria-valuenow'), '电平表缺 aria-valuenow')
})

test('产物可点选，播放条显示"正在放"哪一段', () => {
  assert.ok(code.includes('function selectArtifact('), '缺少 selectArtifact')
  assert.ok(code.includes("className: 'mwb-artifact-pick'"), '产物行不可点')
  assert.ok(code.includes('aria-pressed'), '产物选中态缺 aria-pressed')
  assert.ok(code.includes("'正在放：' + mixName"), '播放条没写明放的是哪一段')
  assert.ok(code.includes('const mixName = selectedFile'), '播放源没跟随选中产物')
})
