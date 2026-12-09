import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { buildMusicXml } from '../lib/musicxml.js'
import { bundledVerovioExists, readSvgFile, renderScoreFile, renderScoreSvg, scoreStatus, svgSize } from '../lib/score.js'

test('the bundled Verovio toolkit is present', () => {
  const status = scoreStatus()
  assert.equal(status.bundledAvailable, true)
  assert.equal(bundledVerovioExists(), true)
  assert.match(status.license, /LGPL/)
})

test('MusicXML renders to a real SVG', async () => {
  const plan = buildPlan({ title: 'Score', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] })
  const composition = compose({ plan })
  const built = buildMusicXml({ composition, title: 'Score' })
  assert.equal(built.ok, true, built.error)
  const rendered = await renderScoreSvg(built.xml)
  assert.equal(rendered.ok, true, rendered.error)
  assert.ok(rendered.bytes > 5000, 'svg bytes: ' + rendered.bytes)
  assert.ok(rendered.svg.startsWith('<svg'))
  assert.equal(rendered.pages, 1)
  const size = svgSize(rendered.svg)
  assert.ok(size !== null && size.width > 100 && size.height > 10)
})

test('invalid input fails with a readable error, not a throw', async () => {
  const empty = await renderScoreSvg('')
  assert.equal(empty.ok, false)
  assert.match(empty.error, /MusicXML/)
  const junk = await renderScoreSvg('<not-musicxml/>')
  assert.equal(junk.ok, false)
  assert.ok(typeof junk.error === 'string' && junk.error.length > 0)
})

test('a composition renders to a file that can be read back', async () => {
  const plan = buildPlan({ title: 'Score File', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] })
  const composition = compose({ plan })
  const out = await renderScoreFile(composition, '.test-score.svg', { title: 'Score File' })
  assert.equal(out.ok, true, out.error)
  assert.ok(out.bytes > 5000)
  const read = readSvgFile(out.path)
  assert.equal(read.ok, true)
  assert.ok(read.svg.includes('</svg>'))
  assert.ok(read.size.width > 100)
})
