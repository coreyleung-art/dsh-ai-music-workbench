// 「生成一首歌」链路的单元测试：成功 + 三条失败路径。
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

function fakeApi(failAt) {
  const calls = []
  const api = async (op, args) => {
    calls.push({ op, args })
    if (op === failAt) return { ok: false, error: op + ' 故意失败' }
    if (op === 'plan') return { ok: true, slug: 'demo-song' }
    if (op === 'compose') return { ok: true, slug: 'demo-song', composition: { bpm: 100 } }
    return { ok: true, slug: 'demo-song', out: 'F:/x/mix.wav' }
  }
  return { api, calls }
}

test('成功：三步依次执行并带出 slug', { skip }, async () => {
  const { api, calls } = fakeApi('')
  const stages = []
  const result = await internals.runSongChain({ api, brief: '测试', genreId: 'pop', onStage: (label) => stages.push(label) })
  assert.equal(result.ok, true)
  assert.deepEqual(calls.map((call) => call.op), ['plan', 'compose', 'mix'])
  assert.equal(result.slug, 'demo-song')
  assert.equal(result.done.length, 3)
  assert.equal(stages.length, 3)
})

test('蓝图失败：停在第一步，done 为空', { skip }, async () => {
  const { api, calls } = fakeApi('plan')
  const result = await internals.runSongChain({ api, brief: '测试', genreId: 'pop' })
  assert.equal(result.ok, false)
  assert.equal(result.op, 'plan')
  assert.equal(result.done.length, 0)
  assert.match(result.error, /故意失败/)
  assert.equal(calls.length, 1)
})

test('作曲失败：蓝图已完成，后续不再调用', { skip }, async () => {
  const { api, calls } = fakeApi('compose')
  const result = await internals.runSongChain({ api, brief: '测试', genreId: 'pop' })
  assert.equal(result.ok, false)
  assert.equal(result.op, 'compose')
  assert.equal(result.done.length, 1)
  assert.deepEqual(calls.map((call) => call.op), ['plan', 'compose'])
})

test('渲染失败：前两步已完成', { skip }, async () => {
  const { api, calls } = fakeApi('mix')
  const result = await internals.runSongChain({ api, brief: '测试', genreId: 'pop' })
  assert.equal(result.ok, false)
  assert.equal(result.op, 'mix')
  assert.equal(result.done.length, 2)
  assert.deepEqual(calls.map((call) => call.op), ['plan', 'compose', 'mix'])
})

test('api 抛异常也会被转成结构化失败', { skip }, async () => {
  const api = async () => { throw new Error('网络断了') }
  const result = await internals.runSongChain({ api, brief: '测试' })
  assert.equal(result.ok, false)
  assert.equal(result.op, 'plan')
  assert.match(result.error, /网络断了/)
})

test('没有注入 api 时立即返回失败', { skip }, async () => {
  const result = await internals.runSongChain({ brief: '测试' })
  assert.equal(result.ok, false)
  assert.equal(result.stage, '初始化')
})

test('带哼唱种子时，compose 阶段会收到 melodySeed', { skip }, async () => {
  const { api, calls } = fakeApi('')
  const result = await internals.runSongChain({ api, brief: '测试', genreId: 'pop', melodySeed: [60, 62, 64], seedSections: 'vocal' })
  assert.equal(result.ok, true)
  const compose = calls.find((call) => call.op === 'compose')
  assert.deepEqual(compose.args.melodySeed, [60, 62, 64])
  assert.equal(compose.args.seedSections, 'vocal')
  assert.ok(result.done[1].includes('哼唱种子'), '阶段名应标出用了种子：' + result.done[1])
})

test('种子非法（少于两个音 / 非数字）时不传给 compose', { skip }, async () => {
  const { api, calls } = fakeApi('')
  await internals.runSongChain({ api, brief: '测试', melodySeed: [60, 'x'] })
  const compose = calls.find((call) => call.op === 'compose')
  assert.equal(compose.args.melodySeed, undefined)
})

test('产物 URL 会带上工程真实目录', { skip }, () => {
  const dir = internals.projectDirOfCurrent({ file: 'C:/ws/.music-hub/demo/project.json' }, '')
  assert.equal(dir, 'C:/ws/.music-hub/demo')
  const url = internals.buildArtifactsUrl('demo', dir)
  assert.ok(url.includes('project='))
  assert.ok(internals.buildAudioUrl('demo', dir, 'mix.wav').includes('file=mix.wav'))
})
