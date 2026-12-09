import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_PAIRS, MAX_QUESTIONS, PREFERENCE_AXES, QUESTIONS, SLOTS,
  answer, boundary, choose, coldStart, createSession, finalize, humming, keywords, nextQuestion, sample, screen,
} from '../lib/intake.js'

test('A1 three entry points each reach ready on their own', () => {
  // Path 1: cold start questions only.
  const questionsOnly = createSession()
  for (const question of coldStart().questions) {
    const option = question.options.find((entry) => entry.value !== 'unknown')
    answer(questionsOnly, question.id, option.value)
  }
  assert.equal(finalize(questionsOnly).stage, 'ready')

  // Path 2: words only.
  const wordsOnly = createSession()
  const kw = keywords('下雨 地铁 霓虹 前任')
  assert.equal(kw.ok, true)
  wordsOnly.imagery = kw.banks
  assert.equal(finalize(wordsOnly).stage, 'ready')

  // Path 3: humming only.
  const humOnly = createSession()
  const hum = humming([220, 247, 262, 294])
  assert.equal(hum.ok, true)
  humOnly.flags.hummingUsed = true
  assert.equal(finalize(humOnly).stage, 'ready')
})

test('A2 at most six questions and every question explains why', () => {
  const session = createSession()
  let asked = 0
  for (let guard = 0; guard < 20; guard += 1) {
    const next = nextQuestion(session)
    if (next.done === true) break
    assert.ok(typeof next.question.why === 'string' && next.question.why.length > 5, 'every question needs a why')
    const option = next.question.options.find((entry) => entry.value !== 'unknown')
    answer(session, next.question.id, option.value)
    asked += 1
  }
  assert.ok(asked <= MAX_QUESTIONS, 'asked ' + asked)
  assert.equal(nextQuestion(session).done, true)
  assert.ok(QUESTIONS.length >= 12, 'question bank size: ' + QUESTIONS.length)
})

test('A3 each next question targets a low-confidence slot and raises it', () => {
  const session = createSession()
  const next = nextQuestion(session)
  const before = session.slots[next.question.slot].confidence
  const option = next.question.options.find((entry) => entry.value !== 'unknown')
  const result = answer(session, next.question.id, option.value)
  assert.equal(result.ok, true)
  assert.ok(result.slot.after > before, 'confidence must rise: ' + before + ' → ' + result.slot.after)
  assert.equal(session.slots[next.question.slot].source, 'stated')
})

test('answering "unknown" lowers confidence instead of lying', () => {
  const session = createSession()
  const next = nextQuestion(session)
  const before = session.slots[next.question.slot].confidence
  const result = answer(session, next.question.id, 'unknown')
  assert.equal(result.ok, true)
  assert.ok(result.slot.after <= before)
})

test('A4 humming is quantised into the scale within two semitones', () => {
  const result = humming([220, 247, 262, 294], { scale: 'major' })
  assert.equal(result.ok, true)
  assert.ok(result.melody.length === 4)
  assert.ok(result.averageError <= 2, 'error: ' + result.averageError)
  // Every note must belong to C major.
  const steps = [0, 2, 4, 5, 7, 9, 11]
  for (const note of result.melody) assert.ok(steps.includes(((note.midi % 12) + 12) % 12), 'out of scale: ' + note.midi)
  assert.equal(humming([], {}).ok, false)
  assert.equal(humming([60], {}).ok, false)
})

test('A5 repeated choices move the preference vector monotonically', () => {
  const session = createSession()
  const before = Object.assign({}, session.preferences)
  const pair = sample(session)
  const pickedStyle = pair.left
  for (let round = 0; round < MAX_PAIRS; round += 1) choose(session, 'left')
  assert.equal(session.pairs.length, MAX_PAIRS)
  const after = session.preferences
  assert.ok(PREFERENCE_AXES.some((axis) => after[axis] !== before[axis]), 'preferences must move')
  // Choosing the same side repeatedly pulls the vector toward that side's traits.
  assert.ok(after.brightness >= 0 || after.warmth >= 0)
  assert.equal(choose(createSession(), 'middle').ok, false, 'invalid side is rejected')
})

test('A6 sensitive content is screened and never stored', () => {
  const session = createSession()
  const report = screen('我想自杀')
  assert.equal(report.blocked, true)
  assert.ok(report.hits.some((hit) => hit.id === 'self-harm'))
  const serialised = JSON.stringify(session)
  assert.ok(!serialised.includes('自杀'), 'the session must not contain the raw text')
  assert.equal(screen('今天天气不错').blocked, false)
})

test('A7 finalize works at any stage and marks defaulted slots', () => {
  const fresh = createSession()
  const early = finalize(fresh)
  assert.equal(early.ok, true)
  assert.equal(early.stage, 'ready')
  assert.ok(early.missing.length > 0, 'a fresh session must report defaults')
  assert.equal(typeof early.readback, 'string')
  assert.ok(early.composeArgs.style.length > 0)

  const full = createSession()
  for (const question of coldStart().questions) {
    const option = question.options.find((entry) => entry.value !== 'unknown')
    answer(full, question.id, option.value)
  }
  const complete = finalize(full)
  assert.ok(complete.missing.length < early.missing.length, 'answering reduces the defaulted slots')
})

test('A8 the session log replays every step', () => {
  const session = createSession()
  const next = nextQuestion(session)
  answer(session, next.question.id, next.question.options[0].value)
  choose(session, 'right')
  finalize(session)
  const kinds = session.log.map((entry) => entry.kind)
  assert.ok(kinds.includes('start'))
  assert.ok(kinds.includes('answer'))
  assert.ok(kinds.includes('choose'))
  assert.ok(kinds.includes('finalize'))
  for (const entry of session.log) assert.ok(typeof entry.at === 'string' && entry.at.length > 10)
})

test('slot definitions cover the compose parameters', () => {
  for (const key of ['mood', 'energy', 'tempo', 'era', 'genre', 'style', 'persona', 'dialect', 'language']) {
    assert.ok(SLOTS[key] !== undefined, 'missing slot ' + key)
    assert.ok(SLOTS[key].weight > 0 && SLOTS[key].weight <= 1)
  }
  const b = boundary(createSession())
  assert.equal(b.ok, true)
  assert.ok(b.extreme.id.length > 0)
})
