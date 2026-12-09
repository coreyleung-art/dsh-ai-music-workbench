// 反向描述：从可测量的特征反推风格、年代与音色。
// 全部是"最接近谁"的最近邻，不是鉴定。输出必须带置信度与免责说明。
import { PATCHES, PATCH_IDS, getPatch } from './patches.js'
import { renderStem } from './synth.js'
import { fingerprintBuffer, compareFingerprints } from './timbre.js'
import { STYLES, STYLE_IDS, styleDistance } from './library/styles.js'
import { ERAS, ERA_IDS } from './library/eras.js'
import { IMAGERY_BANKS, LYRIC_STYLES, LYRIC_STYLE_IDS, clicheCheck } from './library/lyric.js'
import { rhymeCategoryOf } from './prosody.js'
import { finalOf, pinyinOf } from './zh.js'

const STEM_FOR_PATCH = {
  pad: 'chords', lead: 'melody', air: 'melody', pluck: 'counter', bass: 'bass', kit: 'drums',
}

/** 标准测试音型：C 大三和弦琶音，够长能看出 attack 与滤波。 */
function probeNotes() {
  const out = []
  const pattern = [60, 64, 67, 72, 67, 64]
  pattern.forEach((midi, index) => out.push({ tick: index * 480, midi, dur: 420, velocity: 96 }))
  return out
}

let patchTable = null

/** 用 15 个 patch 各渲染一次标准音型，得到参考指纹表（内存缓存）。 */
export function buildPatchTable() {
  if (patchTable !== null) return patchTable
  const rows = []
  for (const id of PATCH_IDS) {
    const patch = PATCHES[id]
    const buffer = renderStem(probeNotes(), {
      kind: STEM_FOR_PATCH[patch.family] || 'melody',
      bpm: 100, ppq: 480, totalTicks: 6 * 480, patch,
    })
    rows.push({ id, family: patch.family, fingerprint: fingerprintBuffer(buffer), patch })
  }
  patchTable = rows
  return rows
}

export function resetPatchTable() {
  patchTable = null
}

/** 把指纹匹配到最接近的 patch。 */
export function matchPatches(fingerprint, limit) {
  if (fingerprint === null || fingerprint === undefined) return { ok: false, error: '需要指纹。' }
  const table = buildPatchTable()
  const scored = table.map((row) => {
    const cmp = compareFingerprints(fingerprint, row.fingerprint)
    return { id: row.id, family: row.family, distance: cmp === null ? 1 : cmp.distance, byAxis: cmp === null ? {} : cmp.byAxis }
  }).sort((left, right) => left.distance - right.distance)
  const top = scored.slice(0, Number(limit) || 3)
  const spread = scored.length > 1 ? scored[1].distance - scored[0].distance : 0
  return {
    ok: true,
    matches: top,
    best: top[0],
    confidence: Math.round(Math.min(1, 0.35 + spread) * 100) / 100,
    note: '最近邻匹配：距离越小越像；置信度取决于第一名与第二名的差距。',
  }
}

/** 从指纹推断 5 维人设特质（与 patches 的推导互为逆过程）。 */
export function inferTraits(fingerprint) {
  const centroid = Number(fingerprint.centroidHz) || 500
  const brightness = Math.max(0, Math.min(1, Math.log2(Math.max(80, centroid) / 200) / 6))
  const space = Number(fingerprint.highRatio) * 0.6 + Math.min(1, Number(fingerprint.attackMs) / 1500) * 0.4
  const grit = Math.max(0, Math.min(1, Number(fingerprint.highRatio) * 1.1))
  const intimacy = Math.max(0, Math.min(1, 1 - Math.min(1, Number(fingerprint.attackMs) / 2000)))
  return {
    warmth: Math.round((1 - brightness) * 100) / 100,
    brightness: Math.round(brightness * 100) / 100,
    grit: Math.round(grit * 100) / 100,
    space: Math.round(Math.min(1, space) * 100) / 100,
    intimacy: Math.round(intimacy * 100) / 100,
  }
}

/** 音频特征 → 6 维风格特质。 */
export function featuresToTraits(features) {
  const f = features || {}
  const fingerprint = f.fingerprint || {}
  const centroid = Number(fingerprint.centroidHz) || 500
  const brightness = Math.max(0, Math.min(1, Math.log2(Math.max(80, centroid) / 200) / 6))
  const density = Math.max(0, Math.min(1, (Number(f.onsetDensity) || 1) / 6))
  const energy = Math.max(0, Math.min(1, (Number(f.crestDb) > 0 ? (18 - Math.min(18, Number(f.crestDb))) / 18 : 0.4) * 0.6 + density * 0.4))
  const space = Math.max(0, Math.min(1, Number(fingerprint.highRatio) * 0.5 + Math.max(0, Math.min(1, (Number(f.noiseFloorDb) + 60) / 60)) * 0.5))
  const warmth = Math.round((1 - brightness) * 100) / 100
  const swing = 0
  return {
    energy: Math.round(energy * 100) / 100,
    density: Math.round(density * 100) / 100,
    brightness: Math.round(brightness * 100) / 100,
    warmth,
    space: Math.round(space * 100) / 100,
    swing,
  }
}

/** 特质 → 最近的风格（top N）。 */
export function matchStyles(traits, limit) {
  const scored = STYLE_IDS.map((id) => ({ id, label: STYLES[id].label, distance: styleDistance({ traits }, STYLES[id]) }))
    .sort((left, right) => left.distance - right.distance)
  return { ok: true, matches: scored.slice(0, Number(limit) || 3), confidence: Math.round(Math.min(1, scored.length > 1 ? 0.4 + (scored[1].distance - scored[0].distance) : 0.5) * 100) / 100 }
}

/** 音频特征 → 最近的年代（录音工艺相似度）。 */
export function matchEras(features, limit) {
  const hiss = Math.max(0, Math.min(1, (Number(features.noiseFloorDb) + 70) / 50))
  const loudness = Number(features.crestDb) <= 10 ? 1 : Number(features.crestDb) <= 14 ? 0.6 : 0.2
  const mono = features.mono === true ? 1 : 0
  const scored = ERA_IDS.map((id) => {
    const era = ERAS[id]
    const distance = Math.abs(era.recording.hiss - hiss) * 1.0
      + Math.abs(era.recording.brickwall - loudness) * 1.2
      + Math.abs((era.recording.tape >= 0.5 ? 1 : 0) - hiss) * 0.4
      + Math.abs((era.recording.mono === true ? 1 : 0) - mono) * 0.8
    return { id, label: era.label, distance: Math.round(distance * 100) / 100 }
  }).sort((left, right) => left.distance - right.distance)
  return {
    ok: true,
    matches: scored.slice(0, Number(limit) || 2),
    evidence: { noiseFloorDb: features.noiseFloorDb, crestDb: features.crestDb, mono: features.mono === true },
    confidence: Math.round(Math.min(1, scored.length > 1 ? 0.4 + (scored[1].distance - scored[0].distance) : 0.5) * 100) / 100,
  }
}

/**
 * 生成"反向描述"（可直接喂引擎的 prompt 段落）。
 * @param {{features:object, styleMatch:object, eraMatch:object, patchMatch:object}} input
 */
export function describeTrack(input) {
  const features = (input && input.features) || {}
  const style = input.styleMatch && input.styleMatch.best ? input.styleMatch.best : (input.styleMatch && input.styleMatch.matches ? input.styleMatch.matches[0] : null)
  const era = input.eraMatch && input.eraMatch.matches ? input.eraMatch.matches[0] : null
  const patch = input.patchMatch && input.patchMatch.best ? input.patchMatch.best : null
  const bpm = features.tempo && features.tempo.bpm ? Math.round(features.tempo.bpm) : null
  const key = features.key ? features.key.tonic + ' ' + features.key.mode : null
  const parts = []
  if (style) parts.push(STYLES[style.id] === undefined ? style.id : STYLES[style.id].label)
  if (era) parts.push(era.label)
  if (bpm) parts.push(bpm + ' BPM')
  if (key) parts.push(key)
  const timbre = patch ? '主奏音色 ≈ ' + (getPatch(patch.id) === null ? patch.id : getPatch(patch.id).label) + '（' + patch.id + '）' : null
  const tags = []
  if (style && STYLES[style.id] !== undefined) tags.push(...STYLES[style.id].promptTags)
  if (era && ERAS[era.id] !== undefined) tags.push(...ERAS[era.id].promptTags)
  const prompt = parts.join(' · ') + (timbre === null ? '' : ' · ' + timbre) + (tags.length > 0 ? '\n' + tags.slice(0, 8).join(', ') : '')
  return {
    ok: true,
    prompt,
    parts: { style: style === null ? null : style.id, era: era === null ? null : era.id, patch: patch === null ? null : patch.id, bpm, key },
    confidence: {
      style: input.styleMatch && input.styleMatch.confidence !== undefined ? input.styleMatch.confidence : null,
      era: input.eraMatch && input.eraMatch.confidence !== undefined ? input.eraMatch.confidence : null,
      patch: input.patchMatch && input.patchMatch.confidence !== undefined ? input.patchMatch.confidence : null,
    },
    note: '这是统计推断，不是鉴定：风格/年代/音色都是"最接近现有库里的哪一项"，不是"这一定是某首歌"。',
  }
}

export function renderReverse(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 反向描述\n\n❌ ' + String((report && report.error) || '没有结果')
  const lines = ['# 反向描述', '']
  if (report.prompt) lines.push('```', report.prompt, '```', '')
  if (report.traits) lines.push('- 推断特质：' + Object.entries(report.traits).map(([key, value]) => key + ' ' + String(value)).join(' · '))
  if (report.styleMatch) lines.push('- 风格候选：' + report.styleMatch.matches.map((entry) => entry.label + '（' + String(entry.distance) + '）').join(' · '))
  if (report.eraMatch) lines.push('- 年代候选：' + report.eraMatch.matches.map((entry) => entry.label + '（' + String(entry.distance) + '）').join(' · '))
  if (report.patchMatch) lines.push('- 音色候选：' + report.patchMatch.matches.map((entry) => entry.id + '（' + String(entry.distance) + '）').join(' · '))
  if (report.confidence) lines.push('- 置信度：' + Object.entries(report.confidence).map(([key, value]) => key + ' ' + (value === null ? '—' : String(value))).join(' · '))
  lines.push('', '> ' + String(report.note || '这是统计推断，不是鉴定。'))
  return lines.join('\n')
}

const PRONOUNS = {
  first: ['我', '我们', '我哋', 'I', 'me', 'my', 'we', 'us'],
  second: ['你', '妳', '你哋', 'you', 'your'],
  third: ['他', '她', '它', '他们', 'he', 'she', 'they', 'him', 'her'],
}

/** 押韵密度：中文取末字拼音韵母→十三辙，英文退化到末字符比较。 */
function rhymeKeyOfChar(character) {
  if (/[\u3400-\u9fff]/.test(character) === false) return String(character).toLowerCase()
  const pinyin = pinyinOf(character)
  if (pinyin === null) return null
  const final = finalOf(pinyin)
  if (final === null) return null
  return rhymeCategoryOf(final === 'v' ? 'ü' : final)
}

function estimateRhymeDensity(lines) {
  let pairs = 0
  let rhymed = 0
  for (let index = 1; index < lines.length; index += 1) {
    const previous = lines[index - 1].trim()
    const current = lines[index].trim()
    if (previous === '' || current === '') continue
    pairs += 1
    const keyA = rhymeKeyOfChar(previous.slice(-1))
    const keyB = rhymeKeyOfChar(current.slice(-1))
    if (keyA !== null && keyA !== undefined && keyA === keyB) rhymed += 1
    else if (previous.slice(-1) === current.slice(-1)) rhymed += 1
  }
  return pairs === 0 ? 0 : Math.round((rhymed / pairs) * 100) / 100
}

function detectPov(text) {
  const value = String(text || '')
  let best = 'first'
  let bestCount = 0
  for (const [pov, words] of Object.entries(PRONOUNS)) {
    let count = 0
    for (const word of words) {
      const matches = value.split(word).length - 1
      count += matches
    }
    if (count > bestCount) { best = pov; bestCount = count }
  }
  return { pov: best, hits: bestCount }
}

/**
 * 词风反推：从歌词文本推断词风格。
 * @param {string} text
 */
export function reverseLyrics(text) {
  const source = String(text || '')
  if (source.trim() === '') return { ok: false, error: '需要歌词文本。' }
  const lines = source.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '')
  const hanChars = lines.map((line) => (line.match(/[\u3400-\u9fff]/g) || []).length)
  const widths = lines.map((line) => Array.from(line.replace(/[\s，。、,.!?！？]/g, '')).length)
  const averageWidth = widths.reduce((sum, value) => sum + value, 0) / Math.max(1, widths.length)
  const rhymeDensity = estimateRhymeDensity(lines)
  const pov = detectPov(source)
  const imageryHits = {}
  for (const [bankId, bank] of Object.entries(IMAGERY_BANKS)) {
    imageryHits[bankId] = bank.items.filter((item) => source.includes(item)).length
  }
  const imageryTotal = Object.values(imageryHits).reduce((sum, value) => sum + value, 0)
  const imageryDensity = Math.round(Math.min(1, imageryTotal / Math.max(1, widths.length)) * 100) / 100
  const register = /之|其|兮|汝|吾|焉|矣/.test(source) ? 'literary' : /[吧呢啊喔欸]/.test(source) ? 'casual' : 'plain'

  const scored = LYRIC_STYLE_IDS.map((id) => {
    const style = LYRIC_STYLES[id]
    let distance = 0
    // 行长：落在区间内加 0，越远越差
    if (averageWidth < style.lineChars[0]) distance += (style.lineChars[0] - averageWidth) * 0.25
    if (averageWidth > style.lineChars[1]) distance += (averageWidth - style.lineChars[1]) * 0.25
    distance += Math.abs(style.rhymeDensity - rhymeDensity) * 2
    distance += Math.abs(style.imageryDensity - imageryDensity) * 1.5
    if (style.pov !== pov.pov && style.pov !== 'mixed' && pov.pov !== 'mixed') distance += 0.4
    if (style.register === register) distance -= 0.2
    // 五/七言 + 高韵密度是古风的强信号，短句不应被判定为口语
    if (id === 'classical-chinese' && averageWidth <= 8) distance -= 1.0
    return { id, label: style.label, distance: Math.round(Math.max(0, distance) * 100) / 100 }
  }).sort((left, right) => left.distance - right.distance)

  const cliche = clicheCheck(source)
  return {
    ok: true,
    style: scored[0].id,
    matches: scored.slice(0, 3),
    evidence: {
      lines: lines.length,
      averageWidth: Math.round(averageWidth * 10) / 10,
      hanRate: Math.round((hanChars.reduce((sum, value) => sum + value, 0) / Math.max(1, widths.reduce((sum, value) => sum + value, 0))) * 100) / 100,
      rhymeDensity,
      imageryDensity,
      imageryHits,
      pov: pov.pov,
      register,
      cliche,
    },
    confidence: Math.round(Math.min(1, 0.4 + (scored[1].distance - scored[0].distance)) * 100) / 100,
    note: '词风反推靠行长、韵密度、意象密度、人称与语域；它判断的是"写法像哪一类"，不是"写得好不好"。',
  }
}

export function renderLyricReverse(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 词风反推\n\n❌ ' + String((report && report.error) || '没有结果')
  const lines = ['# 词风反推 · ' + String(report.style), '', '- 候选：' + report.matches.map((entry) => entry.label + '（' + String(entry.distance) + '）').join(' · '), '- 证据：' + String(report.evidence.lines) + ' 行 · 平均 ' + String(report.evidence.averageWidth) + ' 字 · 韵密度 ' + String(report.evidence.rhymeDensity) + ' · 意象密度 ' + String(report.evidence.imageryDensity) + ' · 人称 ' + String(report.evidence.pov) + ' · 语域 ' + String(report.evidence.register), '- 置信度 ' + String(report.confidence) + (report.evidence.cliche.count > 0 ? ' · 陈词滥调 ' + report.evidence.cliche.hits.join('、') : ''), '', '> ' + String(report.note || '')]
  return lines.join('\n')
}
