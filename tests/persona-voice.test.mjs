import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { buildPrompts } from '../lib/prompt.js'
import { PERSONAS, fitPersonaToVoice } from '../lib/persona.js'

test('a persona replaces the guessed vocal description in the prompt', () => {
  const plan = buildPlan({ title: 'Persona Prompt', genre: 'pop', vocal: 'female alto, breathy' })
  const plain = buildPrompts({ plan, engine: 'suno-v5.5' })
  const withPersona = buildPrompts({ plan, engine: 'suno-v5.5', persona: PERSONAS['midnight-radio'] })
  assert.ok(!plain.style.text.includes('late-night radio'), 'baseline has no persona line')
  assert.ok(withPersona.style.text.includes('late-night radio'), 'persona line lands in the style box: ' + withPersona.style.text)
  assert.ok(withPersona.style.used <= (withPersona.engine.styleMax || 1000))
})

test('a measured voice still outranks the persona', () => {
  const plan = buildPlan({ title: 'Voice Wins', genre: 'pop' })
  const voice = { profile: { promptLine: 'measured alto 196 Hz', melodyRange: [55, 72] } }
  const prompts = buildPrompts({ plan, engine: 'suno-v5.5', voice, persona: PERSONAS['neon-android'] })
  assert.ok(prompts.style.text.includes('measured alto'), 'measured voice wins')
  assert.ok(!prompts.style.text.includes('android'), 'persona line is dropped when the voice is measured')
})

test('persona register is clamped to the measured voice range', () => {
  const narrow = fitPersonaToVoice('cinematic-hero', { profile: { melodyRange: [55, 72] } })
  assert.equal(narrow.ok, true)
  assert.equal(narrow.originalShift, -3)
  assert.notEqual(narrow.shift, narrow.originalShift, 'the persona shift is pulled to fit the voice')
  assert.equal(narrow.clamp, true)
  // The persona band is wider than the measured range, so it is centred rather than forced to one side.
  const bandLow = 60 + narrow.shift
  const bandHigh = 79 + narrow.shift
  assert.ok(bandLow <= 55 && bandHigh >= 72, 'centred band still covers the voice')
  assert.ok(narrow.warnings.some((entry) => entry.ruleId === 'persona/register-fit'))

  const wide = fitPersonaToVoice('cinematic-hero', { profile: { melodyRange: [45, 84] } })
  assert.equal(wide.clamp, false, 'a wide range accepts the persona shift as is')
  assert.equal(wide.shift, wide.originalShift)

  assert.equal(fitPersonaToVoice('nope', { profile: { melodyRange: [55, 72] } }).ok, false)
  assert.equal(fitPersonaToVoice('cinematic-hero', {}).ok, false, 'no voice profile is an error')
})
