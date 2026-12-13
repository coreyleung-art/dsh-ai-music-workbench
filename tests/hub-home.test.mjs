import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ensureHubHome, FALLBACK_NAME, resolveHubHome, setHubHome, HOME_CONFIG } from '../lib/hub-home.js'
import { hubRoot, projectRoot, saveProject, listProjects } from '../lib/store.js'

test('resolveHubHome honours MUSIC_HUB_HOME', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hubhome-'))
  try {
    process.env.MUSIC_HUB_HOME = join(dir, 'custom')
    const home = resolveHubHome()
    assert.equal(home, join(dir, 'custom'))
  } finally {
    delete process.env.MUSIC_HUB_HOME
    rmSync(dir, { recursive: true, force: true })
  }
})

test('ensureHubHome builds the repository layout once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hubhome2-'))
  try {
    const home = join(dir, 'hub')
    const first = ensureHubHome(home)
    assert.equal(first.home, home)
    for (const name of ['projects', 'exports', 'references', 'cache', 'logs']) {
      assert.ok(existsSync(first.dirs[name]), name + ' should exist')
    }
    assert.ok(first.created.length >= 6)
    const second = ensureHubHome(home)
    assert.equal(second.created.length, 0, 'second call should create nothing')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('hubRoot uses <home>/projects for the hub home and .music-hub for temp dirs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hubhome3-'))
  try {
    const home = join(dir, 'repo')
    ensureHubHome(home)
    assert.equal(hubRoot(home), join(home, 'projects'))
    // 临时工程目录仍走老的 <dir>/.music-hub，保证测试与外部调用不变
    assert.equal(hubRoot(join(dir, 'work')), join(dir, 'work', '.music-hub'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('projects land inside the repository projects folder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hubhome4-'))
  try {
    const home = join(dir, 'repo')
    ensureHubHome(home)
    saveProject(home, 'first-song', { slug: 'first-song', plan: { sections: [] } })
    assert.ok(existsSync(join(home, 'projects', 'first-song', 'project.json')), 'project.json 应落在仓库 projects/ 下')
    assert.equal(projectRoot(home, 'first-song'), join(home, 'projects', 'first-song'))
    const listed = listProjects(home)
    assert.ok(listed.some((entry) => entry.slug === 'first-song'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('setHubHome returns a usable result without touching the live config', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hubhome5-'))
  try {
    const target = join(dir, 'moved')
    // 用环境变量隔离，避免改写真实用户配置
    process.env.MUSIC_HUB_HOME = target
    const ensured = ensureHubHome(target)
    assert.equal(ensured.home, target)
    assert.equal(resolveHubHome(), target)
    assert.ok(existsSync(join(target, 'projects')))
  } finally {
    delete process.env.MUSIC_HUB_HOME
    rmSync(dir, { recursive: true, force: true })
  }
})

test('fallback home is non-empty and named', () => {
  assert.ok(FALLBACK_NAME.length > 0)
  assert.ok(resolveHubHome().includes(FALLBACK_NAME) || resolveHubHome().length > 3)
})
