import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { applyPlan } from '../lib/store.js'
import { renderStem, writeWav } from '../lib/synth.js'
import { estimateTempo, fitToGrid, learnFeel, onsetEnvelope, pickOnsets } from '../lib/onsets.js'
import { buildAbc, buildMusicXml, midiToPitch, validateAbc } from '../lib/musicxml.js'
import { analyzeProsody, chineseRhymeKey, chineseRhymeReport, parsePinyin, stressIndexOf } from '../lib/prosody.js'
import { runOperation } from '../index.js'

const ctx = { get: () => undefined }

/** Render a swung 8th-note drum loop with a known swing ratio. */
function swingLoop(dir, ratio, options) {
  const input = options || {}
  const bpm = input.bpm || 120
  const ppq = 480
  const bars = input.bars || 8
  const notes = []
  for (let bar = 0; bar < bars; bar += 1) {
    for (let quarter = 0; quarter < 4; quarter += 1) {
      const on = bar * 4 * ppq + quarter * ppq
      notes.push({ tick: on, midi: 36, dur: 90, velocity: 110 })
      notes.push({ tick: on, midi: 42, dur: 60, velocity: 70 })
      notes.push({ tick: Math.round(on + ratio * ppq), midi: 42, dur: 60, velocity: 60 })
    }
  }
  const stem = renderStem(notes, { kind: 'drums', bpm, ppq, totalTicks: bars * 4 * ppq })
  const file = join(dir, 'swing-' + String(ratio).replace('.', '') + '.wav')
  writeWav(file, stem)
  return file
}

test('learning a groove recovers tempo and swing from audio', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'feel-'))
  try {
    for (const ratio of [0.5, 0.58, 0.62, 0.667]) {
      const file = swingLoop(dir, ratio)
      const learned = await learnFeel(file, { seconds: 10 })
      assert.equal(learned.ok, true, learned.error)
      assert.ok(Math.abs(learned.bpm - 120) < 2.4, 'bpm ' + learned.bpm + ' for swing ' + ratio)
      assert.ok(Math.abs(learned.swing8 - ratio) <= 0.02, 'swing ' + learned.swing8 + ' vs ' + ratio)
      assert.ok(learned.confidence >= 0.5)
      assert.equal(learned.template.feel, 'learned')
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('noise is rejected instead of producing a fake groove', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'feel-noise-'))
  try {
    const frames = Math.round(44100 * 3)
    const buffer = { left: new Float32Array(frames), right: new Float32Array(frames), sampleRate: 44100 }
    let seed = 12345
    for (let index = 0; index < frames; index += 1) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const value = ((seed / 0x7fffffff) * 2 - 1) * 0.3
      buffer.left[index] = value
      buffer.right[index] = value
    }
    const file = join(dir, 'noise.wav')
    writeWav(file, buffer)
    const learned = await learnFeel(file, { seconds: 3 })
    assert.equal(learned.ok, false)
    assert.match(learned.error, /没有检测到稳定律动|无法估计速度|不够稳/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('onset envelope and grid fitting are pure and deterministic', () => {
  const sampleRate = 22050
  const samples = new Float32Array(sampleRate)
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.sin((2 * Math.PI * 220 * index) / sampleRate) * 0.4
  const envelope = onsetEnvelope(samples, sampleRate, {})
  assert.ok(envelope.frames > 0)
  const onsets = pickOnsets(envelope, {})
  assert.ok(Array.isArray(onsets))
  const tempo = estimateTempo(envelope.flux, envelope.frameRate, {})
  assert.ok(tempo.bpm === null || (tempo.bpm > 50 && tempo.bpm < 200))
  const grid = fitToGrid([{ time: 0 }, { time: 0.5 }, { time: 1 }, { time: 1.5 }], 120)
  assert.equal(grid.confidence > 0, true)
  assert.ok(grid.swing8 >= 0.5 && grid.swing8 <= 0.75)
})

test('MusicXML carries melody, chord symbols and lyrics', () => {
  const plan = buildPlan({ title: 'Score', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }], bpm: 100 })
  const composition = compose({ plan })
  const xml = buildMusicXml({ composition, title: 'Score', lyricsText: 'hello world this is a test of the score today' })
  assert.equal(xml.ok, true)
  assert.match(xml.xml, /^<\?xml version="1.0"/)
  assert.match(xml.xml, /<score-partwise version="4.0">/)
  assert.match(xml.xml, /<part-list>/)
  assert.equal((xml.xml.match(/<measure /g) || []).length, xml.measures)
  assert.match(xml.xml, /<attributes>/)
  assert.match(xml.xml, /<divisions>480<\/divisions>/)
  assert.match(xml.xml, /<harmony><root><root-step>[A-G]/)
  assert.match(xml.xml, /<lyric number="1">/)
  assert.ok(xml.bytes > 1000)
  const pitch = midiToPitch(61)
  assert.deepEqual({ step: pitch.step, alter: pitch.alter, octave: pitch.octave }, { step: 'C', alter: 1, octave: 4 })
})

test('ABC export validates and has the header a reader needs', () => {
  const composition = compose({ plan: buildPlan({ title: 'Abc', genre: 'pop', structure: [{ kind: 'verse', bars: 2 }, { kind: 'chorus', bars: 2 }] }) })
  const abc = buildAbc({ composition, title: 'Abc' })
  assert.equal(abc.ok, true)
  const check = validateAbc(abc.abc)
  assert.equal(check.ok, true, check.problems.join('；'))
  assert.match(abc.abc, /^X:1$/m)
  assert.match(abc.abc, /^M:4\/4$/m)
  assert.match(abc.abc, /^K:/m)
  assert.match(abc.abc, /"/)
})

test('prosody detects stressed syllables that never land on a strong beat', () => {
  const melody = [
    { tick: 0, midi: 60, dur: 240 },
    { tick: 480, midi: 62, dur: 960 },
    { tick: 1440, midi: 64, dur: 240 },
    { tick: 1920, midi: 65, dur: 960 },
  ]
  const aligned = analyzeProsody({ words: ['hello', 'world', 'again', 'now'], melody })
  assert.equal(aligned.ok, true)
  assert.ok(aligned.score > 0 && aligned.score <= 100)
  assert.ok(aligned.findings.some((entry) => entry.ruleId.startsWith('prosody/')))
  assert.equal(stressIndexOf('begin'), 1, 'verb prefix shifts stress')
  assert.equal(stressIndexOf('the'), 0)

  const allWeak = analyzeProsody({ words: ['the', 'of', 'to', 'a'], melody })
  assert.ok(allWeak.score < aligned.score, 'function words on strong beats must score lower')
})

test('Chinese rhyme uses pinyin finals, not characters', () => {
  assert.equal(parsePinyin('tian').final, 'ian')
  assert.equal(chineseRhymeKey('jian').category, '言前')
  const report = chineseRhymeReport(['an', 'jian', 'tian', 'yang', 'qing'])
  const categories = report.groups.map((group) => group.category)
  assert.ok(categories.includes('言前'))
  assert.ok(categories.includes('江阳'))
  assert.equal(report.unknown.length, 0)
  const mixed = chineseRhymeReport(['an', '天'])
  assert.equal(mixed.unknown.length, 1, 'a character cannot be a rhyme key')
  assert.match(mixed.note, /拼音/)
})

test('notation and prosody actions write files through the operation table', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wave3-'))
  try {
    applyPlan(dir, buildPlan({ title: 'Wave Three', genre: 'pop', structure: [{ kind: 'verse', bars: 4 }, { kind: 'chorus', bars: 4 }] }))
    const notation = await runOperation(ctx, 'notation', { projectPath: dir, slug: 'wave-three' })
    assert.equal(notation.ok, true, notation.error)
    assert.ok(notation.notation.measures >= 8)
    assert.equal(notation.notation.abcValid, true)
    const xmlFile = readFileSync(join(dir, '.music-hub', 'wave-three', 'score.musicxml'), 'utf8')
    assert.match(xmlFile, /score-partwise/)
    const abcFile = readFileSync(join(dir, '.music-hub', 'wave-three', 'score.abc'), 'utf8')
    assert.equal(validateAbc(abcFile).ok, true)

    const prosody = await runOperation(ctx, 'prosody', { projectPath: dir, slug: 'wave-three', lyrics: 'hello world again now', pinyin: ['an', 'jian', 'tian'] })
    assert.equal(prosody.ok, true, prosody.error)
    assert.equal(typeof prosody.score, 'number')
    assert.ok(Array.isArray(prosody.chinese.groups))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
