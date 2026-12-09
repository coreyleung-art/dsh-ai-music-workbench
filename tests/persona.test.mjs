import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { getPatch } from '../lib/patches.js'
import { getPatch as _unused } from '../lib/patches.js'
import { PERSONAS, TRAITS, applyPersona, comparePersonas, listPersonas, patchesForTraits, resolvePersona, validatePersonas } from '../lib/persona.js'

void _unused

test('eight personas are complete and inside the trait range', () => {
  const check = validatePersonas()
  assert.equal(check.ok, true, check.problems.join('；'))
  assert.equal(check.count, 8)
  for (const persona of Object.values(PERSONAS)) {
    for (const trait of TRAITS) {
      const value = Number(persona.traits[trait])
      assert.ok(Number.isFinite(value) && value >= 0 && value <= 1, persona.id + '.' + trait)
    }
    assert.ok(Array.isArray(persona.articulation))
    assert.ok(typeof persona.promptLine === 'string' && persona.promptLine.length > 10)
  }
})

test('free text resolves to a persona by keywords', () => {
  assert.equal(resolvePersona('霓虹 赛博 仿生 机器人').persona.id, 'neon-android')
  assert.equal(resolvePersona('摇篮 童声 哄睡').persona.id, 'lullaby-child')
  assert.equal(resolvePersona('industrial distorted metal').persona.id, 'industrial-voice')
  assert.equal(resolvePersona('midnight-radio').persona.id, 'midnight-radio', 'an id resolves directly')
  assert.equal(resolvePersona('完全无关的一句话').ok, false)
  assert.equal(resolvePersona('').ok, false)
})

test('traits drive the patch choice', () => {
  const bright = patchesForTraits({ warmth: 0.2, brightness: 0.9, grit: 0.6, space: 0.6, intimacy: 0.2 })
  const warm = patchesForTraits({ warmth: 0.9, brightness: 0.2, grit: 0.1, space: 0.4, intimacy: 0.8 })
  assert.notDeepEqual(bright, warm, 'opposite traits must not pick the same patches')
  // The bright persona should land on a brighter pad than the warm one.
  assert.ok(getPatch(bright.chords).cutoff >= getPatch(warm.chords).cutoff, bright.chords + ' vs ' + warm.chords)
  for (const patches of [bright, warm]) {
    for (const stem of ['chords', 'melody', 'bass', 'counter', 'drums']) {
      assert.ok(getPatch(patches[stem]) !== null, stem + ' must resolve to a real patch')
    }
  }
})

test('applying a persona rewrites patches and shifts the register', () => {
  const plan = buildPlan({ title: 'Persona', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }] })
  const composition = compose({ plan })
  const applied = applyPersona(composition, 'lullaby-child')
  assert.equal(applied.ok, true, applied.error)
  assert.equal(applied.composition.persona, 'lullaby-child')
  assert.deepEqual(applied.composition.patches, applied.patches)
  const shift = applied.persona.register
  if (shift !== 0) {
    const before = composition.sections[0].melody[0].midi
    const after = applied.composition.sections[0].melody[0].midi
    assert.equal(after, before + shift)
    assert.ok(applied.warnings.some((entry) => entry.ruleId === 'persona/register'))
  }
  assert.equal(applyPersona(composition, 'nope').ok, false)
  assert.equal(applyPersona(null, 'lullaby-child').ok, false)
})

test('personas differ measurably on the trait axes', () => {
  const cmp = comparePersonas('lullaby-child', 'industrial-voice')
  assert.equal(cmp.ok, true)
  assert.ok(cmp.distance > 1, 'distance ' + cmp.distance)
  assert.ok(cmp.patches.changedStems.length >= 2, 'at least two stems change')
  const same = comparePersonas('lullaby-child', 'lullaby-child')
  assert.equal(same.distance, 0)
  assert.equal(same.patches.changedStems.length, 0)
})

test('compose accepts a persona and reports it', () => {
  const plan = buildPlan({ title: 'Persona Compose', genre: 'pop', structure: [{ kind: 'chorus', bars: 2 }] })
  const hero = compose({ plan, persona: 'cinematic-hero' })
  assert.ok(hero.persona !== null && hero.persona !== undefined)
  assert.equal(hero.persona.id, 'cinematic-hero')
  assert.equal(hero.patches.melody, patchesForTraits(PERSONAS['cinematic-hero'].traits).melody)
  assert.ok(hero.warnings.some((entry) => entry.ruleId === 'compose/persona'))

  const neon = compose({ plan, persona: '霓虹 赛博' })
  assert.equal(neon.persona.id, 'neon-android', 'a description works too')
  assert.notDeepEqual(hero.patches, neon.patches, 'two personas must not produce the same timbres')

  const plain = compose({ plan })
  assert.equal(plain.persona, null)
  assert.ok(listPersonas().length === 8)
})
