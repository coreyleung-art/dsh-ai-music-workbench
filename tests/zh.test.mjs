import assert from 'node:assert/strict'
import test from 'node:test'
import { finalOf, jyutpingOf, jyutpingOfText, pinyinOf, rhymeFromText, tonefree, zhDataStatus } from '../lib/zh.js'

test('bundled Chinese data is present', () => {
  const status = zhDataStatus()
  assert.equal(status.pinyin.available, true)
  assert.equal(status.jyutping.available, true)
  assert.match(status.pinyin.license, /MIT/)
  assert.match(status.jyutping.license, /CC BY/)
})

test('characters resolve to pinyin and finals', () => {
  assert.equal(pinyinOf('天'), 'tiān')
  assert.equal(pinyinOf('心'), 'xīn')
  assert.equal(pinyinOf('a'), null, 'non-Han characters have no pinyin')
  assert.equal(tonefree('tiān'), 'tian')
  assert.equal(finalOf('tian'), 'ian')
  assert.equal(finalOf('xin'), 'in')
  assert.equal(finalOf('yu'), 'v')
})

test('Chinese rhyme comes from characters, no pinyin input needed', () => {
  const report = rhymeFromText('天边风心')
  assert.equal(report.ok, true)
  assert.equal(report.count, 4)
  const categories = report.groups.map((group) => group.category)
  assert.ok(categories.includes('言前'), '天/边 are 言前')
  assert.ok(categories.includes('中东'), '风 is 中东')
  const same = rhymeFromText('天边')
  assert.equal(same.groups.length, 1, '天 and 边 share a rhyme category')
  assert.equal(rhymeFromText('abc').ok, false)
})

test('characters resolve to Jyutping for Cantonese', () => {
  assert.equal(jyutpingOf('天'), 'tin1')
  assert.equal(jyutpingOf('心'), 'sam1')
  const line = jyutpingOfText('天心')
  assert.equal(line.length, 2)
  assert.ok(line.every((entry) => typeof entry.jyutping === 'string'))
  assert.equal(jyutpingOf('a'), null)
})
