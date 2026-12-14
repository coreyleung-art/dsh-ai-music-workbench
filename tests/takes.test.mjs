// 每次生成 = 独立片段：变体种子与 take 快照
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

test('take 可删除、可设为当前（不给 take 对象时也要走对分支）', () => {
  const index = readFileSync('index.js', 'utf8')
  assert.ok(index.includes("args.takeAction === 'remove'"), '缺 remove 分支')
  assert.ok(index.includes("args.takeAction === 'promote'"), '缺 promote 分支')
  assert.ok(index.includes('rmSync(file, { force: true })'), 'remove 没删文件')
  assert.ok(index.includes("copyFileSync(source, join(dir, 'mix.wav'))"), 'promote 没覆盖 mix.wav')
  assert.ok(index.includes('const explicitAction = args.takeAction'), '缺"不给 take 对象也能 remove/promote"的守卫')
  assert.ok(index.includes("recordTrace(found.project, { stage: 'take'"), 'take 操作没进生产记录')
})

test('A/B 对比：保留进度切边，行内提供 A/B/设为当前/删除', () => {
  assert.ok(code.includes('compareTimeRef.current = Number(audio.currentTime)'), '切边时没记进度')
  assert.ok(code.includes('try { audio.currentTime = compareTimeRef.current }'), '切边后没恢复进度')
  assert.ok(code.includes("设为 A"), '缺设为 A')
  assert.ok(code.includes("设为 B"), '缺设为 B')
  assert.ok(code.includes("设为当前"), '缺设为当前')
  assert.ok(code.includes("takeAction: 'promote'"), '没有调 promote')
  assert.ok(code.includes("takeAction: 'remove'"), '没有调 remove')
})

test('take 操作按钮在标题行（播放器上方），右栏自带滚动', () => {
  const opsAt = code.indexOf("div('mwb-take-ops'")
  const audioAt = code.indexOf("button(takePlaying === String(take.id)")
  assert.ok(opsAt > 0, '缺 mwb-take-ops 分组')
  assert.ok(audioAt > 0, '找不到 take 的自定义试听按钮')
  assert.ok(opsAt < audioAt, '操作按钮应在试听按钮之前渲染，播放时才不会被挤走')
  assert.equal(code.includes("div('mwb-row', { key: 'ops' }, ["), false, '音频下方不应再有第二份按钮')
  assert.ok(code.includes('.mwb-rail{grid-row:2;display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);align-self:start;max-height:calc(100vh - 96px);overflow-y:auto'), '右栏要能独立滚动')
})

test('take 行用我们自己的播放器（不依赖浏览器原生 audio 的 ⋮ 菜单）', () => {
  assert.ok(code.includes('function toggleTake(take)'), '缺 toggleTake')
  assert.ok(code.includes("button(takePlaying === String(take.id) ? '⏸ 停止' : '▶ 试听'"), '缺自建试听按钮')
  // take 行不再渲染原生 controls 的 audio（那个 ⋮ 菜单只有浏览器自己的下载/播放）
  assert.equal(code.includes("className: 'mwb-audio is-clip',\n                controls: true,\n                preload: 'none',\n                src: buildAudioUrl(current.slug, projectDirNow(), String(take.audioPath || ''))"), false, 'take 行里还留着原生 audio controls')
  // 试听按钮在 ops 组里，和删除同一行
  const opsAt = code.indexOf("div('mwb-take-ops'")
  const playAt = code.indexOf("button(takePlaying === String(take.id)", opsAt)
  assert.ok(opsAt > 0 && playAt > opsAt, '试听按钮应在 take 标题行的操作组里')
})

test('删除正在播的片段会立刻停声音；并有固定在卡片标题的停止按钮', () => {
  assert.ok(code.includes('function stopTake()'), '缺 stopTake')
  assert.ok(code.includes('if (takePlaying === String(payload.id)) stopTake()'), '删除时没停正在播的 take')
  assert.ok(code.includes("button('⏹ 停止播放', stopTake"), '缺固定停止按钮')
  assert.ok(code.includes("正在放 ' + String(takePlaying)"), '缺“正在放”状态提示')
  // 卸载时清理：避免关面板后声音继续
  assert.ok(code.includes('try { audio.pause() } catch { /* 忽略 */ }'), '缺卸载停播')
  // 换工程时也要停（take 属于上一个工程）
  assert.ok(code.includes('// 换工程/重开项目时，正在试听的 take 必须停'), '缺换工程停播')
})
