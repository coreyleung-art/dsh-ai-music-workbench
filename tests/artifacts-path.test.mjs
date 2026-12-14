// 产物路径解析的单元测试：工程在哪个目录，产物就去哪查。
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

test('projectDirOfCurrent 从 project.json 路径反推目录', { skip }, () => {
  const dir = internals.projectDirOfCurrent(
    { file: 'C:/Users/YOUR_USERNAME/.dsh/profiles/desktop/.music-hub/夜路驾车/project.json' },
    'F:/AI-Music-Hub/projects',
  )
  assert.equal(dir, 'C:/Users/YOUR_USERNAME/.dsh/profiles/desktop/.music-hub/夜路驾车')
})

test('projectDirOfCurrent 兼容反斜杠 Windows 路径', { skip }, () => {
  const dir = internals.projectDirOfCurrent({ file: 'C:\\ws\\.music-hub\\demo\\project.json' }, '')
  assert.equal(dir, 'C:/ws/.music-hub/demo')
})

test('projectDirOfCurrent 没 file 时退回界面目录', { skip }, () => {
  assert.equal(internals.projectDirOfCurrent(null, 'F:/AI-Music-Hub/projects'), 'F:/AI-Music-Hub/projects')
  assert.equal(internals.projectDirOfCurrent({ slug: 'x' }, 'F:/x'), 'F:/x')
  assert.equal(internals.projectDirOfCurrent(null, undefined), '')
})

test('buildArtifactsUrl 带 project 时编码正确', { skip }, () => {
  const url = internals.buildArtifactsUrl('夜路驾车', 'C:/a b/.music-hub/夜路驾车')
  assert.ok(url.startsWith('/music-hub/artifacts?slug='))
  assert.ok(url.includes('&project=C%3A%2Fa%20b%2F.music-hub%2F%E5%A4%9C%E8%B7%AF%E9%A9%BE%E8%BD%A6'))
})

test('buildArtifactsUrl 没有 project 时不追加参数', { skip }, () => {
  assert.equal(internals.buildArtifactsUrl('demo', ''), '/music-hub/artifacts?slug=demo')
  assert.equal(internals.buildArtifactsUrl('demo', undefined), '/music-hub/artifacts?slug=demo')
})

test('buildAudioUrl 同时带 slug、file、project', { skip }, () => {
  const url = internals.buildAudioUrl('demo', 'C:/ws/.music-hub/demo', 'mix.wav')
  assert.ok(url.includes('slug=demo'))
  assert.ok(url.includes('file=mix.wav'))
  assert.ok(url.includes('project='))
})
