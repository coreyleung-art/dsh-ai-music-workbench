// 步骤条判定 + 面板无关逻辑的单元测试。
// 背景：曾经把未声明的 lyricsText 内联进渲染分支，只在"有工程"时抛 ReferenceError 导致白屏；
// 这段逻辑现在抽成纯函数，这里把它钉住。
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const packageDir = resolve(here, '..')
const reactDir = process.env.SEMANTIC_REACT_DIR || ''

function loadModule() {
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

const internals = loadModule()

test('computeStepDone 在没有工程时全部未完成', { skip: internals === null }, () => {
  assert.deepEqual(internals.computeStepDone(null, null, '', null, null), [false, false, false, false])
  assert.deepEqual(internals.computeStepDone(undefined, null, '', null, null), [false, false, false, false])
})

test('computeStepDone 有工程时第一步完成、其余按状态', { skip: internals === null }, () => {
  const done = internals.computeStepDone({ slug: 'x' }, null, '', null, null)
  assert.deepEqual(done, [true, false, false, false])
})

test('computeStepDone 歌词为空字符串不算完成第 3 步', { skip: internals === null }, () => {
  assert.equal(internals.computeStepDone({ slug: 'x' }, { bars: 8 }, '   ', null, null)[2], false)
  assert.equal(internals.computeStepDone({ slug: 'x' }, { bars: 8 }, '第一句\n第二句', null, null)[2], true)
})

test('computeStepDone 不会因为 lyrics 是 undefined 崩溃', { skip: internals === null }, () => {
  assert.doesNotThrow(() => internals.computeStepDone({ slug: 'x' }, null, undefined, null, null))
  assert.equal(internals.computeStepDone({ slug: 'x' }, null, undefined, null, null)[2], false)
})

test('computeStepDone 第 4 步认记谱报告或母带 QC', { skip: internals === null }, () => {
  assert.equal(internals.computeStepDone({ slug: 'x' }, null, 'a', { pages: 1 }, null)[3], true)
  assert.equal(internals.computeStepDone({ slug: 'x' }, null, 'a', null, { lufs: -14 })[3], true)
  assert.equal(internals.computeStepDone({ slug: 'x' }, null, 'a', null, null)[3], false)
})

test('渲染里不再出现未声明的 lyricsText', { skip: internals === null }, () => {
  const source = readFileSync(join(packageDir, 'client.js'), 'utf8')
  assert.equal(source.includes('lyricsText'), false)
})
