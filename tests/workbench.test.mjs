import assert from 'node:assert/strict'
import { mkdtempSync, existsSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { buildPlan, barsToSeconds } from '../lib/plan.js'
import { buildPrompts } from '../lib/prompt.js'
import { countSyllables, parseLyrics, qcLyrics, syllables } from '../lib/lyrics.js'
import { writeStructureMidi, midiSummary } from '../lib/midi.js'
import { checkDelivery } from '../lib/delivery.js'
import { applyPlan, exportProject, listProjects, loadProject, addTake, saveProject } from '../lib/store.js'
import { analyzeAudio, compareToTargets } from '../lib/audio.js'
import { cadenceOf, chordsForSection, parseKey } from '../lib/harmony.js'
import { compose } from '../lib/compose.js'
import { writeCompositionMidi } from '../lib/midi.js'
import { prosody, rhymeKey, rhymeSchemeOf, rhymeSuggestions, weakEnding } from '../lib/rhyme.js'
import { craft } from '../lib/lyricist.js'
import { analyzeVoice, compareVoices } from '../lib/voice.js'
import { DIALECTS, findDialect, listDialects } from '../lib/dialects.js'
import {
  analyzeProgression, diatonicChords, identifyKey, inferScaleFromKey, parseChordSymbol,
  pitchHistogram, scaleOf, spellScale, transposeNotes,
} from '../lib/theory.js'

const GOOD_LYRICS = [
  '[Verse 1]',
  'Streetlights hum on the empty lane',
  'I count the wires and the window rain',
  'Every doorway keeps a name',
  'And none of them are mine again',
  '[Chorus]',
  'Midnight avenue, carry me through',
  'Every red light turns into blue',
  'Midnight avenue, nothing to prove',
  'I keep the engine running for you',
  '[Verse 2]',
  'Coffee cold on the passenger seat',
  'Radio static keeps the time',
  'I drive past the places we used to meet',
  'And leave the quiet behind',
  '[Bridge]',
  'If the signal ever breaks',
  'I will drive the long way home',
  '[Chorus]',
  'Midnight avenue, carry me through',
  'Every red light turns into blue',
  'Midnight avenue, nothing to prove',
  'I keep the engine running for you',
].join('\n')

test('plan is deterministic and internally consistent', () => {
  const first = buildPlan({ title: 'Neon Mile', genre: 'synthwave' })
  const second = buildPlan({ title: 'Neon Mile', genre: 'synthwave' })
  assert.equal(JSON.stringify(first.sections), JSON.stringify(second.sections))
  assert.equal(first.spec.bpm, 108)
  assert.equal(first.totals.bars, 72)
  assert.equal(first.sections.length, 9)
  const sum = first.sections.reduce((total, section) => total + section.seconds, 0)
  assert.ok(Math.abs(sum - first.totals.seconds) < 0.2, 'section seconds must add up')
  assert.ok(Math.abs(barsToSeconds(72, 108) - first.totals.seconds) < 0.2)
  assert.equal(first.curve.length, 9)
  assert.ok(first.sections.every((section) => section.energy >= 5 && section.energy <= 100))
  assert.equal(first.arrangement.sections.length, 9)
  assert.equal(first.sections[0].layers.drums, 'off')
  assert.equal(first.sections.find((section) => section.kind === 'chorus').layers.drums, 'on')
})

test('plan scales bars when a duration target is far from the preset', () => {
  const plan = buildPlan({ title: 'Short', genre: 'pop', durationSec: 90 })
  assert.ok(plan.notes.some((note) => note.includes('时长目标')))
  assert.ok(plan.totals.seconds > 60 && plan.totals.seconds < 115, 'scaled duration should approach the target, got ' + plan.totals.seconds)
  assert.ok(plan.sections.every((section) => section.bars % 2 === 0 && section.bars >= 2))
})

test('plan accepts an explicit structure and rejects unknown kinds', () => {
  const plan = buildPlan({ title: 'Custom', genre: 'house', structure: [{ kind: 'intro', bars: 8 }, { kind: 'drop', bars: 16 }] })
  assert.equal(plan.sections.length, 2)
  assert.equal(plan.totals.bars, 24)
  const fallback = buildPlan({ title: 'Custom', genre: 'house', structure: [{ kind: 'nonsense', bars: 8 }] })
  assert.equal(fallback.totals.bars, 72)
})

test('style prompt respects the engine budget and collapses synonyms', () => {
  const plan = buildPlan({ title: 'Test', genre: 'pop', mood: ['intimate', 'breathy', 'warm'] })
  const prompts = buildPrompts({ plan, engine: 'suno-v5.5' })
  assert.ok(prompts.style.used <= 1000)
  assert.match(prompts.style.text, /pop/)
  assert.match(prompts.style.text, /104 BPM/)
  assert.ok(prompts.style.removed.length >= 1, 'breathy should collapse into intimate')
  assert.equal(prompts.style.limit, 1000)
  assert.equal(prompts.engine.limitsSource, 'documented')
})

test('lyric box uses the section-tag dialect of each engine', () => {
  const plan = buildPlan({ title: 'Test', genre: 'pop' })
  const suno = buildPrompts({ plan, engine: 'suno-v5.5' })
  assert.match(suno.lyrics.text, /\[VERSE 1 8\]/)
  assert.match(suno.lyrics.text, /\[CHORUS \d 8\]/)
  assert.equal(suno.lyrics.filled, false)
  assert.ok(suno.lyrics.placeholders > 0)
  const udio = buildPrompts({ plan, engine: 'udio-v4' })
  assert.match(udio.lyrics.text, /\[Verse 1\]/)
  assert.doesNotMatch(udio.lyrics.text, /\[VERSE 1 8\]/)
})

test('provided lyrics are mapped into the lyric box by section order', () => {
  const plan = buildPlan({
    title: 'Test',
    genre: 'synthwave',
    structure: [{ kind: 'verse', bars: 8 }, { kind: 'chorus', bars: 8 }, { kind: 'verse', bars: 8 }, { kind: 'bridge', bars: 8 }, { kind: 'chorus', bars: 8 }],
  })
  const prompts = buildPrompts({ plan, engine: 'suno-v5.5', lyricsText: GOOD_LYRICS, cues: true })
  assert.equal(prompts.lyrics.placeholders, 0)
  assert.equal(prompts.lyrics.filled, true)
  assert.match(prompts.lyrics.text, /Streetlights hum on the empty lane/)
  assert.match(prompts.lyrics.text, /If the signal ever breaks/)
  assert.match(prompts.lyrics.text, /\(energy/)
})

test('negative prompt is capped by engine support', () => {
  const plan = buildPlan({ title: 'Test', genre: 'pop', avoid: ['drums', 'choir', 'autotune', 'distortion', 'reverb'] })
  const suno = buildPrompts({ plan, engine: 'suno-v5.5' })
  assert.equal(suno.negative.items.length, 4)
  assert.ok(suno.warnings.some((entry) => entry.ruleId === 'prompt/negatives-capped'))
  const ace = buildPrompts({ plan, engine: 'ace-step-1.5' })
  assert.equal(ace.negative.items.length, 0)
  assert.ok(ace.warnings.some((entry) => entry.ruleId === 'prompt/negatives-unsupported'))
})

test('syllable counting handles common English shapes', () => {
  assert.equal(syllables('love'), 1)
  assert.equal(syllables('little'), 2)
  assert.equal(syllables('table'), 2)
  assert.equal(syllables('night'), 1)
  assert.equal(syllables('beautiful'), 3)
  assert.equal(syllables('lo-ove'), 2)
  assert.equal(countSyllables('Walking through the rain tonight'), 7)
  assert.equal(countSyllables('月光落在窗台上'), 7)
})

test('lyric QC scores a structured lyric and reports per-section data', () => {
  const plan = buildPlan({ title: 'Midnight Avenue', genre: 'synthwave' })
  const report = qcLyrics({ text: GOOD_LYRICS, plan, spec: plan.spec })
  assert.ok(report.score > 60, 'expected a usable score, got ' + report.score)
  assert.ok(report.stats.lines >= 16)
  assert.ok(report.sections.length >= 4)
  assert.ok(report.sections.every((section) => section.target.length === 2))
  assert.ok(report.findings.every((entry) => typeof entry.ruleId === 'string'))
  assert.ok(['ready', 'revise', 'rework'].includes(report.verdict))
})

test('lyric QC flags missing tags, bias words, and clichés', () => {
  const bare = qcLyrics({ text: 'neon ghost in the heart of gold\nwe are unstoppable tonight' })
  assert.ok(bare.findings.some((entry) => entry.ruleId === 'lyrics/section-tag-missing'))
  assert.ok(bare.findings.some((entry) => entry.ruleId === 'lyrics/model-bias-words'))
  assert.ok(bare.findings.some((entry) => entry.ruleId === 'lyrics/cliche'))
  assert.notEqual(bare.verdict, 'ready')
})

test('parseLyrics keeps cues out of the lyric lines', () => {
  const parsed = parseLyrics('[Verse 1]\n(first verse, sparse)\nHello there\n[Chorus]\nSing it')
  assert.equal(parsed.sections.length, 2)
  assert.equal(parsed.sections[0].lines.length, 1)
  assert.equal(parsed.sections[0].cues.length, 1)
  assert.equal(parsed.sections[0].kind, 'verse')
})

test('structure MIDI is a valid format-0 file with markers', () => {
  const plan = buildPlan({ title: 'Neon Mile', genre: 'synthwave' })
  const buffer = writeStructureMidi({ bpm: plan.spec.bpm, sections: plan.sections, title: 'Neon Mile' })
  assert.equal(buffer.subarray(0, 4).toString('latin1'), 'MThd')
  assert.equal(buffer.readUInt32BE(4), 6)
  assert.equal(buffer.readUInt16BE(8), 0, 'format 0')
  assert.equal(buffer.readUInt16BE(10), 1, 'one track')
  assert.equal(buffer.readUInt16BE(12), 480, 'ppq')
  assert.equal(buffer.subarray(14, 18).toString('latin1'), 'MTrk')
  const tail = buffer.subarray(buffer.length - 3)
  assert.deepEqual([...tail], [0xff, 0x2f, 0x00])
  assert.ok(buffer.includes(Buffer.from('Chorus 1', 'utf8')))
  const summary = midiSummary({ bpm: 108, sections: plan.sections })
  assert.equal(summary.markers, plan.sections.length + 1)
})

test('delivery gate blocks an empty release and passes a complete one', () => {
  const plan = buildPlan({ title: 'Neon Mile', genre: 'synthwave' })
  const blocked = checkDelivery({ plan, delivery: {} })
  assert.equal(blocked.verdict, 'blocked')
  assert.ok(blocked.findings.some((entry) => entry.ruleId === 'delivery/writers-missing'))
  assert.ok(blocked.findings.some((entry) => entry.ruleId === 'delivery/ai-disclosure'))

  const ready = checkDelivery({
    plan,
    delivery: {
      title: 'Neon Mile',
      artist: 'Test Artist',
      isrc: 'US-ABC-26-00001',
      iswc: 'T1234567890',
      releaseDate: '2026-12-01',
      explicit: false,
      aiInvolved: true,
      disclosure: { label: 'ai-generated', destinations: ['spotify', 'youtube'] },
      licenseAcknowledged: true,
      writers: [{ name: 'A', role: 'composer', share: 60 }, { name: 'B', role: 'lyricist', share: 40 }],
      artwork: { widthPx: 3000, heightPx: 3000, format: 'jpg' },
      lyrics: GOOD_LYRICS,
    },
    qc: { verdict: 'ready', score: 90, stats: { lines: 16 } },
    audio: { ok: true, loudnessMeasured: true, loudness: { integrated: -14 }, headline: { gainToReference: 0 } },
  })
  assert.equal(ready.verdict, 'ready', JSON.stringify(ready.findings))
  assert.equal(ready.counts.block, 0)
})

test('delivery gate rejects a malformed ISRC and unbalanced splits', () => {
  const plan = buildPlan({ title: 'X', genre: 'pop' })
  const gate = checkDelivery({
    plan,
    delivery: {
      title: 'X', artist: 'Y', isrc: 'ABC123',
      writers: [{ name: 'A', role: 'composer', share: 80 }],
      aiInvolved: false,
    },
  })
  assert.ok(gate.findings.some((entry) => entry.ruleId === 'delivery/isrc-format' && entry.severity === 'block'))
  assert.ok(gate.findings.some((entry) => entry.ruleId === 'delivery/splits-sum'))
  assert.ok(!gate.findings.some((entry) => entry.ruleId === 'delivery/ai-disclosure'), 'aiInvolved false must not require disclosure')
})

test('project store round-trips, lists, and exports a pack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'music-hub-'))
  try {
    const plan = buildPlan({ title: 'Neon Mile', genre: 'synthwave', brief: 'night drive' })
    const saved = applyPlan(dir, plan)
    assert.equal(saved.slug, 'neon-mile')
    assert.equal(loadProject(dir, 'neon-mile').plan.spec.bpm, 108)
    assert.equal(listProjects(dir).length, 1)

    const withLyrics = loadProject(dir, 'neon-mile')
    withLyrics.lyrics = GOOD_LYRICS
    withLyrics.qc = qcLyrics({ text: GOOD_LYRICS, plan, spec: plan.spec })
    saveProject(dir, 'neon-mile', withLyrics)

    const added = addTake(dir, 'neon-mile', { engine: 'suno-v5.5', seed: 42, audioPath: 'a.wav', keep: true })
    assert.equal(added.ok, true)
    assert.equal(added.takes.length, 1)

    const out = exportProject(dir, 'neon-mile')
    assert.equal(out.ok, true)
    for (const name of ['plan.md', 'prompts/suno-v5.5.md', 'lyrics.txt', 'lyrics-qc.md', 'energy.svg', 'structure.mid', 'README.md']) {
      const file = join(out.dir, name)
      assert.ok(existsSync(file), 'missing export: ' + name)
      assert.ok(statSync(file).size > 0, 'empty export: ' + name)
    }
    const planMarkdown = readFileSync(join(out.dir, 'plan.md'), 'utf8')
    assert.match(planMarkdown, /## 结构/)
    assert.match(planMarkdown, /Neon Mile/)
    assert.equal(readFileSync(join(out.dir, 'structure.mid')).subarray(0, 4).toString('latin1'), 'MThd')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('loudness comparison maps gain direction correctly', () => {
  const platforms = compareToTargets(-9, -1.6)
  const spotify = platforms.find((entry) => entry.id === 'spotify')
  assert.equal(spotify.gainDb, -5)
  assert.equal(spotify.verdict, 'trim')
  const apple = platforms.find((entry) => entry.id === 'apple-music')
  assert.equal(apple.gainDb, -7)
  const quiet = compareToTargets(-20, -3).find((entry) => entry.id === 'spotify')
  assert.equal(quiet.verdict, 'boost')
  const peaky = compareToTargets(-14, -0.1).find((entry) => entry.id === 'spotify')
  assert.equal(peaky.verdict, 'peak-risk')
})

test('audio analysis measures a generated tone with ffmpeg', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'music-audio-'))
  const file = join(dir, 'tone.wav')
  try {
    try {
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-af', 'volume=-12dB', '-ac', '2', '-ar', '44100', file], { timeout: 60000 })
    } catch {
      return // ffmpeg unavailable: the manual verification covers this path
    }
    const report = await analyzeAudio(file)
    assert.equal(report.ok, true, report.error)
    assert.ok(report.loudnessMeasured, 'expected a measured LUFS value')
    assert.ok(report.loudness.integrated < 0 && report.loudness.integrated > -70)
    assert.equal(report.format.sampleRate, 44100)
    assert.equal(report.format.channels, 2)
    assert.ok(Math.abs(report.format.durationSec - 3) < 0.2)
    assert.equal(report.platforms.length, 7)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('harmony spells the key correctly and resolves at the end', () => {
  const key = parseKey('F# minor')
  assert.equal(key.tonicPc, 6)
  assert.equal(key.mode, 'minor')
  const chords = chordsForSection({ key, bars: 8, degrees: [0, 5, 2, 6] })
  assert.deepEqual(chords.map((chord) => chord.name), ['F#m', 'D', 'A', 'E'])
  assert.deepEqual(chords.map((chord) => chord.roman), ['i', 'VI', 'III', 'VII'])
  const voicing = chords[0].notes
  assert.equal(voicing.length, 3)
  assert.ok(voicing.every((note) => note > 40 && note < 80), 'voicing stays in a singable register')
  assert.equal(cadenceOf([{ degree: 4 }, { degree: 0 }]).type, 'authentic')
})

test('composition is deterministic and syllable-aligned', () => {
  const plan = buildPlan({ title: 'Neon Mile', genre: 'synthwave' })
  const lyrics = '[Verse 1]\nStreetlights hum on the empty lane\nI trace the wires in the rain\n[Chorus]\nMidnight avenue, carry me through\n'
  const first = compose({ plan, lyricsText: lyrics })
  const second = compose({ plan, lyricsText: lyrics })
  assert.equal(first.ok, true)
  assert.equal(JSON.stringify(first.sections[1].melody), JSON.stringify(second.sections[1].melody), 'same input, same melody')
  assert.equal(first.key.tonicPc, 6)
  assert.equal(first.sections[first.sections.length - 1].cadence.type, 'authentic', 'last section resolves on the tonic')
  const verse = first.sections.find((section) => section.kind === 'verse')
  assert.ok(verse.melody.length >= 8, 'verse melody follows the lyric syllables')
  assert.ok(verse.melody.every((note) => note.midi >= 55 && note.midi <= 76))
  assert.ok(verse.bass.length > 0 && verse.drums.length > 0)
  const chorus = first.sections.find((section) => section.kind === 'chorus')
  assert.ok(chorus.melody.filter((note) => note.syllable !== '').length >= 8)
})

test('composition MIDI is format 1 with five tracks and a tempo event', () => {
  const plan = buildPlan({ title: 'Neon Mile', genre: 'pop' })
  const composition = compose({ plan })
  const { buffer, summary } = writeCompositionMidi(composition)
  assert.equal(buffer.subarray(0, 4).toString('latin1'), 'MThd')
  assert.equal(buffer.readUInt16BE(8), 1, 'format 1')
  assert.equal(buffer.readUInt16BE(10), 5, 'five tracks')
  assert.equal(summary.tracks, 5)
  assert.ok(summary.melodyNotes > 0)
  assert.ok(summary.drumHits > 0)
  let tempoFound = false
  for (let index = 0; index < buffer.length - 4; index += 1) {
    if (buffer[index] === 0xff && buffer[index + 1] === 0x51 && buffer[index + 2] === 0x03) { tempoFound = true; break }
  }
  assert.ok(tempoFound, 'tempo meta event present')
})

test('rhyme engine groups sounds and finds slant rhymes', () => {
  assert.equal(rhymeKey('night'), rhymeKey('light'))
  assert.equal(rhymeKey('blue'), rhymeKey('you'))
  const night = rhymeSuggestions('night', { limit: 5 })
  assert.ok(night.perfect.includes('light'))
  assert.ok(!night.perfect.includes('night'), 'never suggests the word itself')
  const home = rhymeSuggestions('home', { limit: 5 })
  assert.ok(home.perfect.includes('roam') || home.perfect.includes('dome'))
  const scheme = rhymeSchemeOf(['Streetlights hum on the empty lane', 'I trace the wires in the rain'])
  assert.equal(scheme.scheme.length, 2)
  assert.ok(scheme.coverage > 0)
})

test('prosody flags weak endings and long stress runs', () => {
  assert.equal(weakEnding('I keep the engine running home'), null)
  assert.equal(weakEnding('I keep the engine running for').word, 'for')
  assert.equal(weakEnding('carry me through to you'), null, 'pronouns are acceptable line endings')
  const report = prosody('I trace the wires in the rain')
  assert.equal(typeof report.pattern, 'string')
  assert.ok(report.longestRun >= 1)
  const strained = prosody('the the the the')
  assert.equal(strained.flagged, true)
})

test('craft suggests hooks, rewrites, and rhyme options', () => {
  const plan = buildPlan({ title: 'Midnight Avenue', genre: 'pop' })
  const text = '[Verse 1]\nAnd I will keep the engine running for you tonight\n[Chorus]\nMidnight avenue, carry me through\nEvery red light turns into blue\n'
  const report = craft({ text, title: 'Midnight Avenue', plan })
  assert.equal(report.ok, true)
  assert.ok(report.hooks.length >= 3)
  assert.ok(report.hooks.some((hook) => hook.containsTitle))
  assert.ok(report.rewrites.length >= 1, 'the oversized verse line should be flagged')
  const rewrite = report.rewrites[0]
  assert.ok(rewrite.toSyllables <= rewrite.fromSyllables)
  assert.ok(rewrite.edits.length > 0)
  assert.ok(report.rhymeOptions.length >= 1)
  assert.ok(report.sections.every((section) => typeof section.scheme === 'string'))
})

test('voice analysis recovers pitch and timbre from synthetic signals', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'music-voice-'))
  const low = join(dir, 'a220.wav')
  const high = join(dir, 'a440.wav')
  try {
    try {
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=3', '-ar', '8000', '-ac', '1', low], { timeout: 60000 })
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-ar', '8000', '-ac', '1', high], { timeout: 60000 })
    } catch {
      return // ffmpeg unavailable
    }
    const a = await analyzeVoice(low)
    assert.equal(a.ok, true, a.error)
    assert.ok(Math.abs(a.pitch.medianHz - 220) < 8, 'expected ~220 Hz, got ' + a.pitch.medianHz)
    assert.equal(a.pitch.medianNote, 'A3')
    assert.ok(a.timbre.centroidHz > 100 && a.timbre.centroidHz < 500)
    assert.equal(a.frames.voicedRatio, 100)
    const b = await analyzeVoice(high)
    const comparison = compareVoices(a, b)
    assert.equal(comparison.delta.semitones, 12)
    assert.equal(comparison.verdict, 'different-voice')
    assert.equal(compareVoices(a, a).verdict, 'same-voice')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
