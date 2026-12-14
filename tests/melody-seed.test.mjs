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

test('低频噪声音（如 36/43 = 65–98Hz）被丢掉，不再折成旋律音', () => {
  const noisy = [36, 36, 60, 62, 64, 64, 64, 43, 62, 62, 60, 64]
  // 36/36 是 65Hz 长音、43 是 98Hz 短促音——都来自呼吸/桌面震动
  const durations = [0.10, 0.12, 0.57, 0.58, 0.22, 0.22, 0.23, 0.08, 0.13, 0.20, 0.40, 0.37]
  const out = compose({ plan, melodySeed: noisy, melodySeedDur: durations, seedSections: 'first' })
  const first = out.sections.find((section) => section.instrumental !== true)
  const seeded = first.melody.filter((note) => note.syllable === '')
  assert.ok(seeded.length > 0)
  // 36 折成 59 才是 bug；这里要求第一个音来自 60（C4 附近）而不是噪声折算出来的音
  const firstPc = ((seeded[0].midi % 12) + 12) % 12
  assert.ok([0, 2, 4, 7].includes(firstPc), '首个音应来自 60/62/64/67，实际 ' + seeded[0].midi)
  // 12 个音里 3 个是噪声（36/36/43），应只剩 9 个
  assert.equal(seeded.length, 9, '噪声音应被丢弃，实际 ' + seeded.length)
})

test('给逐音时长时步长跟着哼唱节奏走，不给则回到等时值', () => {
  const seed = [60, 62, 64, 67]
  const fast = [0.2, 0.2, 0.2, 0.2]
  const slow = [1.2, 1.2, 1.2, 1.2]
  const sectionOf = (result) => result.sections.find((entry) => entry.instrumental !== true).melody.filter((note) => note.syllable === '')
  const a = sectionOf(compose({ plan, melodySeed: seed, melodySeedDur: fast, seedSections: 'first' }))
  const b = sectionOf(compose({ plan, melodySeed: seed, melodySeedDur: slow, seedSections: 'first' }))
  assert.ok(a.length >= 2 && b.length >= 2)
  const gapA = a[1].tick - a[0].tick
  const gapB = b[1].tick - b[0].tick
  assert.ok(gapB > gapA, '慢哼唱应得到更大的步长：' + gapA + ' vs ' + gapB)
  assert.ok(gapA >= 120, '最小步长不低于十六分音符')
})
