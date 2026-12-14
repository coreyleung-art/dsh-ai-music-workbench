import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { renderCompositionAudio } from '../lib/render.js'

const plan = buildPlan({ title: 'Arrange', genre: 'pop', bpm: 120, key: 'C major' })
const choruses = (result) => result.sections.filter((section) => section.kind === 'chorus')

test('副歌八度叠奏：chorus 旋律多出一层高八度，主歌不动', () => {
  const base = compose({ plan, variantSeed: 3 })
  const on = compose({ plan, variantSeed: 3, double: true })
  const [b] = choruses(base)
  const [f] = choruses(on)
  const octaves = f.melody.filter((note) => note.layer === 'octave')
  assert.ok(octaves.length >= b.melody.length, '应至少多出 chorus 的每个主音一个八度')
  assert.equal(f.melody.length, b.melody.length * 2, 'chorus 旋律音数应翻倍')
  for (const note of octaves) assert.ok(note.midi >= 60 && note.midi <= 90, '八度层不应越界：' + note.midi)
  assert.equal(on.sections.find((section) => section.kind === 'verse').melody.length, base.sections.find((section) => section.kind === 'verse').melody.length, '主歌不应被加厚')
  assert.equal(on.arrange.double, true)
})

test('副歌和声线：counter 轨出现调内三度下行，且不越过主旋律', () => {
  const on = compose({ plan, variantSeed: 3, harmony: true })
  const [chorus] = choruses(on)
  assert.ok(chorus.counter.length >= 8, 'chorus 应有和声线')
  for (const note of chorus.counter) assert.equal(note.layer, 'harmony')
  const base = compose({ plan, variantSeed: 3 })
  assert.equal(choruses(base)[0].counter.length, 0, '不开 harmony 时不应有 counter')
  // 和声音应低于同刻的主旋律音
  const melodyAt = new Map(chorus.melody.filter((note) => note.layer !== 'octave').map((note) => [note.tick, note.midi]))
  for (const note of chorus.counter) {
    const anchor = melodyAt.get(note.tick)
    if (anchor !== undefined) assert.ok(note.midi < anchor, '和声音应低于主旋律：' + note.midi + ' vs ' + anchor)
  }
  assert.equal(on.arrange.harmony, true)
})

test('默认不加厚：不传 double/harmony 时与旧行为一致', () => {
  const result = compose({ plan, variantSeed: 3 })
  assert.equal(result.arrange.double, false)
  assert.equal(result.arrange.harmony, false)
  assert.equal(choruses(result)[0].melody.some((note) => note.layer === 'octave'), false)
})

test('渲染会多出 counter 分轨（和声线单独成轨）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'arrange-'))
  const result = compose({ plan, variantSeed: 3, double: true, harmony: true })
  const rendered = renderCompositionAudio(result, dir, { keepStems: true })
  assert.equal(rendered.ok, true)
  assert.ok(rendered.stems.some((stem) => stem.id === 'counter'), '应有 counter stem')
  assert.ok(readdirSync(join(dir, 'stems')).includes('counter.wav'))
})

test('结构里没有歌唱段时，哼唱种子会明确警告“没有落点”', () => {
  const instrumentalOnly = buildPlan({ title: 'NoVocal', genre: 'pop', bpm: 120, key: 'C major', structure: [{ kind: 'outro', bars: 8 }] })
  const result = compose({ plan: instrumentalOnly, melodySeed: [60, 62, 64, 67], variantSeed: 1 })
  assert.ok(result.warnings.some((warning) => warning.ruleId === 'compose/melody-seed-unused'), '没有警告种子没落点')
})
