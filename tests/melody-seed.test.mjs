// 哼唱种子：melodySeed 应该改写第一个非器乐段落的主旋律，且吸附到调内音
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'

const plan = buildPlan({ title: 'Seed Test', genre: 'pop', bpm: 120, key: 'C major' })

function melodyOf(result, kind) {
  const section = result.sections.find((entry) => entry.kind === kind)
  return section === undefined ? [] : section.melody
}

function messages(result) {
  return (result.warnings || []).map((entry) => String(entry && entry.message ? entry.message : entry))
}

test('melodySeed 改写第一个非器乐段落，音数与种子一致', () => {
  const seed = [60, 62, 64, 67]
  const out = compose({ plan, melodySeed: seed })
  assert.equal(out.ok, true)
  const first = out.sections.find((section) => section.instrumental !== true)
  const melody = first.melody.filter((note) => note.syllable === '')
  assert.ok(melody.length >= 4, '应该至少落 4 个音，实际 ' + melody.length)
  const pcs = melody.slice(0, 4).map((note) => ((note.midi % 12) + 12) % 12)
  assert.deepEqual(pcs, [0, 2, 4, 7], 'C D E G 的音级')
  assert.ok(messages(out).some((text) => text.includes('哼唱种子')), '应记录来源警告')
})

test('没有 melodySeed 时行为不变（不会出现种子警告）', () => {
  const out = compose({ plan })
  assert.equal(out.ok, true)
  assert.equal(messages(out).some((text) => text.includes('哼唱种子')), false)
})

test('走出人声音域的音被换八度拉回范围', () => {
  const out = compose({ plan, melodySeed: [30, 31, 33, 95] })
  assert.equal(out.ok, true)
  const first = out.sections.find((section) => section.instrumental !== true)
  const melody = first.melody.filter((note) => note.syllable === '')
  assert.ok(melody.length >= 2)
  for (const note of melody.slice(0, 4)) {
    assert.ok(note.midi >= 40 && note.midi <= 96, '越界音应被移八度：' + note.midi)
  }
})

test('种子太短（<2 音）时忽略，不报错', () => {
  const out = compose({ plan, melodySeed: [60] })
  assert.equal(out.ok, true)
  assert.equal(messages(out).some((text) => text.includes('哼唱种子')), false)
})

test("seedSections='vocal'：每种歌唱段落各用一次种子，器乐段不动", () => {
  const out = compose({ plan, melodySeed: [60, 62, 64, 67], seedSections: 'vocal' })
  assert.equal(out.ok, true)
  const seeded = messages(out).filter((text) => text.includes('哼唱种子'))
  assert.ok(seeded.length >= 2, '至少主歌与副歌各一条，实际 ' + seeded.length)
  const kinds = new Set(out.sections.filter((section) => section.instrumental !== true).map((section) => section.kind))
  assert.ok(seeded.length <= kinds.size, '同类型段落不该重复写种子')
  const intro = out.sections.find((section) => section.instrumental === true)
  if (intro !== undefined) {
    assert.equal(intro.melody.length > 0, true, '器乐段仍应生成旋律')
  }
})

test("默认 seedSections='first' 只有一条种子警告", () => {
  const out = compose({ plan, melodySeed: [60, 62, 64, 67] })
  assert.equal(messages(out).filter((text) => text.includes('哼唱种子')).length, 1)
})
