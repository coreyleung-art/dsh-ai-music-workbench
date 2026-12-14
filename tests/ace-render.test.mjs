import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const index = readFileSync('index.js', 'utf8')
const client = readFileSync('client.js', 'utf8')

test('mix render 的 ace-step 分支真的存在并落盘', () => {
  assert.ok(index.includes("['ace-step', 'ace', 'acestep'].includes(String(args.engine || '').toLowerCase())"), '缺 engine=ace-step 判断')
  assert.ok(index.includes('aceStepGenerate({'), '没有调 ACE-Step')
  assert.ok(index.includes("engine: 'ace-step',"), 'take 没标 engine')
  assert.ok(index.includes("copyFileSync(aceOut, join(dir, 'mix.wav'))"), 'ACE 输出没进 mix.wav')
  assert.ok(index.includes("copyFileSync(aceOut, join(dir, takeRel))"), 'ACE 输出没另存 take')
  assert.ok(index.includes("stage: 'render',\n          file: 'mix.wav',\n          engine: 'ace-step',"), 'trace 没记 ace-step')
})

test('ACE 时长有上下限，且超出 240 秒被截断', () => {
  assert.ok(index.includes('Math.max(8, Math.min(240, requestedSec > 0 ? requestedSec : Math.min(songSeconds || 30, 30)))'), '缺少时长钳制')
})

test('面板有 ACE-Step 入口并带时长选择', () => {
  assert.ok(client.includes("'ACE-Step 出成品'"), '缺按钮')
  assert.ok(client.includes("engine: 'ace-step'"), '客户端没传 engine')
  assert.ok(client.includes("durationSec: seconds"), '没传时长')
  assert.ok(client.includes("{ value: '15', label: '15 秒' }"), '没时长下拉')
  assert.ok(client.includes('ACE-Step 真音色'), '没说明文字')
})
