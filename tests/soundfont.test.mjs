import assert from 'node:assert/strict'
import test from 'node:test'
import { bundledSoundfont, bundledSoundfontExists, recommendPrograms, soundfontAdvice } from '../lib/soundfont.js'

test('the bundled GeneralUser GS soundfont is detected', () => {
  assert.equal(bundledSoundfontExists(), true)
  const font = bundledSoundfont()
  assert.ok(font !== null)
  assert.match(font.name, /GeneralUser/)
  assert.ok(font.bytes > 1024 * 1024, 'bytes: ' + font.bytes)
})

test('advice reports the bundled font and the missing synth separately', () => {
  const text = soundfontAdvice({ dialectId: 'maqam-rast', probe: { fluidsynthReady: false, fluidsynth: { hint: '未安装' } } })
  assert.match(text, /已随包附带/)
  assert.match(text, /GeneralUser/)
  const ready = soundfontAdvice({ dialectId: 'maqam-rast', probe: { fluidsynthReady: true, soundfont: 'x.sf2' } })
  assert.match(ready, /已就绪/)
  assert.ok(recommendPrograms('maqam-rast').length === 5)
})
