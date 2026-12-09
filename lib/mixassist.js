// Mix assistance: gain suggestions from measurements, phase/mono-compatibility checks,
// and a two-pass ffmpeg loudnorm master (one-pass loudnorm is dynamic mode and pumps).
import { execFile } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { promisify } from 'node:util'

const run = promisify(execFile)
const DECODE_OPTIONS = { timeout: 180000, maxBuffer: 128 * 1024 * 1024, windowsHide: true, encoding: 'buffer' }

/** Targets come from the mix plan; these are the fallbacks when no plan is available. */
export const DEFAULT_TARGETS = { drums: -13, bass: -16, chords: -18, melody: -16, fx: -26 }

function round(value, digits) {
  if (!Number.isFinite(value)) return null
  const factor = Math.pow(10, digits === undefined ? 1 : digits)
  return Math.round(value * factor) / factor
}

/**
 * Relative gain suggestions. The mix plan's targets are *bus* levels, so comparing a single
 * stem's loudness to a bus target would ask for +8 dB on everything; what matters is the
 * balance between stems, so gains are computed relative to the loudest measured stem.
 */
export function suggestGains(stems, options) {
  const input = options || {}
  const targets = Object.assign({}, DEFAULT_TARGETS, input.targets || {})
  const limit = Number(input.limitDb) > 0 ? Number(input.limitDb) : 12
  const measured = (Array.isArray(stems) ? stems : [])
    .filter((stem) => stem && stem.integrated !== null && stem.integrated !== undefined)
    .map((stem) => ({
      id: String(stem.id || stem.name || '').replace(/\.[a-z0-9]+$/i, ''),
      integrated: Number(stem.integrated),
    }))
    .filter((stem) => targets[stem.id] !== undefined)
  if (measured.length === 0) {
    return { ok: false, error: '没有可用的分轨响度测量。', stems: [] }
  }
  const reference = measured.reduce((best, stem) => (stem.integrated > best.integrated ? stem : best), measured[0])
  const referenceTarget = targets[reference.id]
  const list = measured.map((stem) => {
    // Desired offset from the reference, measured offset from the reference, difference = correction.
    const desiredOffset = targets[stem.id] - referenceTarget
    const measuredOffset = stem.integrated - reference.integrated
    const raw = desiredOffset - measuredOffset
    const gainDb = Math.max(-limit, Math.min(limit, raw))
    const absolute = targets[stem.id] - stem.integrated
    return {
      id: stem.id,
      measured: round(stem.integrated, 1),
      target: targets[stem.id],
      desiredOffset: round(desiredOffset, 1),
      measuredOffset: round(measuredOffset, 1),
      rawGainDb: round(raw, 1),
      gainDb: round(gainDb, 1),
      absoluteGainDb: round(absolute, 1),
      clamped: Math.abs(raw) > limit,
      verdict: Math.abs(raw) <= 1 ? 'ok' : raw > 0 ? 'boost' : 'trim',
      note: Math.abs(raw) <= 1
        ? '与计划里的相对关系一致'
        : raw > 0
          ? '相对偏轻 ' + round(raw, 1) + ' dB：和声/人声容易被鼓埋掉'
          : '相对偏响 ' + round(Math.abs(raw), 1) + ' dB：压过了主次关系',
    }
  })
  return {
    ok: true,
    reference: reference.id,
    stems: list,
    targets,
    totalCorrectionDb: round(list.reduce((sum, entry) => sum + Math.abs(entry.gainDb), 0), 1),
    limitDb: limit,
    note: '增益是相对基准轨（' + reference.id + '）的平衡修正，不是把每轨推到 -14 LUFS：绝对值会叠加，直接按绝对值加会削波。',
  }
}

function pearson(a, b) {
  const length = Math.min(a.length, b.length)
  if (length === 0) return 0
  let meanA = 0
  let meanB = 0
  for (let index = 0; index < length; index += 1) { meanA += a[index]; meanB += b[index] }
  meanA /= length
  meanB /= length
  let num = 0
  let denA = 0
  let denB = 0
  for (let index = 0; index < length; index += 1) {
    const da = a[index] - meanA
    const db = b[index] - meanB
    num += da * db
    denA += da * da
    denB += db * db
  }
  if (denA <= 0 || denB <= 0) return 0
  return num / Math.sqrt(denA * denB)
}

async function decodeStereo(path, seconds) {
  const { stdout } = await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-t', String(seconds),
    '-i', path, '-ac', '2', '-ar', '8000', '-f', 'f32le', '-',
  ], DECODE_OPTIONS)
  const buffer = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout)
  const usable = buffer.length - (buffer.length % 8)
  const frames = usable / 8
  const left = new Float32Array(frames)
  const right = new Float32Array(frames)
  for (let index = 0; index < frames; index += 1) {
    left[index] = buffer.readFloatLE(index * 8)
    right[index] = buffer.readFloatLE(index * 8 + 4)
  }
  return { left, right, sampleRate: 8000 }
}

function lowPass(samples, cutoff, sampleRate) {
  const rc = 1 / (2 * Math.PI * cutoff)
  const alpha = (1 / sampleRate) / (rc + 1 / sampleRate)
  const out = new Float32Array(samples.length)
  let previous = 0
  for (let index = 0; index < samples.length; index += 1) {
    previous += alpha * (samples[index] - previous)
    out[index] = previous
  }
  return out
}

/**
 * Stereo correlation per stem (mono compatibility) plus a bass-vs-kick low-end phase check.
 * Correlated (≈ +1) is safe; negative correlation means the speakers cancel in mono.
 */
export async function analyzePhase(dir, options) {
  const input = options || {}
  const path = String(dir || '').trim()
  if (path === '') return { ok: false, error: '需要分轨目录。' }
  const seconds = Math.max(3, Math.min(60, Number(input.seconds) || 20))
  const names = ['drums', 'bass', 'chords', 'melody']
  const stems = []
  const lowSums = {}
  try {
    for (const id of names) {
      const file = joinSafe(path, id + '.wav')
      if (!existsSync(file)) continue
      const pcm = await decodeStereo(file, seconds)
      const correlation = pearson(pcm.left, pcm.right)
      let sum = 0
      for (let index = 0; index < pcm.left.length; index += 1) sum += pcm.left[index] * pcm.left[index]
      const rms = pcm.left.length === 0 ? 0 : Math.sqrt(sum / pcm.left.length)
      const mono = new Float32Array(pcm.left.length)
      for (let index = 0; index < mono.length; index += 1) mono[index] = (pcm.left[index] + pcm.right[index]) / 2
      lowSums[id] = lowPass(mono, 120, pcm.sampleRate)
      stems.push({
        id,
        correlation: round(correlation, 2),
        rmsDb: round(rms > 0 ? 20 * Math.log10(rms) : -99, 1),
        verdict: correlation < -0.2 ? 'out-of-phase' : correlation < 0.2 ? 'wide' : 'safe',
      })
    }
  } catch (error) {
    const message = String(error && error.message ? error.message : error)
    if (/ENOENT|not recognized|找不到/i.test(message)) return { ok: false, error: '找不到 ffmpeg，无法做相位检测。' }
    return { ok: false, error: '解码失败：' + message }
  }
  const lowEnd = {}
  if (lowSums.bass !== undefined && lowSums.drums !== undefined) {
    const correlation = pearson(lowSums.bass, lowSums.drums)
    lowEnd.correlation = round(correlation, 2)
    lowEnd.verdict = correlation < -0.2 ? 'phase-risk' : correlation < 0.3 ? 'loose' : 'tight'
    lowEnd.note = correlation < -0.2
      ? '低频被抵消：把贝斯或底鼓的极性反一下，或让两者错开 5–15 ms。'
      : correlation < 0.3
        ? '低频相位偏松：检查侧链与起音对齐，避免单声道播放时变薄。'
        : '低频对齐良好。'
  } else {
    lowEnd.verdict = 'unknown'
    lowEnd.note = '需要同时存在 drums.wav 与 bass.wav 才能判断低频相位。'
  }
  const risky = stems.filter((stem) => stem.verdict === 'out-of-phase')
  return {
    ok: true,
    dir: path,
    seconds,
    stems,
    lowEnd,
    findings: risky.map((stem) => ({
      ruleId: 'mix/phase',
      severity: 'warning',
      where: stem.id,
      expected: '立体声相关性 > -0.2',
      actual: String(stem.correlation),
      fix: '在单声道下检查这一轨：反相或宽度处理过度会让它在手机外放里消失。',
    })),
    note: '相关性在 +1 表示左右完全同相（安全），0 附近很宽，负值意味着单声道会抵消。这是 8 kHz 单声道测量，只做风险提示。',
  }
}

function joinSafe(dir, name) {
  return String(dir).replace(/[\\/]+$/, '') + '/' + name
}

/**
 * Two-pass loudnorm: pass 1 measures, pass 2 applies linear gain.
 * loudnorm resamples internally to 192 kHz, so the output sample rate is set explicitly.
 */
export async function twoPassLoudnorm(source, target, options) {
  const input = options || {}
  const targetLufs = Number(input.integrated) || -14
  const truePeak = Number(input.truePeak) || -1
  const lra = Number(input.lra) || 11
  const sampleRate = Number(input.sampleRate) || 44100
  if (!existsSync(source)) return { ok: false, error: '源文件不存在：' + source }
  const base = ['-hide_banner', '-nostats', '-i', source, '-af']
  const pass1Filter = 'loudnorm=I=' + targetLufs + ':TP=' + truePeak + ':LRA=' + lra + ':print_format=json'
  let measured = null
  try {
    const { stderr } = await run('ffmpeg', base.concat([pass1Filter, '-f', 'null', '-']), { timeout: 300000, maxBuffer: 16 * 1024 * 1024, windowsHide: true })
    const text = String(stderr || '')
    const start = text.lastIndexOf('{')
    const end = text.lastIndexOf('}')
    if (start >= 0 && end > start) measured = JSON.parse(text.slice(start, end + 1))
  } catch (error) {
    const message = String(error && error.message ? error.message : error)
    if (/ENOENT|not recognized|找不到/i.test(message)) return { ok: false, error: '找不到 ffmpeg。' }
    return { ok: false, error: 'loudnorm 第一遍失败：' + message }
  }
  if (measured === null || measured.input_i === undefined) return { ok: false, error: 'loudnorm 没返回测量结果。' }

  const pass2Filter = 'loudnorm=I=' + targetLufs + ':TP=' + truePeak + ':LRA=' + lra
    + ':measured_I=' + measured.input_i
    + ':measured_TP=' + measured.input_tp
    + ':measured_LRA=' + measured.input_lra
    + ':measured_thresh=' + measured.input_thresh
    + ':offset=' + measured.target_offset
    + ':linear=true:print_format=summary'
  try {
    await run('ffmpeg', ['-hide_banner', '-nostats', '-y', '-i', source, '-af', pass2Filter, '-ar', String(sampleRate), '-c:a', 'pcm_s16le', target], { timeout: 300000, maxBuffer: 16 * 1024 * 1024, windowsHide: true })
  } catch (error) {
    const message = String(error && error.message ? error.message : error)
    return { ok: false, error: 'loudnorm 第二遍失败：' + message, measured }
  }
  if (!existsSync(target)) return { ok: false, error: '第二遍没有产出文件。', measured }
  return {
    ok: true,
    file: target,
    bytes: statSync(target).size,
    target: { integrated: targetLufs, truePeak, lra, sampleRate },
    measured: {
      integrated: Number(measured.input_i),
      truePeak: Number(measured.input_tp),
      lra: Number(measured.input_lra),
      threshold: Number(measured.input_thresh),
      offset: Number(measured.target_offset),
    },
    mode: 'linear',
    note: '两遍 loudnorm（linear 模式）只做整体增益，不动态压缩；一遍模式会像压缩器一样抽吸，不适合交付。',
  }
}

export function renderGainPlan(plan) {
  if (plan === null || plan === undefined || plan.ok !== true) return '# 混音增益\n\n没有结果。'
  const lines = ['# 混音增益建议', '', '| 轨 | 实测 LUFS | 目标 | 建议 | 说明 |', '| --- | --- | --- | --- | --- |']
  for (const stem of plan.stems || []) {
    lines.push('| ' + stem.id + ' | ' + String(stem.measured) + ' | ' + String(stem.target) + ' | ' + (stem.gainDb > 0 ? '+' : '') + String(stem.gainDb) + ' dB | ' + stem.note + ' |')
  }
  lines.push('')
  lines.push('> ' + String(plan.note || ''))
  return lines.join('\n')
}
