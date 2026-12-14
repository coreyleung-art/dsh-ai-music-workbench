// 端到端验证"客户端算出的路径 → 服务端解析 → 磁盘上真的有 mix.wav"这条链
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'

const reactDir = process.env.SEMANTIC_REACT_DIR || 'C:/Users/YOUR_USERNAME/Documents/deepseek-harness/default-workspace/connector-hub'
const probe = createRequire(reactDir + '/noop.js')
const React = probe('react')
const code = readFileSync('client.js', 'utf8')
let captured = null
const loader = { load: (spec) => { captured = spec } }
const fakeRequire = (name) => { if (name === 'react') return React; throw new Error('unexpected ' + name) }
new Function('window', 'require', code)({ __ModuleLoader__: loader, setTimeout, localStorage: undefined }, fakeRequire)
const internals = captured.factory(fakeRequire).__internals

// 不要写死用户名（脱敏会改成占位符，这条就是要读真实磁盘的）；用 homedir 拼回来
const ROOT = join(homedir(), '.dsh', 'profiles', 'desktop').replaceAll('\\', '/')
const SLUG = '夜路驾车-霓虹与雨-克制的怀旧'

test('客户端把工程文件路径还原成根目录', () => {
  const file = ROOT + '/.music-hub/' + SLUG + '/project.json'
  assert.equal(internals.projectRootOf({ file }, ''), ROOT)
})

test('产物 URL 带上根目录与 slug（服务端据此再拼 .music-hub）', () => {
  const url = internals.buildArtifactsUrl(SLUG, ROOT)
  assert.ok(url.includes('slug='))
  assert.ok(url.includes('project='))
  assert.ok(url.includes(encodeURIComponent(ROOT)))
})

test('按服务端同样的拼法，磁盘上确实有 mix.wav 且大于 20MB', () => {
  const projectFile = join(ROOT, '.music-hub', SLUG, 'project.json')
  assert.equal(existsSync(projectFile), true, 'project.json 应存在')
  const mix = join(ROOT, '.music-hub', SLUG, 'mix.wav')
  assert.equal(existsSync(mix), true, 'mix.wav 应存在')
  const size = statSync(mix).size
  assert.ok(size > 20 * 1024 * 1024, 'mix.wav 应大于 20MB，实际 ' + size)
})

test('音频 URL 指向同名文件', () => {
  const url = internals.buildAudioUrl(SLUG, ROOT, 'mix.wav')
  assert.ok(url.includes('file=mix.wav'))
  assert.ok(url.includes('slug=' + encodeURIComponent(SLUG)))
})
