// Lyric analysis: structure parsing, rule-based readiness score, and prosody checks.
import { BIAS_WORDS, CLICHES } from './presets.js'
import { prosody, rhymeSchemeOf } from './rhyme.js'
import { countSyllables, countWords, syllables } from './words.js'

export { countSyllables, countWords, syllables }

const DEFAULT_TARGETS = { verse: [7, 9], chorus: [10, 12], 'pre-chorus': [7, 10], hook: [8, 11], bridge: [7, 10], rap: [10, 16], default: [6, 12] }

export function kindOfTag(tag) {
  const text = String(tag || '').toLowerCase().trim()
  if (text === '') return 'unknown'
  if (/^pre[\s-]?chorus|^pre$/.test(text)) return 'pre-chorus'
  if (/^post[\s-]?chorus/.test(text)) return 'post-chorus'
  if (/^chorus/.test(text)) return 'chorus'
  if (/^(verse|v)\s*\d/.test(text) || /^verse$/.test(text)) return 'verse'
  if (/^hook/.test(text)) return 'hook'
  if (/^bridge/.test(text)) return 'bridge'
  if (/^rap/.test(text)) return 'rap'
  if (/^intro/.test(text)) return 'intro'
  if (/^(outro|end|ending)/.test(text)) return 'outro'
  if (/^(breakdown|break)/.test(text)) return 'breakdown'
  if (/^drop/.test(text)) return 'drop'
  if (/^solo/.test(text)) return 'solo'
  if (/^dance/.test(text)) return 'dance-break'
  if (/^build/.test(text)) return 'build'
  return 'unknown'
}

function isCue(line) {
  const text = String(line || '').trim()
  return text.startsWith('(') && text.endsWith(')')
}

/** Parse `[Tag]`-delimited lyrics into sections with per-line syllables. */
export function parseLyrics(text) {
  const source = String(text || '')
  const rawLines = source.split(/\r?\n/)
  const sections = []
  let current = null
  const loose = []
  for (const rawLine of rawLines) {
    const line = rawLine.trim()
    if (line === '') continue
    const tagMatch = /^\[([^\]]+)\]$/.exec(line)
    if (tagMatch !== null) {
      current = { tag: tagMatch[1].trim(), kind: kindOfTag(tagMatch[1]), lines: [], cues: [] }
      sections.push(current)
      continue
    }
    if (current === null) {
      loose.push(line)
      continue
    }
    if (isCue(line)) {
      current.cues.push(line)
      continue
    }
    current.lines.push({ text: line, syllables: countSyllables(line), words: countWords(line) })
  }
  if (sections.length === 0) {
    const lines = loose.filter((line) => !isCue(line)).map((line) => ({ text: line, syllables: countSyllables(line), words: countWords(line) }))
    if (lines.length > 0) sections.push({ tag: '(no tag)', kind: 'unknown', lines, cues: [] })
  }
  return { sections, loose, hasTags: sections.some((section) => section.tag !== '(no tag)') }
}

/** Rhyme scheme for parsed section lines (delegates to the shared rhyme engine). */
export function rhymeScheme(lines) {
  const texts = (Array.isArray(lines) ? lines : []).map((line) => (line !== null && typeof line === 'object' ? String(line.text || '') : String(line || '')))
  return rhymeSchemeOf(texts)
}

function finding(ruleId, severity, where, expected, actual, fix) {
  return { ruleId, severity, where, expected, actual, fix }
}

const SEVERITY_PENALTY = { block: 20, warning: 8, info: 3 }

/**
 * Rule-based lyric QC. Deterministic: same text and targets always produce the same score.
 * `plan` is optional; when present, section targets come from the arrangement.
 */
export function qcLyrics(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const text = String(input.text || '')
  const spec = input.spec !== null && typeof input.spec === 'object' ? input.spec : {}
  const plan = input.plan !== null && typeof input.plan === 'object' ? input.plan : null
  const title = String(input.title || spec.title || '').trim()
  const parsed = parseLyrics(text)
  const findings = []

  const planSections = plan !== null && Array.isArray(plan.sections) ? plan.sections : []
  const byKind = {}
  for (const section of planSections) {
    byKind[section.kind] = byKind[section.kind] || []
    byKind[section.kind].push(section)
  }
  const seenKind = {}

  const sectionReports = parsed.sections.map((section) => {
    seenKind[section.kind] = (seenKind[section.kind] || 0) + 1
    const planned = planSections.length > 0 ? (byKind[section.kind] || [])[seenKind[section.kind] - 1] : undefined
    const target = planned !== undefined && Array.isArray(planned.syllableTarget)
      ? planned.syllableTarget
      : (DEFAULT_TARGETS[section.kind] || DEFAULT_TARGETS.default)
    const counts = section.lines.map((line) => line.syllables)
    const total = counts.reduce((sum, value) => sum + value, 0)
    const average = counts.length === 0 ? 0 : total / counts.length
    const rhyme = rhymeScheme(section.lines)
    const lineIssues = []
    for (const line of section.lines) {
      const low = target[0] - 2
      const high = target[1] + 2
      if (line.syllables < low || line.syllables > high) {
        lineIssues.push({ text: line.text, syllables: line.syllables, expected: target.slice() })
      }
    }
    const weakLines = section.lines.map((line) => ({ line, report: prosody(line.text) })).filter((entry) => entry.report !== null && entry.report.weakEnding !== null)
    const strained = section.lines.map((line) => ({ line, report: prosody(line.text) })).filter((entry) => entry.report !== null && entry.report.flagged)
    return {
      tag: section.tag,
      kind: section.kind,
      target,
      lines: section.lines,
      cues: section.cues,
      average: Math.round(average * 10) / 10,
      total,
      rhyme,
      flagged: lineIssues,
      weakEndings: weakLines.map((entry) => ({ text: entry.line.text, word: entry.report.weakEnding.word })),
      strained: strained.map((entry) => ({ text: entry.line.text, run: entry.report.longestRun, hint: entry.report.hint })),
      planned: planned !== undefined,
    }
  })

  const allLines = sectionReports.flatMap((section) => section.lines)
  const words = countWords(text)
  const chars = text.length
  const limit = Number(spec.lyricsMax) > 0 ? Number(spec.lyricsMax) : (spec.rap === true ? 500 : 350)

  if (!parsed.hasTags) {
    findings.push(finding('lyrics/section-tag-missing', 'warning', '全文', '[Verse 1] [Chorus] 等段落标签', '没有任何段落标签', '至少给每个段落加一个 [Verse] / [Chorus] 标签，AI 才知道段落角色。'))
  }
  for (const section of sectionReports) {
    if (section.kind === 'unknown') {
      findings.push(finding('lyrics/section-unknown-tag', 'info', '[' + section.tag + ']', '标准段落标签', section.tag, '未知标签会被引擎忽略或当成歌词，建议改成 [Verse] / [Chorus] 等标准写法。'))
    }
    if (section.lines.length === 0 && section.kind !== 'unknown') {
      findings.push(finding('lyrics/empty-section', 'warning', '[' + section.tag + ']', '至少一行歌词', '空段落', '空段落会被引擎自动填词或跳过；器乐段请写成 [Drop] 之类并留空。'))
    }
    if (section.lines.length > 0 && Math.abs(section.average - (section.target[0] + section.target[1]) / 2) > 2) {
      findings.push(finding('lyrics/syllable-average', 'warning', '[' + section.tag + ']',
        '平均 ' + section.target[0] + '–' + section.target[1] + ' 音节/行', String(section.average) + ' 音节/行',
        '把这一段的句子改到目标音节区间，唱起来才不会被压缩或拖拍。'))
    }
    if (section.flagged.length > 0) {
      findings.push(finding('lyrics/line-syllables', 'info', '[' + section.tag + ']',
        '每行 ' + section.target[0] + '–' + section.target[1] + '（±2 可接受）', String(section.flagged.length) + ' 行超出', '超出明显的行拆成两行，或删掉形容词。'))
    }
    if ((section.kind === 'verse' || section.kind === 'chorus') && section.lines.length >= 4 && section.rhyme.coverage < 0.5) {
      findings.push(finding('lyrics/rhyme-coverage', 'info', '[' + section.tag + ']', '押韵覆盖率 ≥ 50%', Math.round(section.rhyme.coverage * 100) + '%', '把行尾换成同韵母的词，或改成 AABB 结构。'))
    }
    if (section.weakEndings.length > 0) {
      findings.push(finding('lyrics/weak-ending', 'info', '[' + section.tag + ']',
        '行尾落在实词上', section.weakEndings.length + ' 行以虚词结尾（' + section.weakEndings.map((entry) => '“' + entry.word + '”').join('、') + '）',
        '行尾是虚词时重音落不下来，长音会挂在介词/冠词上；换成实词结尾。'))
    }
    if (section.strained.length > 0) {
      findings.push(finding('lyrics/stress-run', 'info', '[' + section.tag + ']',
        '不倒连续 4 个以上同强弱音节', section.strained.length + ' 行', section.strained.map((entry) => entry.hint).join(' ')))
    }
  }

  if (words > limit) {
    findings.push(finding('lyrics/word-count', words > limit * 1.5 ? 'warning' : 'info', '全文', '≤ ' + limit + ' 词', words + ' 词', '歌词太长会让引擎赶唱或直接跳段，删掉重复的副歌或一段主歌。'))
  }
  if (words > 0 && words < 60 && spec.rap !== true) {
    findings.push(finding('lyrics/word-count-low', 'info', '全文', '≥ 60 词', words + ' 词', '词太少通常是纯器乐或只有一句 hook，确认这是想要的形式。'))
  }

  const lowered = text.toLowerCase()
  const hits = BIAS_WORDS.filter((word) => new RegExp('\\b' + word + 's?\\b').test(lowered))
  if (hits.length > 0) {
    findings.push(finding('lyrics/model-bias-words', 'info', '全文', '不依赖模型偏置词', hits.join(', '), '这些词是模型的默认偏好，会被反复插入；主动改写能降低“AI 味”。'))
  }
  const cliches = CLICHES.filter((phrase) => lowered.includes(phrase))
  if (cliches.length > 0) {
    findings.push(finding('lyrics/cliche', 'info', '全文', '避免陈词', cliches.join(' · '), '换成具体的画面或动作，比抽象的“自由/燃烧”更有记忆点。'))
  }

  const normalized = allLines.map((line) => line.text.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff ]/g, '').trim())
  const duplicates = normalized.filter((line, index) => line !== '' && normalized.indexOf(line) !== index)
  if (duplicates.length > 0) {
    findings.push(finding('lyrics/duplicate-lines', 'info', '全文', '无重复行', String(new Set(duplicates).size) + ' 行重复', '副歌重复是正常的；主歌重复会显得词穷。'))
  }

  if (title !== '' && sectionReports.some((section) => section.kind === 'chorus')) {
    const titleTokens = title.toLowerCase().split(/\s+/).filter((token) => token.length > 2)
    const chorusText = sectionReports.filter((section) => section.kind === 'chorus').map((section) => section.lines.map((line) => line.text).join(' ')).join(' ').toLowerCase()
    const present = titleTokens.length === 0 ? chorusText.includes(title.toLowerCase()) : titleTokens.some((token) => chorusText.includes(token))
    if (!present) {
      findings.push(finding('lyrics/title-not-in-chorus', 'warning', '副歌', '标题词出现在副歌', '未出现', '把标题（或它的一半）放进副歌第一句，听感上才“叫得出名字”。'))
    }
  }

  const vocalKinds = sectionReports.filter((section) => section.lines.length > 0)
  if (vocalKinds.length > 0 && !sectionReports.some((section) => section.kind === 'chorus' || section.kind === 'hook')) {
    findings.push(finding('lyrics/no-chorus', 'warning', '全文', '至少一个 [Chorus] 或 [Hook]', '没有副歌', '加一段副歌，或确认这是有意为之的叙事曲。'))
  }

  if (allLines.length > 0) {
    const hardWords = allLines.flatMap((line) => String(line.text).split(/\s+/)).filter((word) => syllables(word) > 4)
    if (hardWords.length > 0) {
      findings.push(finding('lyrics/long-words', 'info', '全文', '少用 5 音节以上的词', hardWords.slice(0, 6).join(', '), '长词在旋律里会被压扁；换成短词或拆成两个词。'))
    }
    const cluster = allLines.filter((line) => /^[^a-zA-Z]*[bcdfghjklmnpqrstvwxz]{3,}/i.test(line.text))
    if (cluster.length > 0) {
      findings.push(finding('lyrics/hard-onset', 'info', '行首', '避免 3 个以上连续辅音开头', String(cluster.length) + ' 行', '行首连缀难起音，加一个元音或换词。'))
    }
  }

  const score = findings.reduce((value, entry) => value - (SEVERITY_PENALTY[entry.severity] || 0), 100)
  const clamped = Math.max(0, Math.min(100, score))
  const blocked = findings.some((entry) => entry.severity === 'block')
  const verdict = blocked || clamped < 60 ? 'rework' : clamped < 85 ? 'revise' : 'ready'

  return {
    ok: true,
    score: clamped,
    verdict,
    stats: {
      sections: sectionReports.length,
      lines: allLines.length,
      words,
      chars,
      wordLimit: limit,
      averageSyllables: allLines.length === 0 ? 0 : Math.round((allLines.reduce((sum, line) => sum + line.syllables, 0) / allLines.length) * 10) / 10,
    },
    sections: sectionReports,
    findings,
    summary: sectionReports.map((section) => ({
      tag: section.tag,
      kind: section.kind,
      lines: section.lines.length,
      average: section.average,
      rhyme: section.rhyme.scheme,
    })),
  }
}

export function renderLyricReport(report) {
  const lines = []
  lines.push('# 歌词体检 ' + (report.verdict === 'ready' ? '✅ 可生成' : report.verdict === 'revise' ? '⚠️ 建议修改' : '❌ 需要重写') + ' · ' + String(report.score) + '/100')
  lines.push('')
  lines.push('- 段落 ' + report.stats.sections + ' · 行 ' + report.stats.lines + ' · 词 ' + report.stats.words + '/' + report.stats.wordLimit + ' · 平均 ' + report.stats.averageSyllables + ' 音节/行')
  lines.push('')
  lines.push('| 段落 | 行 | 平均音节 | 韵式 |')
  lines.push('| --- | --- | --- | --- |')
  for (const section of report.sections) {
    lines.push('| ' + section.tag + ' | ' + section.lines.length + ' | ' + section.average + '/' + section.target[0] + '–' + section.target[1] + ' | ' + (section.rhyme.scheme || '—') + ' |')
  }
  if (report.findings.length > 0) {
    lines.push('')
    lines.push('## 问题')
    for (const entry of report.findings) {
      lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.where + '：期望 ' + entry.expected + '，实际 ' + entry.actual + '。修法：' + entry.fix)
    }
  } else {
    lines.push('')
    lines.push('没有发现问题。')
  }
  return lines.join('\n')
}
