// Automatic mixing: measure → adjust gain/EQ → re-render → measure again, a few rounds.
// It is a convergence loop against the mix plan's targets, not a taste engine.
import { execFile } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { analyzeAudio } from './audio.js'
import { svf } from './dsp.js'
import { renderCompositionAudio } from './render.js'

const run = promisify(execFile)

export const TARGETS = { drums: -13, bass: -16, chords: -18, melody: -16, counter: -16 }
export const BAND_TARGETS = { low: 0.35, mid: 0.5, high: 0.15 }
export const LIMITS = { gainDb: 12, eqDb: 4 }

function round(value, digits) {
  if (!Number.isFinite(value)) return null
  const factor = Math.pow(10, digits === undefined ? 1 : digits)
  return Math.round(value * factor) / factor
}

async function bandBalance(path) {
  try {
    const { stdout } = await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-t', '20', '-i', path, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'],
      { timeout: 120000, maxBuffer: 128 * 1024 * 1024, windowsHide: true, encoding: 'buffer' })
    const buffer = Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout)
    const frames = Math.floor(buffer.length / 4)
    const samples = new Float32Array(frames)
    for (let index = 0; index < frames; index += 1) samples[index] = buffer.readFloatLE(index * 4)
    const lowBand = svf(samples, { cutoff: 200, q: 0.707, sampleRate: 22050 })
    const highBand = svf(samples, { cutoff: 4000, q: 0.707, type: 'highpass', sampleRate: 22050 })
    let lowEnergy = 0
    let highEnergy = 0
    let totalEnergy = 0
    for (let index = 0; index < frames; index += 1) {
      lowEnergy += lowBand[index] * lowBand[index]
      highEnergy += highBand[index] * highBand[index]
      totalEnergy += samples[index] * samples[index]
    }
    const midEnergy = Math.max(0, totalEnergy - lowEnergy - highEnergy)
    const sum = Math.max(1e-9, totalEnergy)
    return { low: round(lowEnergy / sum, 3), mid: round(midEnergy / sum, 3), high: round(highEnergy / sum, 3) }
  } catch {
    return null
  }
}

function eqFromBalance(balance) {
  if (balance === null) return { low: 0, mid: 0, high: 0 }
  const clamp = (value) => Math.max(-LIMITS.eqDb, Math.min(LIMITS.eqDb, value))
  // Ratio in dB, softened: correcting a full 10 dB imbalance would wreck the timbre.
  const low = clamp(10 * Math.log10(Math.max(0.05, balance.low) / BAND_TARGETS.low) * 0.3)
  const high = clamp(10 * Math.log10(Math.max(0.05, balance.high) / BAND_TARGETS.high) * 0.3)
  const mid = clamp(-(low + high) * 0.5)
  return { low: round(low, 1), mid: round(mid, 1), high: round(high, 1) }
}

function relativeGains(measured, reference) {
  const gains = {}
  const referenceMeasured = measured[reference]
  const referenceTarget = TARGETS[reference]
  for (const [id, value] of Object.entries(measured)) {
    if (value === null || TARGETS[id] === undefined) continue
    const desired = TARGETS[id] - referenceTarget
    const actual = value - referenceMeasured
    gains[id] = Math.max(-LIMITS.gainDb, Math.min(LIMITS.gainDb, desired - actual))
  }
  return gains
}

/**
 * Iterate mixing until the stems sit within `toleranceDb` of the plan or rounds run out.
 * @param {{composition:object, dir:string, rounds?:number, sampleRate?:number, toleranceDb?:number, equalizer?:boolean}} options
 */
export async function automix(options) {
  const input = options || {}
  const composition = input.composition
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const dir = String(input.dir || '')
  if (dir === '') return { ok: false, error: '需要输出目录。' }
  const maxRounds = Math.max(1, Math.min(5, Number(input.rounds) || 3))
  const tolerance = Number(input.toleranceDb) || 1.5
  const useEq = input.equalizer !== false
  const sampleRate = Number(input.sampleRate) || 44100
  const history = []
  let gains = {}
  let eq = {}
  let last = null
  let converged = false

  for (let roundIndex = 0; roundIndex < maxRounds; roundIndex += 1) {
    const rendered = renderCompositionAudio(composition, dir, { sampleRate, gains, eq, keepStems: true })
    if (rendered.ok !== true) return rendered
    const measured = {}
    const balance = {}
    for (const stem of rendered.stems) {
      const path = join(dir, stem.file)
      if (!existsSync(path)) continue
      const report = await analyzeAudio(path)
      measured[stem.id] = report.ok === true ? report.loudness.integrated : null
      if (useEq) balance[stem.id] = await bandBalance(path)
    }
    const present = Object.fromEntries(Object.entries(measured).filter(([, value]) => value !== null))
    const ids = Object.keys(present)
    if (ids.length === 0) return { ok: false, error: '没有测到任何分轨响度。' }
    const reference = ids.reduce((best, id) => (present[id] > present[best] ? id : best), ids[0])
    const stepGains = relativeGains(present, reference)
    // The loop corrects *balance*, not absolute level: per-stem gains cannot move a normalised master.
    const balanceError = (id) => {
      const targetOffset = (TARGETS[id] === undefined ? TARGETS[reference] : TARGETS[id]) - TARGETS[reference]
      return targetOffset - (present[id] - present[reference])
    }
    const errors = ids.map((id) => Math.abs(balanceError(id)))
    const worst = Math.max.apply(null, errors)
    history.push({
      round: roundIndex + 1,
      reference,
      measured: Object.fromEntries(ids.map((id) => [id, round(present[id], 1)])),
      errors: Object.fromEntries(ids.map((id) => [id, round(balanceError(id), 1)])),
      gains: Object.fromEntries(ids.map((id) => [id, round(gains[id] || 0, 1)])),
      eq: Object.fromEntries(ids.map((id) => [id, eq[id] || { low: 0, mid: 0, high: 0 }])),
      balance,
      worstErrorDb: round(worst, 1),
    })
    last = rendered
    if (worst <= tolerance) { converged = true; break }
    for (const id of ids) {
      gains[id] = round(Math.max(-LIMITS.gainDb, Math.min(LIMITS.gainDb, (gains[id] || 0) + (stepGains[id] || 0))), 1)
      if (useEq && balance[id] !== undefined && balance[id] !== null) {
        const correction = eqFromBalance(balance[id])
        eq[id] = {
          low: round(Math.max(-LIMITS.eqDb, Math.min(LIMITS.eqDb, (eq[id] ? eq[id].low : 0) + correction.low)), 1),
          mid: round(Math.max(-LIMITS.eqDb, Math.min(LIMITS.eqDb, (eq[id] ? eq[id].mid : 0) + correction.mid)), 1),
          high: round(Math.max(-LIMITS.eqDb, Math.min(LIMITS.eqDb, (eq[id] ? eq[id].high : 0) + correction.high)), 1),
        }
      }
    }
  }

  const payload = {
    ok: true,
    converged,
    rounds: history.length,
    maxRounds,
    toleranceDb: tolerance,
    targets: TARGETS,
    bandTargets: BAND_TARGETS,
    limits: LIMITS,
    gains,
    eq,
    history,
    mix: last === null ? null : last.mix,
    note: converged
      ? '已在 ' + String(history.length) + ' 轮内进入 ±' + String(tolerance) + ' dB。'
      : '未在 ' + String(maxRounds) + ' 轮内收敛：看 history 里每轮误差，通常是某轨太轻/太重或目标与素材不匹配。',
  }
  try {
    writeFileSync(join(dir, 'automix.json'), JSON.stringify(payload, null, 2), 'utf8')
  } catch { /* writing the report must not fail the mix */ }
  return payload
}

export function renderAutomix(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 自动混音\n\n❌ ' + String((report && report.error) || '失败')
  const lines = ['# 自动混音 · ' + String(report.rounds) + ' 轮 · ' + (report.converged ? '✅ 已收敛' : '⚠️ 未收敛'), '']
  lines.push('| 轮 | ' + Object.keys(report.history[0].measured).join(' | ') + ' | 最大误差 |')
  lines.push('| --- |' + Object.keys(report.history[0].measured).map(() => ' --- |').join('') + ' --- |')
  for (const entry of report.history) {
    lines.push('| ' + String(entry.round) + ' | ' + Object.keys(entry.measured).map((id) => String(entry.measured[id]) + '（' + String(entry.errors[id]) + '）').join(' | ')
      + ' | ' + String(entry.worstErrorDb) + ' dB |')
  }
  lines.push('')
  lines.push('最终增益：' + Object.entries(report.gains).map(([id, value]) => id + ' ' + (value > 0 ? '+' : '') + String(value) + ' dB').join(' · '))
  if (Object.keys(report.eq).length > 0) {
    lines.push('最终 EQ：' + Object.entries(report.eq).map(([id, value]) => id + ' L' + String(value.low) + '/M' + String(value.mid) + '/H' + String(value.high)).join(' · '))
  }
  lines.push('')
  lines.push('> ' + String(report.note || ''))
  return lines.join('\n')
}
