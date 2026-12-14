import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const index = readFileSync('index.js', 'utf8')

test('compose 会把哼唱种子的时长与加厚开关存进工程', () => {
  assert.ok(index.includes('durations: Array.isArray(args.melodySeedDur)'), '没存逐音时长')
  assert.ok(index.includes('arrange: { double: args.double === true, harmony: args.harmony === true },') || index.includes('arrange: { double: args.double === true, harmony: args.harmony === true }'), '没存加厚开关')
})

test('render 会读存下来的种子、时长、加厚开关与选定种子（否则重新渲会丢旋律）', () => {
  assert.ok(index.includes('const storedSeed = found.project.composition'), '没读 storedSeed')
  assert.ok(index.includes('melodySeed: storedNotes.length >= 2 ? storedNotes : undefined'), 'render 没传种子')
  assert.ok(index.includes('melodySeedDur: storedDurations.length === storedNotes.length'), 'render 没传时长')
  assert.ok(index.includes("seedSections: storedSeed !== null && storedSeed.sections === 'vocal' ? 'vocal' : undefined"), 'render 没传种子范围')
  assert.ok(index.includes('double: storedArrange !== null ? storedArrange.double === true : false'), 'render 没带八度叠奏')
  assert.ok(index.includes('harmony: storedArrange !== null ? storedArrange.harmony === true : false'), 'render 没带和声线')
  assert.ok(index.includes('Number(found.project.composition.chosenSeed)'), 'render 没带选定种子')
})
