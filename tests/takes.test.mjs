// 每次生成 = 独立片段：变体种子与 take 快照
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const reactDir = process.env.SEMANTIC_REACT_DIR || 'C:/Users/LENOVO/Documents/deepseek-harness/default-workspace/connector-hub'
const probe = createRequire(reactDir + '/noop.js')
const React = probe('react')
const code = readFileSync('client.js', 'utf8')
let captured = null
new Function('window', 'require', code)(
  { __ModuleLoader__: { load: (spec) => { captured = spec } }, setTimeout, localStorage: undefined },
  (name) => { if (name === 'react') return React; throw new Error('unexpected ' + name) },
)
const { freshVariantSeed } = captured.factory((name) => React).__internals

test('freshVariantSeed：整数、落在 1000–901000、给相同随机值结果相同', () => {
  const a = freshVariantSeed(0)
  assert.equal(a, 1000)
  const b = freshVariantSeed(0.5)
  assert.equal(Number.isInteger(b), true)
  assert.ok(b >= 1000 && b <= 901000, '实际 ' + b)
  assert.equal(freshVariantSeed(0.37), freshVariantSeed(0.37), '同输入可复现')
})

test('freshVariantSeed：不给随机值时也是有效种子', () => {
  for (let i = 0; i < 20; i += 1) {
    const value = freshVariantSeed()
    assert.ok(Number.isInteger(value) && value >= 1000 && value <= 901000, '实际 ' + value)
  }
})

test('链路会传 variantSeed，避免"按几次都一样"', () => {
  assert.ok(code.includes('variantSeed: freshVariantSeed()'), 'makeSongNow/rerun 应带新种子')
  assert.ok(code.includes('variantSeed: Number(input.variantSeed)'), 'runSongChain 应把种子传给 compose')
  assert.ok(code.includes('生成的片段 · '), '缺 take 列表卡片')
})

test('渲染会另存一份 take，不覆盖历史', () => {
  const index = readFileSync('index.js', 'utf8')
  assert.ok(index.includes("'takes/' + takeId + '.wav'"), '缺 take 落盘路径')
  assert.ok(index.includes('copyFileSync(rendered.mix.path'), '没有复制这次渲染结果')
  assert.ok(index.includes('found.project.takes.push(take)'), 'take 没记进工程')
  assert.ok(index.includes("take: take === null ? null : take.id"), 'render trace 没带 take id')
})
