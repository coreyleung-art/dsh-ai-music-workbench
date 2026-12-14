// 来源核对三件套：时间戳格式化、相对时间、产物 vs 哼唱的先后判定
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const reactDir = process.env.SEMANTIC_REACT_DIR || 'C:/Users/YOUR_USERNAME/Documents/deepseek-harness/default-workspace/connector-hub'
const probe = createRequire(reactDir + '/noop.js')
const React = probe('react')
const code = readFileSync('client.js', 'utf8')
let captured = null
new Function('window', 'require', code)(
  { __ModuleLoader__: { load: (spec) => { captured = spec } }, setTimeout, localStorage: undefined },
  (name) => { if (name === 'react') return React; throw new Error('unexpected ' + name) },
)
const { stampOf, relativeOf, provenanceOf } = captured.factory((name) => React).__internals

test('stampOf：本地时间零填充，非法值返回空串', () => {
  const ms = new Date(2026, 11, 14, 9, 5, 0).getTime()
  assert.equal(stampOf(ms), '2026-12-14 09:05')
  assert.equal(stampOf(0), '')
  assert.equal(stampOf(undefined), '')
  assert.equal(stampOf('x'), '')
})

test('relativeOf：刚刚 / 分钟 / 小时 / 天', () => {
  const now = new Date(2026, 11, 14, 12, 0, 0).getTime()
  assert.equal(relativeOf(now - 20 * 1000, now), '刚刚')
  assert.equal(relativeOf(now - 5 * 60000, now), '5 分钟前')
  assert.equal(relativeOf(now - 3 * 3600000, now), '3 小时前')
  assert.equal(relativeOf(now - 2 * 86400000, now), '2 天前')
})

test('provenanceOf：晚于哼唱 = after；早于 = before；缺数据分别 unknown / nohum', () => {
  const hum = new Date(2026, 11, 14, 14, 55, 0).getTime()

  const after = provenanceOf(hum + 4 * 60000, hum)
  assert.equal(after.verdict, 'after')
  assert.match(after.text, /晚于哼唱 4 分钟/)

  const before = provenanceOf(hum - 120 * 60000, hum)
  assert.equal(before.verdict, 'before')
  assert.match(before.text, /早于哼唱 120 分钟/)
  assert.match(before.text, /旧文件/)

  assert.equal(provenanceOf(0, hum).verdict, 'unknown')
  assert.equal(provenanceOf(hum, 0).verdict, 'nohum')
})

test('同一时刻算 after（产物不早于哼唱）', () => {
  const hum = new Date(2026, 11, 14, 14, 55, 0).getTime()
  assert.equal(provenanceOf(hum, hum).verdict, 'after')
})
