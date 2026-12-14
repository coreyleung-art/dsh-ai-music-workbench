// 哼唱调性检测 + 乐器中文名 + 照哼唱作曲不再每次一样
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { humming } from '../lib/intake.js'
import { listPatches } from '../lib/patches.js'

test('哼唱调性检测：C 大调哼唱被识别出来，平移到 D 大调后仍在大调音阶里', () => {
  // C 大调：C D E G A（60,62,64,67,69）
  const report = humming([60, 62, 64, 67, 69], { scale: 'major', tonicPc: 2 })
  assert.equal(report.ok, true)
  assert.ok(report.detected, '缺 detected')
  assert.equal(report.detected.scaleId, 'major')
  assert.equal(report.detected.tonicPc, 0, '应识别为 C 大调，实际 ' + JSON.stringify(report.detected))
  assert.equal(report.transposeSemitones, 2, '应整体上移 2 半音到 D')
  const dMajor = [0, 2, 4, 6, 7, 9, 11]
  for (const note of report.melody) {
    assert.ok(dMajor.includes((((note.midi - 2) % 12) + 12) % 12), '量化后应在 D 大调：' + note.midi)
  }
})

test('哼唱音程轮廓被保留（不是逐音随便吸附）', () => {
  const hummed = [60, 64, 67, 62, 65]
  const report = humming(hummed, { scale: 'major', tonicPc: 2 })
  const raw = hummed.slice(1).map((value, index) => Math.sign(value - hummed[index]))
  const got = report.melody.slice(1).map((note, index) => Math.sign(note.midi - report.melody[index].midi))
  assert.equal(got.length, raw.length)
  assert.deepEqual(got, raw, '移调后音程方向应保持不变')
})

test('每个乐器 patch 都有中文名，listPatches 会返回它', () => {
  const patches = listPatches()
  assert.equal(patches.length, 16)
  for (const patch of patches) {
    assert.ok(typeof patch.labelZh === 'string' && patch.labelZh !== '', patch.id + ' 缺中文名')
    assert.equal(/[A-Za-z]/.test(patch.labelZh), false, patch.id + ' 中文名里还有英文：' + patch.labelZh)
  }
})

test('「照哼唱作曲」每次换 variantSeed（否则每次产出一样）', () => {
  const client = readFileSync('client.js', 'utf8')
  const at = client.indexOf("'照哼唱作曲'")
  assert.ok(at > 0)
  const call = client.slice(at - 400, at)
  assert.ok(call.includes('variantSeed: freshVariantSeed()'), '照哼唱作曲没带新种子')
})

test('哼唱分支：默认最短 0.14 秒，并剔除低频噪声音', () => {
  const index = readFileSync('index.js', 'utf8')
  assert.ok(index.includes("notesFromFile(String(args.path), { minDurationSec: Number(args.minDurationSec) || 0.14 })"), '默认最短时长没有改')
  assert.ok(index.includes('const keptNotes = traced.notes.filter((note) => Number(note.midi) >= 42)'), '没剔除低频噪声音')
})
