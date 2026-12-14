import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const index = readFileSync('index.js', 'utf8')
const client = readFileSync('client.js', 'utf8')

test('render 时音色覆盖：项目里存的 < 本次传入的，未知 id 忽略', () => {
  assert.ok(index.includes('const patchArgs = args.patches !== null && typeof args.patches === \'object\' ? args.patches : null'), '缺 patch 覆盖')
  assert.ok(index.includes("if (typeof id === 'string' && id !== '' && getPatch(id) !== null) clean[stem] = id"), '未知 patch 没被过滤')
  assert.ok(index.includes("composition.patches = Object.assign({}, composition.patches || {}, clean)"), '没写回 composition.patches')
  assert.ok(index.includes('found.project.patches = clean'), '没记住这次选择')
  assert.ok(index.includes('patches: composition.patches || null'), 'trace 没记音色')
})

test('面板音色选择：四个轨道下拉 + 按族过滤 + 换音色重渲染', () => {
  assert.ok(client.includes("api('patches', { topic: 'list' })"), '没拉取 patch 清单')
  assert.ok(client.includes("const families = { chords: ['pad', 'pluck'], melody: ['lead', 'air', 'pluck'], bass: ['bass'], drums: ['kit'] }"), '没按轨道过滤音色')
  assert.ok(client.includes('旋律音色：默认'), '缺旋律下拉')
  assert.ok(client.includes('和弦音色：默认'), '缺和弦下拉')
  assert.ok(client.includes('贝斯音色：默认'), '缺贝斯下拉')
  assert.ok(client.includes('鼓组音色：默认'), '缺鼓组下拉')
  assert.ok(client.includes("run('mix', { slug: current.slug, topic: 'render', keepStems: false, patches }"), '换音色没走 render')
  assert.ok(client.includes('patches: selectedPatches(),'), '微调重跑没带音色')
})

test('哼唱之后能选「这条旋律由哪种乐器演奏」并带进生成链路', () => {
  assert.ok(client.includes('这条旋律由谁演奏'), '缺哼唱乐器选择 UI')
  assert.ok(client.includes('function pickHumPatch('), '缺 pickHumPatch')
  assert.ok(client.includes("window.localStorage.getItem('music-hub:humPatch')"), '选择没记住')
  assert.ok(client.includes("['lead', 'air', 'pluck'].includes(String(item.family))"), '乐器下拉没按族过滤')
  assert.ok(client.includes("patches: humPatch === '' ? undefined : { melody: humPatch }"), '链路没传乐器')
  assert.ok(client.includes("patches: { melody: humPatch } }, '用所选乐器渲染')"), '照哼唱作曲没按所选乐器渲染')
  assert.ok(client.includes("const mixExtra = Object.assign({ topic: 'render', keepStems: true }"), '链路 mix 没带 patches')
})
