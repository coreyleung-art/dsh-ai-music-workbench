// 库编排器：把风格 / 年代 / 流派 / 词风格 组合起来作用到作品上，并做冲突检查。
import { STYLES, STYLE_IDS, findStyle, styleDistance, styleSummary } from './styles.js'
import { ERAS, ERA_IDS, eraStyleCompatibility, findEra } from './eras.js'
import {
  CLICHES, FORMS, FORM_IDS, IMAGERY_BANKS, IMAGERY_IDS, LYRIC_ERAS, LYRIC_ERA_IDS,
  LYRIC_GENRES, LYRIC_GENRE_IDS, LYRIC_STYLES, LYRIC_STYLE_IDS, RHYME_SCHEMES,
  RHYME_SCHEME_IDS, clicheCheck, imageryFor, lyricProfile,
} from './lyric.js'
import { GENRES } from '../presets.js'
import { findGenreStrict } from '../presets.js'
import { GENRE_EXTRA_COUNT, genreEraHints } from './genres-extra.js'
import { getPatch } from '../patches.js'

export { STYLES, STYLE_IDS, ERAS, ERA_IDS, LYRIC_STYLES, LYRIC_STYLE_IDS, LYRIC_GENRES, LYRIC_GENRE_IDS, LYRIC_ERAS, LYRIC_ERA_IDS, FORMS, RHYME_SCHEMES, IMAGERY_BANKS, CLICHES }
export { findStyle, findEra, styleDistance, styleSummary, eraStyleCompatibility, clicheCheck, imageryFor, lyricProfile, genreEraHints }
export { GENRE_EXTRA_COUNT }

/** 全部库的清单（带数量），给 list 主题用。 */
export function libraryOverview() {
  return {
    ok: true,
    composition: {
      styles: STYLE_IDS.length,
      eras: ERA_IDS.length,
      genres: GENRES.length,
    },
    lyric: {
      styles: LYRIC_STYLE_IDS.length,
      genres: LYRIC_GENRE_IDS.length,
      eras: LYRIC_ERA_IDS.length,
      forms: FORM_IDS.length,
      rhymeSchemes: RHYME_SCHEME_IDS.length,
      imageryBanks: IMAGERY_IDS.length,
      cliches: CLICHES.length,
    },
    note: '词与曲各有一套风格/流派/年代；曲还有特质向量与年代录音特征，词还有结构、韵式与意象库。',
  }
}

/**
 * 把风格应用到 composition 的结构上：patches、articulation、groove。
 * @returns {{ok:boolean, composition?:object, patches?:object, warnings?:Array}}
 */
export function applyCompositionStyle(composition, styleOrId) {
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const style = typeof styleOrId === 'string' ? findStyle(styleOrId) : styleOrId
  if (style === null || style === undefined || style.traits === undefined) {
    return { ok: false, error: '未知风格：' + String(styleOrId) }
  }
  const warnings = []
  const patches = Object.assign({}, style.patches)
  for (const [stem, id] of Object.entries(patches)) {
    if (getPatch(id) === null) warnings.push({ ruleId: 'style/missing-patch', message: style.label + ' 的 ' + stem + ' 指向不存在的音色 ' + id })
  }
  const bpm = Number(composition.bpm) || 100
  if (bpm < style.bpm[0] || bpm > style.bpm[1]) {
    warnings.push({ ruleId: 'style/bpm', message: style.label + ' 的常用速度是 ' + style.bpm.join('–') + ' BPM，当前是 ' + bpm })
  }
  return {
    ok: true,
    style: { id: style.id, label: style.label, family: style.family, traits: style.traits },
    composition: Object.assign({}, composition, { patches, style: style.id }),
    patches,
    articulation: style.articulation,
    groove: style.groove,
    bpmBand: style.bpm,
    arrangement: style.arrangement,
    warnings,
    note: '风格给的是音色与编配基线；具体旋律仍由 compose 生成。',
  }
}

/** 全部库的交叉引用校验：不能有指向不存在音色的条目。 */
export function validateLibrary() {
  const problems = []
  for (const id of STYLE_IDS) {
    const entry = STYLES[id]
    for (const [stem, patchId] of Object.entries(entry.patches)) {
      if (getPatch(patchId) === null) problems.push('style ' + id + '.' + stem + ' → 未知 patch ' + patchId)
    }
    for (const tag of entry.promptTags) {
      if (typeof tag !== 'string' || tag.trim() === '') problems.push('style ' + id + ' 有空 promptTag')
    }
  }
  for (const id of ERA_IDS) {
    const entry = ERAS[id]
    if (entry.range[1] - entry.range[0] !== 9) problems.push('era ' + id + ' range 不是十年')
  }
  for (const id of LYRIC_STYLE_IDS) {
    const entry = LYRIC_STYLES[id]
    if (entry.lineChars[0] >= entry.lineChars[1]) problems.push('lyric style ' + id + ' 行长区间无效')
    for (const bank of Object.keys(entry.imagery)) {
      if (IMAGERY_BANKS[bank] === undefined) problems.push('lyric style ' + id + ' 引用了未知意象库 ' + bank)
    }
  }
  for (const id of LYRIC_ERA_IDS) {
    if (LYRIC_ERAS[id].lineChars[0] >= LYRIC_ERAS[id].lineChars[1]) problems.push('lyric era ' + id + ' 行长区间无效')
  }
  return {
    ok: problems.length === 0,
    problems,
    counts: libraryOverview().composition,
    lyricCounts: libraryOverview().lyric,
  }
}

/**
 * 冲突检查：风格 × 年代 × 人设 × 方言。
 * @param {{style?:string, era?:string, persona?:string, dialect?:string, text?:string}} options
 */
export function checkConsistency(options) {
  const input = options || {}
  const findings = []
  const style = input.style === undefined ? null : findStyle(input.style)
  const era = input.era === undefined ? null : findEra(input.era)
  if (input.style !== undefined && style === null) findings.push({ ruleId: 'check/unknown-style', what: '找不到风格「' + String(input.style) + '」', fix: '用 library list 查看可用 id。' })
  if (input.era !== undefined && era === null) findings.push({ ruleId: 'check/unknown-era', what: '找不到年代「' + String(input.era) + '」', fix: '用 library list 查看可用 id。' })
  if (style !== null && era !== null) {
    const compatibility = eraStyleCompatibility(style, era)
    for (const clash of compatibility.clashes || []) findings.push(clash)
  }
  // 人设 × 风格：特质差太大说明"这个声音唱这个流派"不成立
  if (input.persona !== undefined && style !== null) {
    findings.push({
      ruleId: 'check/persona-style',
      what: '人设「' + String(input.persona) + '」与风格「' + style.label + '」需要人工确认是否自洽',
      fix: '用 persona get 看人设特质，和风格的 energy/brightness 对一下。',
      severity: 'info',
    })
  }
  // 方言 × 风格：有的风格会盖掉方言特征
  if (input.dialect !== undefined && style !== null) {
    const dialectText = String(input.dialect).toLowerCase()
    if ((dialectText.includes('maqam') || dialectText.includes('indian')) && /edm|trap|house/.test(style.groove + ' ' + style.family)) {
      findings.push({
        ruleId: 'check/dialect-style',
        what: '方言「' + String(input.dialect) + '」的微分音与装饰音在「' + style.label + '」里会被压平',
        fix: '要么标注为 fusion，要么换更留白的风格。',
      })
    }
  }
  const cliche = input.text === undefined ? null : clicheCheck(input.text)
  if (cliche !== null && cliche.count > 0) {
    findings.push({ ruleId: 'check/cliche', what: '文本命中陈词滥调：' + cliche.hits.join('、'), fix: '换具体意象；' + cliche.note })
  }
  return {
    ok: true,
    findings,
    level: findings.length === 0 ? 'clean' : findings.some((entry) => entry.ruleId === 'era/style-clash') ? 'conflicting' : 'notice',
    cliche,
    style: style === null ? null : style.id,
    era: era === null ? null : era.id,
  }
}

export function renderLibraryReport(report) {
  if (report === null || report === undefined) return '—'
  if (report.ok !== true) return '# 内容库\n\n❌ ' + String(report.error || '失败')
  if (report.composition !== undefined) {
    const lines = ['# 内容库总量', '', '## 曲', '']
    lines.push('- 风格 ' + String(report.composition.styles) + ' · 年代 ' + String(report.composition.eras) + ' · 流派 ' + String(report.composition.genres))
    lines.push('', '## 词', '')
    lines.push('- 风格 ' + String(report.lyric.styles) + ' · 流派 ' + String(report.lyric.genres) + ' · 年代 ' + String(report.lyric.eras))
    lines.push('- 结构 ' + String(report.lyric.forms) + ' · 韵式 ' + String(report.lyric.rhymeSchemes) + ' · 意象库 ' + String(report.lyric.imageryBanks) + ' · 陈词滥调词 ' + String(report.lyric.cliches))
    lines.push('', '> ' + String(report.note || ''))
    return lines.join('\n')
  }
  if (Array.isArray(report.findings)) {
    const lines = ['# 一致性检查 · ' + String(report.level), '']
    if (report.findings.length === 0) lines.push('- 没有发现冲突')
    for (const entry of report.findings) lines.push('- `' + entry.ruleId + '` ' + entry.what + ' → ' + (entry.fix || '人工确认'))
    return lines.join('\n')
  }
  if (report.banks !== undefined) {
    const lines = ['# 意象建议 · ' + String(report.style), '']
    for (const entry of report.banks) lines.push('- ' + entry.label + '（权重 ' + String(entry.weight) + '）：' + entry.items.join('、'))
    return lines.join('\n')
  }
  if (report.style !== undefined && report.lineChars !== undefined) {
    const lines = ['# 词写法 · ' + String(report.style), '',
      '- 行长 ' + report.lineChars.join('–') + ' 字 · 韵密度 ' + String(report.rhymeDensity) + ' · 意象密度 ' + String(report.imageryDensity),
      '- 人称 ' + String(report.pov) + ' · 语域 ' + String(report.register) + ' · 韵式 ' + String(report.rhymeScheme)]
    for (const entry of report.do) lines.push('- ✅ ' + entry)
    for (const entry of report.avoid) lines.push('- ⛔ ' + entry)
    for (const warning of report.warnings || []) lines.push('- ⚠️ ' + warning.message)
    return lines.join('\n')
  }
  return '# 内容库\n\n' + JSON.stringify(report, null, 2)
}

/** 单个流派的完整信息（含别名、映射到的风格与年代提示）。 */
export function genreDetail(value) {
  const genre = findGenreStrict(value)
  if (genre === null) return { ok: false, error: '未知流派：' + String(value) }
  return {
    ok: true,
    genre: {
      id: genre.id, label: genre.label, aliases: genre.aliases,
      bpm: genre.bpm, bpmDefault: genre.bpmDefault, key: genre.key,
      vocal: genre.vocal, instruments: genre.instruments, mix: genre.mix,
      style: genre.style || null, eras: genre.eras || [],
      derivedFrom: genre.derivedFrom || null,
    },
    counts: { aliases: genre.aliases.length, eras: (genre.eras || []).length },
    note: genre.style === undefined ? '这个流派没有绑定制作风格，音色沿用方言/人设。' : '流派映射到风格「' + genre.style + '」。',
  }
}

/** 全部流派：含别名、风格映射与年代提示。 */
export function genreLibraryList() {
  return {
    ok: true,
    count: GENRES.length,
    aliases: GENRES.reduce((sum, genre) => sum + genre.aliases.length, 0),
    genres: GENRES.map((genre) => ({
      id: genre.id, label: genre.label, aliases: genre.aliases,
      bpm: genre.bpm, style: genre.style || null, eras: genre.eras || [],
    })),
    note: '流派是"作品属于哪一类"，风格是"怎么做出来"，年代是"什么年代的录音工艺"。',
  }
}

/** 流派 × 年代矩阵：给一个流派，返回它常见年代与冲突年代。 */
export function genreEraMatrix(value) {
  const genre = findGenreStrict(value)
  if (genre === null) return { ok: false, error: '未知流派：' + String(value) }
  const eras = genre.eras || []
  const clashes = []
  for (const eraId of ERA_IDS) {
    const era = ERAS[eraId]
    const style = genre.style === undefined ? null : findStyle(genre.style)
    if (style === null) continue
    const compatibility = eraStyleCompatibility(style, era)
    if (compatibility.level !== 'compatible') {
      clashes.push({ era: eraId, level: compatibility.level, what: compatibility.clashes.map((entry) => entry.what).join('；') })
    }
  }
  return {
    ok: true,
    genre: genre.id,
    style: genre.style || null,
    recommended: eras,
    clashes,
    note: 'recommended 是这个流派常见的年代；clashes 是"技术上会打架"的年代组合。',
  }
}
