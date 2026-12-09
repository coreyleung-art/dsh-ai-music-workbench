// Voice profiling from a reference recording: pitch, timbre, breathiness, vibrato.
// This is acoustic measurement for matching a voice to prompt descriptors — not biometrics, not cloning.
import { execFile } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { basename } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)
const SAMPLE_RATE = 8000
const FRAME = 512
const HOP = 160
const MIN_LAG = 8
const MAX_LAG = 145
const SILENCE_RMS = 0.004
const VOICED_NCCF = 0.45

export const VOICE_LIMITS = { maxSeconds: 60, defaultSeconds: 20, frame: FRAME, hop: HOP, sampleRate: SAMPLE_RATE }

function hzToMidi(hz) {
  if (!(hz > 0)) return null
  return 69 + 12 * Math.log2(hz / 440)
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function midiToNote(midi) {
  if (midi === null || midi === undefined || !Number.isFinite(midi)) return '—'
  const value = Math.round(midi)
  return NAMES[((value % 12) + 12) % 12] + String(Math.floor(value / 12) - 1)
}

async function decodePcm(file, seconds) {
  const { stdout } = await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error',
    '-t', String(seconds),
    '-i', file,
    '-ac', '1', '-ar', String(SAMPLE_RATE),
    '-f', 'f32le', '-',
  ], { timeout: 180000, maxBuffer: 128 * 1024 * 1024, windowsHide: true, encoding: 'buffer' })
  const buffer = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout)
  const usable = buffer.length - (buffer.length % 4)
  const samples = new Float32Array(usable / 4)
  for (let index = 0; index < samples.length; index += 1) samples[index] = buffer.readFloatLE(index * 4)
  return samples
}

/** In-place iterative radix-2 FFT. */
function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr
      const ti = im[i]; im[i] = im[j]; im[j] = ti
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len
    const wRe = Math.cos(angle)
    const wIm = Math.sin(angle)
    for (let i = 0; i < n; i += len) {
      let curRe = 1
      let curIm = 0
      for (let j = 0; j < len / 2; j += 1) {
        const uRe = re[i + j]
        const uIm = im[i + j]
        const xRe = re[i + j + len / 2]
        const xIm = im[i + j + len / 2]
        const vRe = xRe * curRe - xIm * curIm
        const vIm = xRe * curIm + xIm * curRe
        re[i + j] = uRe + vRe
        im[i + j] = uIm + vIm
        re[i + j + len / 2] = uRe - vRe
        im[i + j + len / 2] = uIm - vIm
        const nextRe = curRe * wRe - curIm * wIm
        curIm = curRe * wIm + curIm * wRe
        curRe = nextRe
      }
    }
  }
}

function spectralCentroid(frame) {
  const n = FRAME
  const re = new Float64Array(n)
  const im = new Float64Array(n)
  for (let index = 0; index < n; index += 1) {
    // Hann window reduces leakage so the centroid tracks timbre, not frame edges.
    re[index] = frame[index] * (0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (n - 1)))
  }
  fft(re, im)
  let weighted = 0
  let total = 0
  for (let bin = 1; bin < n / 2; bin += 1) {
    const magnitude = Math.hypot(re[bin], im[bin])
    const frequency = (bin * SAMPLE_RATE) / n
    weighted += frequency * magnitude
    total += magnitude
  }
  return total > 0 ? weighted / total : 0
}

function pitchOf(frame, prefix, offset) {
  // Every lag compares the same window length, otherwise long lags look artificially better.
  const span = FRAME - MAX_LAG
  const values = new Float64Array(MAX_LAG + 3)
  let peak = 0
  let peakLag = 0
  for (let lag = MIN_LAG; lag <= MAX_LAG; lag += 1) {
    let sum = 0
    for (let index = 0; index < span; index += 1) sum += frame[index] * frame[index + lag]
    const energyFront = prefix[offset + span] - prefix[offset]
    const energyLag = prefix[offset + span + lag] - prefix[offset + lag]
    const denominator = Math.sqrt(energyFront * energyLag)
    const nccf = denominator > 0 ? sum / denominator : 0
    values[lag] = nccf
    if (nccf > peak) { peak = nccf; peakLag = lag }
  }
  if (peak < VOICED_NCCF || peakLag === 0) return { hz: 0, nccf: peak }
  // First peak that comes close to the best one is the fundamental, not one of its multiples.
  let lag = peakLag
  for (let candidate = MIN_LAG + 1; candidate < peakLag; candidate += 1) {
    const value = values[candidate]
    if (value >= peak * 0.95 && value >= VOICED_NCCF && value >= values[candidate - 1] && value >= values[candidate + 1]) {
      lag = candidate
      break
    }
  }
  const left = values[lag - 1] || 0
  const centre = values[lag]
  const right = values[lag + 1] || 0
  const denominator = left - 2 * centre + right
  const delta = denominator !== 0 ? (0.5 * (left - right)) / denominator : 0
  return { hz: SAMPLE_RATE / (lag + delta), nccf: centre, lag }
}

function percentile(values, ratio) {
  if (values.length === 0) return 0
  const sorted = values.slice().sort((a, b) => a - b)
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * ratio)))
  return sorted[index]
}

function median(values) {
  return percentile(values, 0.5)
}

function round(value, digits) {
  if (!Number.isFinite(value)) return null
  const factor = Math.pow(10, digits === undefined ? 1 : digits)
  return Math.round(value * factor) / factor
}

function registerLabel(medianHz) {
  if (medianHz <= 0) return { id: 'unknown', label: '未测到' }
  if (medianHz < 98) return { id: 'bass', label: '低音区（Bass）' }
  if (medianHz < 130) return { id: 'baritone', label: '男中音区（Baritone）' }
  if (medianHz < 165) return { id: 'tenor', label: '男高音 / 女低音交界区' }
  if (medianHz < 210) return { id: 'alto', label: '女低音区（Alto）' }
  if (medianHz < 262) return { id: 'mezzo', label: '女中音区（Mezzo）' }
  if (medianHz < 350) return { id: 'soprano', label: '女高音区（Soprano）' }
  return { id: 'high', label: '高音区（Soprano / 童声）' }
}

function classifyTimbre(centroidHz, medianHz, hnrDb) {
  const ratio = medianHz > 0 ? centroidHz / medianHz : 0
  const brightness = ratio < 2.2 ? { id: 'dark', label: '温暖偏暗', en: 'warm, dark timbre' }
    : ratio < 3.5 ? { id: 'balanced', label: '中性', en: 'balanced timbre' }
      : { id: 'bright', label: '明亮', en: 'bright timbre' }
  const breath = hnrDb < 8 ? { id: 'breathy', label: '气声明显', en: 'heavy breathiness' }
    : hnrDb < 15 ? { id: 'airy', label: '略带气声', en: 'airy, breathy tone' }
      : hnrDb < 22 ? { id: 'clear', label: '清晰', en: 'clear tone' }
        : { id: 'tight', label: '扎实/稳定', en: 'firm, steady tone' }
  return { ratio: round(ratio, 2), brightness, breath }
}

export async function analyzeVoice(filePath, options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const path = String(filePath || '').trim()
  if (path === '') return { ok: false, error: '需要一段参考人声文件。' }
  if (!existsSync(path)) return { ok: false, error: '文件不存在：' + path }
  if (!statSync(path).isFile()) return { ok: false, error: '不是文件：' + path }
  const seconds = Math.max(2, Math.min(VOICE_LIMITS.maxSeconds, Number(input.seconds) || VOICE_LIMITS.defaultSeconds))

  let samples
  try {
    samples = await decodePcm(path, seconds)
  } catch (error) {
    const message = String(error && error.message ? error.message : error)
    if (/ENOENT|not recognized|找不到/i.test(message)) return { ok: false, error: '找不到 ffmpeg，无法解码音频。', hint: 'winget install Gyan.FFmpeg' }
    return { ok: false, error: '解码失败：' + message }
  }
  if (samples.length < FRAME * 4) return { ok: false, error: '音频太短，至少需要 0.2 秒。' }

  const prefix = new Float64Array(samples.length + 1)
  let peak = 0
  for (let index = 0; index < samples.length; index += 1) {
    const value = samples[index]
    prefix[index + 1] = prefix[index] + value * value
    const magnitude = Math.abs(value)
    if (magnitude > peak) peak = magnitude
  }

  const f0s = []
  const centroids = []
  const hnrs = []
  let frames = 0
  let voiced = 0
  for (let offset = 0; offset + FRAME <= samples.length; offset += HOP) {
    frames += 1
    const window = samples.subarray(offset, offset + FRAME)
    const energy = prefix[offset + FRAME] - prefix[offset]
    const rms = Math.sqrt(energy / FRAME)
    if (rms < SILENCE_RMS) continue
    const pitch = pitchOf(window, prefix, offset)
    centroids.push(spectralCentroid(window))
    if (pitch.hz > 0) {
      voiced += 1
      f0s.push(pitch.hz)
      const r = Math.max(0.01, Math.min(0.99, pitch.nccf))
      hnrs.push(10 * Math.log10(r / (1 - r)))
    }
  }

  const findings = []
  const voicedRatio = frames === 0 ? 0 : voiced / frames
  if (voiced === 0) {
    return {
      ok: false,
      error: '没有检测到有声段（voiced）：这段音频可能是纯器乐、噪声或静音。',
      file: path,
      name: basename(path),
      stats: { frames, voiced, voicedRatio },
      hint: '换成一段干声人声（无伴奏或人声突出）再试。',
    }
  }

  const medianHz = median(f0s)
  const p10 = percentile(f0s, 0.1)
  const p90 = percentile(f0s, 0.9)
  const medianMidi = hzToMidi(medianHz)
  const lowMidi = hzToMidi(p10)
  const highMidi = hzToMidi(p90)
  const centroidHz = median(centroids)
  const hnrDb = median(hnrs)
  const register = registerLabel(medianHz)
  const timbre = classifyTimbre(centroidHz, medianHz, hnrDb)

  const cents = f0s.map((hz) => 1200 * Math.log2(hz / medianHz))
  const vibratoCents = Math.sqrt(cents.reduce((sum, value) => sum + value * value, 0) / cents.length)
  let jitter = 0
  for (let index = 1; index < f0s.length; index += 1) jitter += Math.abs(f0s[index] - f0s[index - 1]) / f0s[index - 1]
  jitter = f0s.length > 1 ? jitter / (f0s.length - 1) : 0

  const vibrato = vibratoCents > 150 ? { id: 'wide', label: '波动大（可能是长音滑音）', en: 'expressive pitch movement' }
    : vibratoCents > 55 ? { id: 'present', label: '明显颤音/滑音', en: 'expressive vibrato' }
      : vibratoCents > 22 ? { id: 'subtle', label: '轻微颤音', en: 'subtle vibrato' }
        : { id: 'straight', label: '直音', en: 'straight tone' }
  const stability = jitter > 0.06 ? { id: 'unstable', label: '音高不稳', en: 'unsteady pitch' } : { id: 'stable', label: '音高稳定', en: 'steady pitch' }

  // Singers reach wider than the pitches they happened to hit in a 20 s clip: keep at least an octave.
  const melodyLow = Math.max(40, Math.min(Math.round(lowMidi) - 2, Math.round(medianMidi) - 6))
  const melodyHigh = Math.min(88, Math.max(Math.round(highMidi) + 4, Math.round(medianMidi) + 6))

  if (voicedRatio < 0.08) findings.push({ ruleId: 'voice/sparse-voiced', severity: 'warning', where: '有声段', expected: '≥ 8% 帧有声', actual: Math.round(voicedRatio * 100) + '%', fix: '参考人声太稀（或混响/伴奏太重），截一段干声更准。' })
  if (peak >= 0.999) findings.push({ ruleId: 'voice/clipping', severity: 'warning', where: '电平', expected: '峰值 < 0 dBFS', actual: peak.toFixed(3), fix: '录音削波会污染音色判断，降 3–6 dB 重新导出。' })
  if (highMidi - lowMidi < 4) findings.push({ ruleId: 'voice/narrow-range', severity: 'info', where: '音域', expected: '≥ 4 个半音', actual: round(highMidi - lowMidi, 1) + ' 半音', fix: '可能是朗读或单音测试；用一段有起伏的演唱更准。' })
  if (samples.length / SAMPLE_RATE < 3) findings.push({ ruleId: 'voice/short', severity: 'info', where: '时长', expected: '≥ 3 秒', actual: round(samples.length / SAMPLE_RATE, 1) + ' 秒', fix: '再长一点统计更稳。' })

  const descriptors = [timbre.brightness.en, timbre.breath.en, vibrato.en, stability.en]
  const promptLine = [
    register.id === 'unknown' ? '' : (register.id + '-range voice'),
    'median ' + Math.round(medianHz) + ' Hz',
    timbre.brightness.en,
    timbre.breath.en,
    vibrato.en,
    stability.en,
  ].filter(Boolean).join(', ')

  return {
    ok: true,
    file: path,
    name: basename(path),
    seconds: round(samples.length / SAMPLE_RATE, 1),
    analysis: { sampleRate: SAMPLE_RATE, frame: FRAME, hop: HOP },
    frames: { total: frames, voiced, voicedRatio: round(voicedRatio * 100, 1) },
    pitch: {
      medianHz: Math.round(medianHz),
      medianMidi: round(medianMidi, 1),
      medianNote: midiToNote(medianMidi),
      lowHz: Math.round(p10),
      highHz: Math.round(p90),
      lowNote: midiToNote(lowMidi),
      highNote: midiToNote(highMidi),
      spreadSemitones: round(highMidi - lowMidi, 1),
      vibratoCents: Math.round(vibratoCents),
      jitter: round(jitter, 3),
    },
    timbre: { centroidHz: Math.round(centroidHz), brightnessRatio: timbre.ratio, hnrDb: round(hnrDb, 1) },
    profile: {
      register: register.label,
      registerId: register.id,
      registerBasis: '按中位基频分档，只描述音高位置，不判断性别。',
      brightness: timbre.brightness.label,
      breathiness: timbre.breath.label,
      vibrato: vibrato.label,
      stability: stability.label,
      descriptors,
      promptLine,
      melodyRange: [melodyLow, melodyHigh],
      melodyRangeLabel: midiToNote(melodyLow) + '–' + midiToNote(melodyHigh),
    },
    findings,
    note: '这是声学测量（基频/谱质心/谐噪比），用于把人声对齐到提示词与旋律音域；不是生物识别，也不做声音克隆。',
  }
}

export function compareVoices(first, second) {
  if (!first || !second || first.ok !== true || second.ok !== true) return { ok: false, error: '需要两份成功的分析结果。' }
  const deltaSemitones = Math.round((second.pitch.medianMidi - first.pitch.medianMidi) * 10) / 10
  const deltaCentroid = Math.round(second.timbre.centroidHz - first.timbre.centroidHz)
  const deltaHnr = Math.round((second.timbre.hnrDb - first.timbre.hnrDb) * 10) / 10
  const sameRegister = first.profile.registerId === second.profile.registerId
  const close = Math.abs(deltaSemitones) <= 1.5 && Math.abs(deltaCentroid) < first.timbre.centroidHz * 0.15 && Math.abs(deltaHnr) < 4
  return {
    ok: true,
    first: { name: first.name, medianNote: first.pitch.medianNote, register: first.profile.register, centroidHz: first.timbre.centroidHz, hnrDb: first.timbre.hnrDb },
    second: { name: second.name, medianNote: second.pitch.medianNote, register: second.profile.register, centroidHz: second.timbre.centroidHz, hnrDb: second.timbre.hnrDb },
    delta: { semitones: deltaSemitones, centroidHz: deltaCentroid, hnrDb: deltaHnr },
    sameRegister,
    verdict: close ? 'same-voice' : sameRegister ? 'same-register-different-timbre' : 'different-voice',
    advice: close
      ? '两次录音的音高与音色接近，可以认为是同一条声线。'
      : sameRegister
        ? '音域接近但音色差 ' + String(Math.abs(deltaCentroid)) + ' Hz / ' + String(Math.abs(deltaHnr)) + ' dB：可能是不同麦克风、不同混响，或不同人。'
        : '中位音高相差 ' + String(Math.abs(deltaSemitones)) + ' 个半音，属于不同声部区间。',
  }
}

export function renderVoiceReport(report) {
  if (report.ok !== true) return '# 声纹\n\n❌ ' + String(report.error || '分析失败')
  const lines = []
  lines.push('# 声纹画像 · ' + report.name)
  lines.push('')
  lines.push('- 中位基频 **' + String(report.pitch.medianHz) + ' Hz**（' + report.pitch.medianNote + '）· 区间 ' + report.pitch.lowNote + '–' + report.pitch.highNote + '（' + String(report.pitch.spreadSemitones) + ' 半音）')
  lines.push('- ' + report.profile.register + ' · ' + report.profile.brightness + ' · ' + report.profile.breathiness + ' · ' + report.profile.vibrato + ' · ' + report.profile.stability)
  lines.push('- 谱质心 ' + String(report.timbre.centroidHz) + ' Hz（/基频 ' + String(report.timbre.brightnessRatio) + '）· 谐噪比 ' + String(report.timbre.hnrDb) + ' dB · 有声段 ' + String(report.frames.voicedRatio) + '%')
  lines.push('- 建议旋律音域 **' + report.profile.melodyRangeLabel + '**')
  lines.push('')
  lines.push('## 提示词片段')
  lines.push('```text')
  lines.push(report.profile.promptLine)
  lines.push('```')
  lines.push('')
  lines.push('> ' + report.note)
  if (report.findings.length > 0) {
    lines.push('')
    for (const entry of report.findings) lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix)
  }
  return lines.join('\n')
}
