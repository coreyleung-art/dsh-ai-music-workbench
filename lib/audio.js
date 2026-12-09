// Real measurement, not estimation: ffprobe for format, ffmpeg ebur128 for LUFS / LRA / true peak.
import { execFile } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { basename, extname } from 'node:path'
import { promisify } from 'node:util'
import { LOUDNESS_SOURCE, PLATFORMS } from './presets.js'

const run = promisify(execFile)
const RUN_OPTIONS = { timeout: 180000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }
export const REFERENCE_MASTER = { integrated: -14, truePeak: -1 }

function num(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function round(value, digits = 1) {
  if (value === null || value === undefined) return null
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  return String(Math.floor(total / 60)) + ':' + String(total % 60).padStart(2, '0')
}

function missingTool(error) {
  const code = error !== null && error !== undefined ? error.code : undefined
  return code === 'ENOENT' || /not recognized|找不到|no such file/i.test(String(error && error.message ? error.message : error))
}

async function probe(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file], RUN_OPTIONS)
  const data = JSON.parse(stdout)
  const stream = (data.streams || []).find((entry) => entry.codec_type === 'audio')
  return { data, stream }
}

async function measureLoudness(file) {
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], RUN_OPTIONS)
  const text = String(stderr || '')
  // ebur128 prints a live progress line per frame; only the summary block at the end is authoritative.
  const marker = 'Integrated loudness:'
  const summary = text.lastIndexOf(marker) >= 0 ? text.slice(text.lastIndexOf(marker)) : text
  const integrated = /I:\s+(-?\d+(?:\.\d+)?)\s+LUFS/.exec(summary)
  const lra = /LRA:\s+(-?\d+(?:\.\d+)?)\s+LU/.exec(summary)
  const peak = /Peak:\s+(-?\d+(?:\.\d+)?)\s+dBFS/.exec(summary)
  return {
    integrated: integrated === null ? null : round(Number(integrated[1])),
    lra: lra === null ? null : round(Number(lra[1])),
    truePeak: peak === null ? null : round(Number(peak[1])),
    summaryFound: text.lastIndexOf(marker) >= 0,
  }
}

export function compareToTargets(integrated, truePeak) {
  return PLATFORMS.map((platform) => {
    const gainDb = integrated === null ? null : round(platform.integrated - integrated)
    let verdict = 'unknown'
    let advice = '缺少响度测量'
    if (gainDb !== null) {
      if (truePeak !== null && truePeak > platform.truePeak) {
        verdict = 'peak-risk'
        advice = '真峰 ' + String(truePeak) + ' dBTP 超过 ' + String(platform.truePeak) + ' dBTP，先限峰再谈响度'
      } else if (gainDb <= -0.5) {
        verdict = 'trim'
        advice = '衰减 ' + String(Math.abs(gainDb)) + ' dB'
      } else if (gainDb >= 0.5) {
        verdict = 'boost'
        advice = '提升 ' + String(gainDb) + ' dB'
      } else {
        verdict = 'ok'
        advice = '已在目标响度（±0.5 dB）'
      }
    }
    return {
      id: platform.id,
      label: platform.label,
      integrated: platform.integrated,
      truePeakLimit: platform.truePeak,
      gainDb,
      verdict,
      advice,
      note: platform.note || '',
    }
  })
}

export async function analyzeAudio(filePath, options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const path = String(filePath || '').trim()
  if (path === '') return { ok: false, error: '需要音频文件路径。' }
  if (!existsSync(path)) return { ok: false, error: '文件不存在：' + path }
  const stats = statSync(path)
  if (!stats.isFile()) return { ok: false, error: '不是文件：' + path }

  let probed
  try {
    probed = await probe(path)
  } catch (error) {
    if (missingTool(error)) return { ok: false, error: '找不到 ffprobe。安装 ffmpeg（含 ffprobe）并确保它在 PATH 里。', hint: 'winget install Gyan.FFmpeg' }
    return { ok: false, error: 'ffprobe 解析失败：' + String(error && error.message ? error.message : error) }
  }

  let loudness = { integrated: null, lra: null, truePeak: null }
  let loudnessError = ''
  try {
    loudness = await measureLoudness(path)
  } catch (error) {
    if (missingTool(error)) return { ok: false, error: '找不到 ffmpeg。安装 ffmpeg 并确保它在 PATH 里。', hint: 'winget install Gyan.FFmpeg' }
    loudnessError = '响度测量失败：' + String(error && error.message ? error.message : error)
  }

  const stream = probed.stream || {}
  const format = probed.data.format || {}
  const durationSec = num(format.duration) !== null ? num(format.duration) : num(stream.duration)
  const sampleRate = num(stream.sample_rate)
  const channels = num(stream.channels)
  const bitRate = num(format.bit_rate) !== null ? num(format.bit_rate) : num(stream.bit_rate)
  const engineLimit = num(input.maxDurationSec)

  const findings = []
  if (loudnessError !== '') findings.push({ ruleId: 'audio/loudness-unmeasured', severity: 'warning', where: '响度', expected: '可测量的 LUFS', actual: loudnessError, fix: '用未加密的 wav/flac 再试，或检查 ffmpeg 是否支持该编码。' })
  if (loudness.integrated !== null && loudness.integrated > -8) {
    findings.push({ ruleId: 'audio/over-limited', severity: 'warning', where: '响度', expected: '母带 < -8 LUFS-I 留出动态', actual: String(loudness.integrated) + ' LUFS-I', fix: '这通常是 AI 直出成品；交付前衰减到 -14 或 -16 LUFS-I。' })
  }
  if (loudness.truePeak !== null && loudness.truePeak > -0.3) {
    findings.push({ ruleId: 'audio/true-peak', severity: 'warning', where: '真峰', expected: '≤ -1.0 dBTP', actual: String(loudness.truePeak) + ' dBTP', fix: '加 1 dB 左右的限峰，或整体衰减后再上采样检查。' })
  }
  if (sampleRate !== null && sampleRate !== 44100 && sampleRate !== 48000 && sampleRate !== 88200 && sampleRate !== 96000) {
    findings.push({ ruleId: 'audio/sample-rate', severity: 'info', where: '采样率', expected: '44.1k / 48k', actual: String(sampleRate) + ' Hz', fix: '交付前重采样到 44.1 kHz。' })
  }
  if (channels !== null && channels > 2) {
    findings.push({ ruleId: 'audio/channels', severity: 'info', where: '声道', expected: '1 或 2', actual: String(channels), fix: '多声道母带需要先缩混成立体声。' })
  }
  if (engineLimit !== null && durationSec !== null && durationSec > engineLimit) {
    findings.push({ ruleId: 'audio/too-long', severity: 'warning', where: '时长', expected: '≤ ' + String(engineLimit) + ' 秒', actual: formatDuration(durationSec), fix: '该引擎单次生成上限更短，需要分段生成再拼接。' })
  }
  if (bitRate !== null && bitRate < 128000) {
    findings.push({ ruleId: 'audio/bitrate', severity: 'info', where: '码率', expected: '≥ 128 kbps', actual: String(Math.round(bitRate / 1000)) + ' kbps', fix: '低码率会掩盖高频问题，母带请用 wav。' })
  }

  const platforms = compareToTargets(loudness.integrated, loudness.truePeak)
  const first = platforms.find((entry) => entry.id === 'spotify') || platforms[0]

  return {
    ok: true,
    file: path,
    name: basename(path),
    extension: extname(path).replace('.', '').toLowerCase(),
    bytes: stats.size,
    format: {
      codec: stream.codec_name || '',
      container: (format.format_name || ''),
      durationSec: durationSec === null ? null : round(durationSec, 2),
      duration: durationSec === null ? '—' : formatDuration(durationSec),
      sampleRate,
      channels,
      khz: sampleRate === null ? null : round(sampleRate / 1000, 1),
      bitrateKbps: bitRate === null ? null : Math.round(bitRate / 1000),
    },
    loudness,
    loudnessMeasured: loudness.integrated !== null,
    reference: REFERENCE_MASTER,
    platforms,
    headline: {
      integrated: loudness.integrated,
      truePeak: loudness.truePeak,
      gainToReference: loudness.integrated === null ? null : round(REFERENCE_MASTER.integrated - loudness.integrated),
      verdict: first.verdict,
      advice: first.advice,
    },
    findings,
    source: LOUDNESS_SOURCE,
  }
}

export function renderAudioReport(report) {
  const lines = []
  lines.push('# 母带实测 · ' + report.name)
  lines.push('')
  if (report.loudnessMeasured) {
    lines.push('- 综合响度 **' + String(report.loudness.integrated) + ' LUFS-I** · 响度范围 ' + String(report.loudness.lra) + ' LU · 真峰 ' + String(report.loudness.truePeak) + ' dBTP')
    lines.push('- 到 -14 LUFS 参考母带：' + (report.headline.gainToReference === null ? '—' : (report.headline.gainToReference <= 0 ? '衰减 ' + Math.abs(report.headline.gainToReference) : '提升 ' + report.headline.gainToReference) + ' dB'))
  } else {
    lines.push('- 未能测量响度。' + (report.findings.find((entry) => entry.ruleId === 'audio/loudness-unmeasured')?.actual || ''))
  }
  lines.push('- ' + String(report.format.codec) + ' · ' + String(report.format.khz) + ' kHz · ' + String(report.format.channels) + ' ch · ' + String(report.format.duration) + ' · ' + String(report.format.bitrateKbps) + ' kbps')
  lines.push('')
  lines.push('| 平台 | 目标 LUFS | 目标真峰 | 增益 | 判定 |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const platform of report.platforms) {
    lines.push('| ' + platform.label + ' | ' + platform.integrated + ' | ' + platform.truePeakLimit + ' | ' + (platform.gainDb === null ? '—' : (platform.gainDb > 0 ? '+' : '') + platform.gainDb + ' dB') + ' | ' + platform.verdict + ' · ' + platform.advice + ' |')
  }
  if (report.findings.length > 0) {
    lines.push('')
    for (const entry of report.findings) lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix)
  }
  return lines.join('\n')
}
