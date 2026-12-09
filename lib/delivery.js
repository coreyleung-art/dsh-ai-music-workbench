// Pre-release gate: metadata, splits, disclosure, artwork, and master delivery checks.
import { findEngine } from './presets.js'

const ISRC = /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/
const ISWC = /^T\d{10}$/

function finding(ruleId, severity, where, expected, actual, fix) {
  return { ruleId, severity, where, expected, actual, fix }
}

function clean(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

export function checkDelivery(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const plan = input.plan !== null && typeof input.plan === 'object' ? input.plan : {}
  const spec = plan.spec !== null && typeof plan.spec === 'object' ? plan.spec : {}
  const delivery = input.delivery !== null && typeof input.delivery === 'object' ? input.delivery : {}
  const audio = input.audio !== null && typeof input.audio === 'object' ? input.audio : null
  const qc = input.qc !== null && typeof input.qc === 'object' ? input.qc : null
  const engine = findEngine(input.engine || (delivery.engine || ''))
  const sections = Array.isArray(plan.sections) ? plan.sections : []
  const findings = []

  const title = clean(delivery.title) || clean(spec.title)
  const artist = clean(delivery.artist) || clean(spec.artist)
  if (title === '') findings.push(finding('delivery/title-missing', 'block', '标题', '非空', '空', '没有标题无法建立元数据与 ISRC 关联。'))
  if (artist === '') findings.push(finding('delivery/artist-missing', 'block', '艺人', '非空', '空', '艺人名是分发必填项。'))

  const isrc = clean(delivery.isrc).toUpperCase().replace(/[\s-]/g, '')
  if (isrc === '') findings.push(finding('delivery/isrc-missing', 'warning', 'ISRC', 'CC-XXX-YY-NNNNN', '未填', '首次发行前由分发商分配；同一录音跨平台必须复用同一个 ISRC。'))
  else if (!ISRC.test(isrc)) findings.push(finding('delivery/isrc-format', 'block', 'ISRC', 'CC-XXX-YY-NNNNN（12 位）', isrc, '国家码 2 位 + 登记方 3 位 + 年份 2 位 + 分配号 5 位。'))

  const iswc = clean(delivery.iswc).toUpperCase().replace(/[\s-]/g, '')
  if (iswc !== '' && !ISWC.test(iswc)) findings.push(finding('delivery/iswc-format', 'warning', 'ISWC', 'T 加 10 位数字', iswc, 'ISWC 是作品（词曲）标识，不是录音标识。'))

  const writers = Array.isArray(delivery.writers) ? delivery.writers.filter((entry) => entry !== null && typeof entry === 'object' && clean(entry.name) !== '') : []
  if (writers.length === 0) {
    findings.push(finding('delivery/writers-missing', 'block', '词曲作者', '至少 1 位', '未填', '分账与版税登记都需要实名作者与份额。'))
  } else {
    const sum = writers.reduce((total, entry) => total + (Number(entry.share) || 0), 0)
    if (Math.abs(sum - 100) > 0.01) {
      findings.push(finding('delivery/splits-sum', 'block', '分账', '合计 100%', String(Math.round(sum * 100) / 100) + '%', '份额合计必须是 100%，否则分发商会拒收或挂起。'))
    }
    const unnamedRole = writers.filter((entry) => clean(entry.role) === '')
    if (unnamedRole.length > 0) findings.push(finding('delivery/writer-role', 'info', '分账', '标注 composer / lyricist', String(unnamedRole.length) + ' 位未标角色', '词、曲分开登记，后续改版与授权才清晰。'))
  }

  if (delivery.explicit === undefined || delivery.explicit === null) {
    findings.push(finding('delivery/explicit-missing', 'warning', '内容分级', 'true 或 false', '未填', '每个分发渠道都要求明确的 clean / explicit 标记。'))
  }

  const disclosure = delivery.disclosure !== null && typeof delivery.disclosure === 'object' ? delivery.disclosure : {}
  const aiInvolved = delivery.aiInvolved === false ? false : true
  const label = clean(disclosure.label)
  if (aiInvolved && (label === '' || label === 'none')) {
    findings.push(finding('delivery/ai-disclosure', 'block', 'AI 披露', 'ai-generated 或 ai-assisted', label === '' ? '未填' : label, '多数 DSP 已要求标注 AI 成分；部分分发商直接拒收未授权训练数据的纯 AI 内容。'))
  }
  if (aiInvolved && Array.isArray(disclosure.destinations) && disclosure.destinations.length === 0) {
    findings.push(finding('delivery/ai-destinations', 'warning', 'AI 披露', '至少勾选一个投放渠道', '空', '不同渠道的披露字段不同，逐渠道确认再提交。'))
  }
  if (delivery.licenseAcknowledged !== true) {
    findings.push(finding('delivery/license-unacknowledged', 'warning', '授权', '确认已阅读引擎条款', '未确认', engine.label + '：' + engine.licensing))
  }

  const artwork = delivery.artwork !== null && typeof delivery.artwork === 'object' ? delivery.artwork : {}
  const width = Number(artwork.widthPx)
  const height = Number(artwork.heightPx)
  if (!(width > 0) || !(height > 0)) {
    findings.push(finding('delivery/artwork-missing', 'warning', '封面', '3000×3000 JPEG', '未填尺寸', '主流分发要求正方形 ≥ 3000×3000、RGB JPEG、无 logo 与外链。'))
  } else if (width !== 3000 || height !== 3000) {
    findings.push(finding('delivery/artwork-size', 'warning', '封面', '3000×3000', width + '×' + height, '尺寸不足会被部分渠道降级或拒收。'))
  }
  if (width > 0 && clean(artwork.format) !== '' && !/^(jpg|jpeg|png)$/i.test(clean(artwork.format))) {
    findings.push(finding('delivery/artwork-format', 'info', '封面', 'JPEG 或 PNG', clean(artwork.format), 'WebP/AVIF 不被所有分发商接受。'))
  }

  const vocalSections = sections.filter((section) => section.instrumental !== true)
  const hasLyrics = clean(delivery.lyrics) !== ''
  if (vocalSections.length > 0 && !hasLyrics && (qc === null || qc.stats === undefined || qc.stats.lines === 0)) {
    findings.push(finding('delivery/lyrics-missing', 'warning', '歌词', '有演唱段落时提交歌词', '未填', '歌词是版税登记与 DSP 同步显示的基础。'))
  }
  if (qc !== null && qc.verdict === 'rework') {
    findings.push(finding('delivery/lyric-qc', 'warning', '歌词体检', 'ready 或 revise', 'rework · ' + String(qc.score) + '/100', '先修掉歌词体检里的警告，再走交付。'))
  }

  const totalSeconds = Number(plan.totals && plan.totals.seconds) || 0
  if (engine.maxDurationSec !== null && totalSeconds > engine.maxDurationSec) {
    findings.push(finding('delivery/duration', 'warning', '时长', '≤ ' + String(engine.maxDurationSec) + ' 秒', String(Math.round(totalSeconds)) + ' 秒', engine.label + ' 单次生成上限更短，需要分段生成。'))
  }

  if (audio === null || audio.ok !== true) {
    findings.push(finding('delivery/master-unmeasured', 'warning', '母带', '实测 LUFS / 真峰', '未测量', '交付前测一次：AI 直出常在 -9 ~ -7 LUFS，直接上传会被平台压回去。'))
  } else if (audio.loudnessMeasured === true) {
    const gain = audio.headline && audio.headline.gainToReference
    if (typeof gain === 'number' && Math.abs(gain) > 1) {
      findings.push(finding('delivery/master-loudness', 'warning', '母带', '-14 LUFS ±1 dB', String(audio.loudness.integrated) + ' LUFS', (gain < 0 ? '衰减 ' : '提升 ') + Math.abs(gain) + ' dB 后再交付。'))
    }
  }

  const releaseDate = clean(delivery.releaseDate)
  if (releaseDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(releaseDate)) {
    findings.push(finding('delivery/release-date', 'warning', '发行日期', 'YYYY-MM-DD', releaseDate, '分发商需要明确的上线日期。'))
  }

  const count = (severity) => findings.filter((entry) => entry.severity === severity).length
  const blocked = count('block') > 0
  const warned = count('warning') > 0
  const verdict = blocked ? 'blocked' : warned ? 'review' : 'ready'

  return {
    ok: true,
    verdict,
    ready: verdict === 'ready',
    counts: { block: count('block'), warning: count('warning'), info: count('info') },
    findings,
    engine: { id: engine.id, label: engine.label, licensing: engine.licensing },
    checklist: [
      { id: 'metadata', label: '标题 / 艺人 / 日期', done: title !== '' && artist !== '' },
      { id: 'identifiers', label: 'ISRC / ISWC', done: ISRC.test(isrc) },
      { id: 'splits', label: '作者与分账 100%', done: writers.length > 0 && Math.abs(writers.reduce((sum, entry) => sum + (Number(entry.share) || 0), 0) - 100) < 0.01 },
      { id: 'disclosure', label: 'AI 披露', done: !aiInvolved || (label !== '' && label !== 'none') },
      { id: 'artwork', label: '封面 3000×3000', done: width === 3000 && height === 3000 },
      { id: 'master', label: '母带已实测（LUFS / 真峰）', done: audio !== null && audio.ok === true && audio.loudnessMeasured === true },
    ],
  }
}

export function renderDeliveryReport(report) {
  const lines = []
  lines.push('# 交付闸门 · ' + (report.verdict === 'ready' ? '✅ 可提交' : report.verdict === 'review' ? '⚠️ 需复核' : '❌ 被阻塞'))
  lines.push('')
  lines.push('阻塞 ' + report.counts.block + ' · 警告 ' + report.counts.warning + ' · 提示 ' + report.counts.info)
  lines.push('')
  for (const item of report.checklist) lines.push('- [' + (item.done ? 'x' : ' ') + '] ' + item.label)
  if (report.findings.length > 0) {
    lines.push('')
    for (const entry of report.findings) {
      lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.where + '：期望 ' + entry.expected + '，实际 ' + entry.actual + '。' + entry.fix)
    }
  }
  return lines.join('\n')
}
