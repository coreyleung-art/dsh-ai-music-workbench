// Audio rendering: composition -> per-stem WAV + a mixdown, with the built-in synth by default
// and FluidSynth as an optional higher-quality engine when the machine has it.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { mixBuffers, master, renderStem, SAMPLE_RATE, writeWav } from './synth.js'
import { busCompress, crestFactorDb, dbToGain, limit, normalize, peakOf, rmsDb, saturate, scale, svf } from './dsp.js'
import { gmPlan, renderEngineReport } from './gm.js'
import { patchForStem } from './patches.js'
import { applyEraCharacter } from './era-master.js'
import { findEra } from './library/eras.js'
import { bundledSoundfont, bundledSoundfontExists } from './soundfont.js'
import { midiStems } from './session.js'
import { writeFileSync } from 'node:fs'

const run = promisify(execFile)

export const SOUNDFONT_ENV = 'FLUIDSYNTH_SOUNDFONT'

/** Look for a SoundFont in the usual places without walking the whole disk. */
export function findSoundFont() {
  const fromEnv = process.env[SOUNDFONT_ENV]
  if (typeof fromEnv === 'string' && fromEnv.trim() !== '' && existsSync(fromEnv.trim())) return fromEnv.trim()
  const candidates = [
    'C:/soundfonts',
    'C:/ProgramData/fluidsynth',
    join(process.cwd(), 'soundfonts'),
    join(process.cwd(), '.music-hub', 'soundfonts'),
  ]
  for (const dir of candidates) {
    if (!existsSync(dir)) continue
    try {
      const entries = readdirSync(dir)
      const found = entries.find((name) => /\.(sf2|sf3)$/i.test(name))
      if (found !== undefined) return join(dir, found)
    } catch { /* ignore unreadable dirs */ }
  }
  return null
}

/** Is a FluidSynth binary on PATH? */
export async function findFluidSynth() {
  try {
    const { stdout } = await run('fluidsynth', ['--version'], { timeout: 10000, windowsHide: true })
    return { available: true, version: String(stdout || '').trim().split(/\r?\n/)[0] || 'unknown' }
  } catch {
    return { available: false, version: null }
  }
}

export async function probeSynth() {
  const fluidsynth = await findFluidSynth()
  const soundfont = findSoundFont()
  const bundled = bundledSoundfont()
  return {
    builtin: { available: true, engine: 'builtin', sampleRate: SAMPLE_RATE, note: '内置加法/噪声合成：能听编曲与旋律，不是音色库。' },
    fluidsynth: {
      available: fluidsynth.available,
      version: fluidsynth.version,
      soundfont,
      ready: fluidsynth.available && soundfont !== null,
      hint: fluidsynth.available
        ? (soundfont === null ? '已装 fluidsynth，但没有找到 .sf2 音色库：把音色库放到 C:/soundfonts，或设置 ' + SOUNDFONT_ENV : '')
        : '未安装 FluidSynth。Windows: winget install FluidSynth.FluidSynth；装好后放一个 .sf2 到 C:/soundfonts。',
    bundledSoundfont: bundled,
    bundledReady: bundledSoundfontExists(),
    },
  }
}

function flatten(composition, stem, ppq) {
  const sections = Array.isArray(composition && composition.sections) ? composition.sections : []
  const out = []
  for (const section of sections) {
    if (stem === 'chords') {
      // Chord events carry startTick + notes[]; flatten them into playable notes.
      for (const chord of section.chords || []) {
        for (const midi of chord.notes || []) {
          out.push({ tick: chord.startTick, midi, dur: Math.max(60, chord.beats * ppq - 20), velocity: chord.velocity || 66 })
        }
      }
      continue
    }
    for (const note of section[stem] || []) out.push(note)
  }
  return out
}

/**
 * Render all four stems plus a mixdown into `dir/stems` and `dir/mix.wav`.
 * @returns {{ok:boolean, dir:string, engine:string, seconds:number, stems:Array, mix:object}}
 */
export function renderCompositionAudio(composition, dir, options) {
  const input = options || {}
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const sampleRate = Number(input.sampleRate) || SAMPLE_RATE
  const ppq = Number(input.ppq) || 480
  const bpm = Number(composition.bpm) || 120
  const sections = composition.sections
  const totalTicks = sections.reduce((sum, section) => sum + (Number(section.ticks) || 0), 0) || ppq * 8
  const stemDir = join(dir, 'stems')
  mkdirSync(stemDir, { recursive: true })

  const buffers = []
  const stems = []
  const gains = input.gains !== null && typeof input.gains === 'object' ? input.gains : {}
  const eqTable = input.eq !== null && typeof input.eq === 'object' ? input.eq : {}
  const stemOrder = ['chords', 'bass', 'melody', 'drums']
  // The counter line is only rendered when the composition actually has one.
  if (composition.sections.some((section) => (section.counter || []).length > 0)) stemOrder.push('counter')
  for (const stem of stemOrder) {
    const notes = flatten(composition, stem, ppq)
    if (notes.length === 0) continue
    const patch = patchForStem(stem, composition)
    const buffer = renderStem(notes, { kind: stem === 'counter' ? 'melody' : stem, bpm, ppq, totalTicks, sampleRate, patch })
    const gainDb = Number(gains[stem]) || 0
    if (gainDb !== 0) scale(buffer, Math.pow(10, gainDb / 20))
    // Three-band corrective EQ (low < 200 Hz, mid, high > 4 kHz) in dB.
    const eq = eqTable[stem]
    if (eq !== null && eq !== undefined) applyBandEq(buffer, eq, sampleRate)
    if (input.keepStems !== false) {
      const target = join(stemDir, stem + '.wav')
      const written = writeWav(target, buffer)
      stems.push({ id: stem, patch: patch.id, file: 'stems/' + stem + '.wav', path: target, bytes: written.bytes, seconds: Math.round(written.seconds * 100) / 100, peak: Math.round(peakOf(buffer) * 1000) / 1000, gainDb, eq: eq || null })
    }
    buffers.push(buffer)
  }

  const mixed = mixBuffers(buffers, sampleRate)
  const finished = finalizeMix(mixed, sampleRate)
  const mixPath = join(dir, 'mix.wav')
  // 年代音色：tape / brickwall / gated reverb / mono
  let eraApplied = null
  const eraEntry = findEra((options && options.era) || (composition && composition.era) || '')
  if (eraEntry !== null) {
    eraApplied = applyEraCharacter(mixed, eraEntry.recording, sampleRate)
  }
  const mixFile = writeWav(mixPath, mixed)
  return {
    ok: true,
    engine: 'builtin',
    dir,
    sampleRate,
    seconds: Math.round(mixFile.seconds * 100) / 100,
    stems,
    mix: {
      file: 'mix.wav', path: mixPath, bytes: mixFile.bytes, peakTargetDb: -1,
      era: eraEntry === null ? null : eraEntry.id,
      eraApplied: eraApplied === null ? [] : eraApplied.applied,
      eraCrestAfter: eraApplied === null ? null : eraApplied.crestAfter,
      limiterReduction: finished.limiterReduction,
      crestBefore: finished.before.crest, crestAfter: finished.after.crest,
      rmsBefore: Math.round(finished.before.rmsDb * 10) / 10, rmsAfter: Math.round(finished.after.rmsDb * 10) / 10,
    },
    note: '内置合成器渲染的是草图音色：用来核对编曲、和声与旋律，不是混音成品。成品音频需要外部引擎（engine 动作 + ACE-Step/YuE）。',
  }
}

/** Master chain shared by every engine: glue, saturation, normalise, limiter. */
export function finalizeMix(mixed, sampleRate) {
  const before = { peak: peakOf(mixed), rmsDb: rmsDb(mixed), crest: crestFactorDb(mixed) }
  busCompress(mixed.left, mixed.right, { thresholdDb: -26, ratio: 1.8, attackMs: 5, releaseMs: 120, makeupDb: 0, sampleRate })
  saturate(mixed, 2.2)
  normalize(mixed, -0.9)
  const limited = limit(mixed.left, mixed.right, { ceilingDb: -1, lookaheadMs: 4, sampleRate })
  const after = { peak: peakOf(mixed), rmsDb: rmsDb(mixed), crest: crestFactorDb(mixed) }
  return { before, after, limiterReduction: Math.round((1 - limited.maxReduction) * 1000) / 1000 }
}

/** Three-band corrective EQ in place: low < 200 Hz, mid, high > 4 kHz. */
export function applyBandEq(buffer, eq, sampleRate) {
  const low = Number(eq && eq.low) || 0
  const mid = Number(eq && eq.mid) || 0
  const high = Number(eq && eq.high) || 0
  if (low === 0 && mid === 0 && high === 0) return buffer
  const lowG = dbToGain(low)
  const midG = dbToGain(mid)
  const highG = dbToGain(high)
  for (const channel of ['left', 'right']) {
    const input = buffer[channel]
    const lowBand = svf(input, { cutoff: 200, q: 0.707, sampleRate })
    const highBand = svf(input, { cutoff: 4000, q: 0.707, type: 'highpass', sampleRate })
    for (let frame = 0; frame < input.length; frame += 1) {
      const lowValue = lowBand[frame]
      const highValue = highBand[frame]
      const midValue = input[frame] - lowValue - highValue
      input[frame] = lowValue * lowG + midValue * midG + highValue * highG
    }
  }
  return buffer
}

/** Render one MIDI file with FluidSynth into a WAV. */
export async function renderWithFluidSynth(midiPath, outPath, options) {
  const input = options || {}
  const soundfont = input.soundfont || findSoundFont()
  if (soundfont === null) return { ok: false, error: '没有找到 .sf2 音色库。' }
  try {
    await run('fluidsynth', ['-ni', '-F', outPath, '-r', String(Number(input.sampleRate) || SAMPLE_RATE), '-g', String(Number(input.gain) || 0.7), soundfont, midiPath], { timeout: 300000, windowsHide: true })
  } catch (error) {
    const message = String(error && error.message ? error.message : error)
    if (/ENOENT|not recognized|找不到/i.test(message)) return { ok: false, error: '找不到 fluidsynth 可执行文件。', hint: 'winget install FluidSynth.FluidSynth（音源已随包附带，装完即可用）' }
    return { ok: false, error: 'fluidsynth 渲染失败：' + message }
  }
  if (!existsSync(outPath)) return { ok: false, error: 'fluidsynth 没有产出文件。' }
  return { ok: true, file: outPath, bytes: statSync(outPath).size, soundfont }
}

/** Decode a rendered WAV back to stereo float for mixing. */
async function decodeStereoWav(path, sampleRate) {
  const { stdout } = await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', path, '-ac', '2', '-ar', String(sampleRate), '-f', 'f32le', '-'],
    { timeout: 300000, maxBuffer: 256 * 1024 * 1024, windowsHide: true, encoding: 'buffer' })
  const buffer = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout)
  const frames = Math.floor(buffer.length / 8)
  const left = new Float32Array(frames)
  const right = new Float32Array(frames)
  for (let index = 0; index < frames; index += 1) {
    left[index] = buffer.readFloatLE(index * 8)
    right[index] = buffer.readFloatLE(index * 8 + 4)
  }
  return { left, right, sampleRate }
}

/**
 * Render through FluidSynth when the machine has it, otherwise fall back to the built-in synth
 * and say so explicitly. Each stem gets its own MIDI file and its own SoundFont render.
 */
export async function renderFluidSynthAudio(composition, dir, options) {
  const input = options || {}
  const probe = await probeSynth()
  const plan = gmPlan(composition)
  if (probe.fluidsynth.ready !== true) {
    const fallback = renderCompositionAudio(composition, dir, input)
    return Object.assign({}, fallback, {
      engine: 'builtin',
      fallback: probe.fluidsynth.hint || 'fluidsynth 不可用（音源已随包，缺的只是可执行文件）',
      gmPlan: plan,
      note: '回退到内置合成器：' + String(probe.fluidsynth.hint || '未安装 FluidSynth（音源已随包附带）'),
    })
  }
  const sampleRate = Number(input.sampleRate) || SAMPLE_RATE
  const stemDir = join(dir, 'stems')
  mkdirSync(stemDir, { recursive: true })
  const stems = midiStems(composition)
  const buffers = []
  const rendered = []
  for (const stem of stems.stems) {
    const midiPath = join(stemDir, stem.id + '.midi')
    writeFileSync(midiPath, stem.buffer)
    const wavPath = join(stemDir, stem.id + '.wav')
    const out = await renderWithFluidSynth(midiPath, wavPath, { soundfont: probe.fluidsynth.soundfont, sampleRate })
    if (out.ok !== true) {
      const fallback = renderCompositionAudio(composition, dir, input)
      return Object.assign({}, fallback, { engine: 'builtin', fallback: out.error, gmPlan: plan, note: 'fluidsynth 渲染失败，已回退内置：' + String(out.error) })
    }
    const decoded = await decodeStereoWav(wavPath, sampleRate)
    buffers.push(decoded)
    rendered.push({ id: stem.id, file: 'stems/' + stem.id + '.wav', bytes: statSync(wavPath).size, seconds: Math.round((decoded.left.length / sampleRate) * 100) / 100, peak: Math.round(peakOf(decoded) * 1000) / 1000, program: (plan.find((entry) => entry.stem === stem.id) || {}).program })
  }
  const mixed = mixBuffers(buffers, sampleRate)
  const finished = finalizeMix(mixed, sampleRate)
  const mixPath = join(dir, 'mix.wav')
  const mixFile = writeWav(mixPath, mixed)
  const report = renderEngineReport({ engine: 'fluidsynth', fluidsynthVersion: probe.fluidsynth.version, soundfont: probe.fluidsynth.soundfont, sampleRate, plan })
  writeFileSync(join(dir, 'render-engine.txt'), report, 'utf8')
  return {
    ok: true,
    engine: 'fluidsynth',
    soundfont: probe.fluidsynth.soundfont,
    fluidsynthVersion: probe.fluidsynth.version,
    dir,
    sampleRate,
    seconds: Math.round(mixFile.seconds * 100) / 100,
    stems: rendered,
    gmPlan: plan,
    mix: {
      file: 'mix.wav', path: mixPath, bytes: mixFile.bytes, peakTargetDb: -1,
      limiterReduction: finished.limiterReduction,
      crestBefore: finished.before.crest, crestAfter: finished.after.crest,
      rmsBefore: Math.round(finished.before.rmsDb * 10) / 10, rmsAfter: Math.round(finished.after.rmsDb * 10) / 10,
    },
    note: 'FluidSynth + SoundFont 渲染：音色来自 SoundFont，混音仍走本工作台的母线链。',
  }
}

export function renderAudioReport(result) {
  if (result.ok !== true) return '# 渲染\n\n❌ ' + String(result.error || '失败')
  const lines = ['# 渲染完成 · ' + String(result.engine) + ' · ' + String(result.sampleRate) + ' Hz']
  lines.push('')
  lines.push('- 时长 ' + String(result.seconds) + 's · 混音 `' + String(result.mix.file) + '`（' + String(result.mix.bytes) + ' bytes）')
  for (const stem of result.stems || []) lines.push('- `' + stem.file + '` · ' + String(stem.seconds) + 's · 峰值 ' + String(stem.peak))
  if (result.note) lines.push('')
  if (result.note) lines.push('> ' + result.note)
  return lines.join('\n')
}
