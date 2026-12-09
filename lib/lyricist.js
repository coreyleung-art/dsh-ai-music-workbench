// Lyric craft: hook variants, syllable-budget rewrites, rhyme options, prosody read-out.
import { parseLyrics } from './lyrics.js'
import { prosody, rhymeSuggestions, rhymeSchemeOf, weakEnding } from './rhyme.js'
import { countSyllables } from './words.js'

const CONTRACTIONS = [
  [/\bdo not\b/gi, "don't"], [/\bdoes not\b/gi, "doesn't"], [/\bdid not\b/gi, "didn't"],
  [/\bI am\b/g, "I'm"], [/\bit is\b/gi, "it's"], [/\byou are\b/gi, "you're"], [/\bwe are\b/gi, "we're"],
  [/\bthey are\b/gi, "they're"], [/\bthere is\b/gi, "there's"], [/\bI will\b/g, "I'll"], [/\byou will\b/gi, "you'll"],
  [/\bwill not\b/gi, "won't"], [/\bcannot\b/gi, "can't"], [/\bis not\b/gi, "isn't"], [/\bwas not\b/gi, "wasn't"],
]
const LEADING = /^(?:and|but|so|then|well|oh|yeah)\s+/i
const FILLERS = ['really', 'very', 'just', 'still', 'quite', 'almost', 'maybe', 'honestly', 'literally', 'actually', 'simply']
const ARTICLES = ['the', 'a', 'an']

/** Target schemes by section role; AABB is the workhorse, ABAB reads more conversational. */
export const SCHEME_HINTS = {
  verse: 'AABB 或 ABAB（ABAB 更口语）',
  'pre-chorus': 'ABAB，制造推进',
  chorus: 'AABB 或 AAAA（AAAA 最像口号）',
  hook: 'AAAA',
  bridge: 'ABAB 或 AABB 的反差韵',
  rap: 'AABB 为主，可插入内部韵',
  default: 'AABB',
}

/**
 * Cut a line down to a syllable budget using only deletions and contractions.
 * Every edit is reported; if deletions cannot reach the budget, `ok` is false rather than inventing words.
 */
export function shortenLine(line, target) {
  const before = countSyllables(line)
  let text = String(line || '').trim()
  const edits = []
  let guard = 0
  while (countSyllables(text) > target && guard < 12) {
    guard += 1
    let changed = false
    for (const [pattern, replacement] of CONTRACTIONS) {
      const next = text.replace(pattern, replacement)
      if (next !== text) { edits.push({ kind: 'contraction', from: text.match(pattern)?.[0] || '', to: replacement }); text = next; changed = true; break }
    }
    if (changed) continue
    if (LEADING.test(text)) { edits.push({ kind: 'drop-leading', from: text.match(LEADING)?.[0].trim() || '' }); text = text.replace(LEADING, ''); continue }
    const filler = FILLERS.find((word) => new RegExp('\\b' + word + '\\b', 'i').test(text))
    if (filler !== undefined) { edits.push({ kind: 'drop-filler', from: filler }); text = text.replace(new RegExp('\\s*\\b' + filler + '\\b', 'i'), ''); continue }
    const words = text.split(/\s+/)
    const articleIndex = words.findIndex((word, index) => index > 0 && ARTICLES.includes(word.toLowerCase().replace(/[^a-z]/g, '')))
    if (articleIndex > 0) {
      edits.push({ kind: 'drop-article', from: words[articleIndex] })
      words.splice(articleIndex, 1)
      text = words.join(' ')
      continue
    }
    break
  }
  const after = countSyllables(text)
  return {
    text: text.replace(/\s{2,}/g, ' ').trim(),
    before,
    after,
    target,
    ok: after <= target,
    edits,
    note: after <= target ? '' : '已删到不能再删（' + after + ' 音节），还差 ' + (after - target) + ' 个；必须换词重写，不能继续删。',
  }
}

/** Draft hook shapes built from existing chorus material; these are structures to edit, not finished lyrics. */
export function hookVariants(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const title = String(input.title || '').trim()
  const parsed = parseLyrics(input.text || '')
  const chorus = parsed.sections.filter((section) => section.kind === 'chorus' || section.kind === 'hook')
  const source = chorus.length > 0 ? chorus : parsed.sections
  const lines = source.flatMap((section) => section.lines.map((line) => line.text))
  if (title === '' || lines.length === 0) return []
  const first = lines[0]
  const last = lines[lines.length - 1]
  const lower = title.toLowerCase()
  const drafts = [
    { label: '标题开句', lines: [title, lines[1] || first], rationale: '标题落在副歌第一行，最容易被记住。' },
    { label: '标题收尾', lines: [first + ', ' + lower, last], rationale: '行尾挂标题，长音正好落在标题词上。' },
    { label: '问答式', lines: [first, '(' + title + ') ×2'], rationale: '一句主唱一句回应，副歌密度立刻上来。' },
    { label: '末句重复', lines: [last, title, title], rationale: '结尾连喊两次标题，适合做 fade 或现场合唱。' },
  ]
  return drafts.map((draft) => ({
    label: draft.label,
    lines: draft.lines,
    rationale: draft.rationale,
    syllables: draft.lines.map((line) => countSyllables(line)),
    containsTitle: draft.lines.join(' ').toLowerCase().includes(lower),
  }))
}

/**
 * Full craft report: per-section scheme + prosody, oversized lines with rewrite suggestions, rhyme options, hook drafts.
 */
export function craft(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const text = String(input.text || '')
  const title = String(input.title || '').trim()
  const plan = input.plan !== null && typeof input.plan === 'object' ? input.plan : null
  const parsed = parseLyrics(text)
  const planSections = plan !== null && Array.isArray(plan.sections) ? plan.sections : []
  const byKind = {}
  for (const section of planSections) {
    byKind[section.kind] = byKind[section.kind] || []
    byKind[section.kind].push(section)
  }
  const seen = {}
  const sections = parsed.sections.map((section) => {
    seen[section.kind] = (seen[section.kind] || 0) + 1
    const planned = (byKind[section.kind] || [])[seen[section.kind] - 1]
    const target = planned !== undefined && Array.isArray(planned.syllableTarget)
      ? planned.syllableTarget
      : { verse: [7, 9], chorus: [10, 12], bridge: [7, 10], 'pre-chorus': [7, 10], hook: [8, 11], rap: [10, 16], default: [6, 12] }[section.kind] || [6, 12]
    const scheme = rhymeSchemeOf(section.lines.map((line) => line.text))
    const lines = section.lines.map((line) => {
      const report = prosody(line.text)
      const weak = weakEnding(line.text)
      const words = line.text.trim().match(/[A-Za-z][A-Za-z'-]*/g) || []
      const lastWord = words.length > 0 ? words[words.length - 1] : ''
      return {
        text: line.text,
        syllables: line.syllables,
        over: line.syllables > target[1] + 1 ? line.syllables - target[1] : 0,
        pattern: report === null ? '' : report.pattern,
        run: report === null ? 0 : report.longestRun,
        weak: weak === null ? null : weak.word,
        lastWord,
      }
    })
    return {
      tag: section.tag,
      kind: section.kind,
      target,
      scheme: scheme.scheme,
      coverage: scheme.coverage,
      hint: SCHEME_HINTS[section.kind] || SCHEME_HINTS.default,
      lines,
    }
  })

  const rewrites = []
  for (const section of sections) {
    for (const line of section.lines) {
      if (line.over <= 0) continue
      const shortened = shortenLine(line.text, section.target[1])
      rewrites.push({ section: section.tag, from: line.text, fromSyllables: line.syllables, to: shortened.text, toSyllables: shortened.after, ok: shortened.ok, edits: shortened.edits, note: shortened.note })
    }
  }

  const rhymeOptions = []
  const seenWords = new Set()
  for (const section of sections) {
    for (const line of section.lines) {
      const word = line.lastWord.toLowerCase()
      if (word === '' || seenWords.has(word)) continue
      seenWords.add(word)
      const options = rhymeSuggestions(word, { limit: 6 })
      rhymeOptions.push({ word, section: section.tag, perfect: options.perfect, near: options.near })
      if (rhymeOptions.length >= 8) break
    }
    if (rhymeOptions.length >= 8) break
  }

  const hooks = hookVariants({ title, text })
  const weakCount = sections.reduce((sum, section) => sum + section.lines.filter((line) => line.weak !== null).length, 0)
  const strained = sections.reduce((sum, section) => sum + section.lines.filter((line) => line.run >= 4).length, 0)
  const advice = []
  if (title !== '' && hooks.length > 0 && !hooks.some((hook) => hook.containsTitle && hook.label === '标题开句')) advice.push('把标题放进副歌第一行通常是最省力的记忆点。')
  if (weakCount > 0) advice.push(String(weakCount) + ' 行以虚词结尾：长音会挂在介词/冠词上，换成实词。')
  if (strained > 0) advice.push(String(strained) + ' 行有 4 个以上连续同强弱音节，唱起来会糊或喊。')
  if (rewrites.filter((entry) => !entry.ok).length > 0) advice.push('有 ' + String(rewrites.filter((entry) => !entry.ok).length) + ' 行光删词压不下来，需要换词重写。')

  return {
    ok: true,
    title,
    sections,
    rewrites,
    rhymeOptions,
    hooks,
    advice,
    stats: {
      sections: sections.length,
      lines: sections.reduce((sum, section) => sum + section.lines.length, 0),
      weakEndings: weakCount,
      strained,
      oversize: rewrites.length,
      vocabulary: '拼写级韵脚引擎（近似，不是音标级）',
    },
  }
}

export function renderCraft(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 作词\n\n没有结果。'
  const lines = []
  lines.push('# 作词体检 · ' + (report.title || '未命名'))
  lines.push('')
  lines.push('| 段落 | 韵式 | 建议 | 行 | 韵脚覆盖 |')
  lines.push('| --- | --- | --- | --- | --- |')
  for (const section of report.sections) {
    lines.push('| ' + section.tag + ' | ' + (section.scheme || '—') + ' | ' + section.hint + ' | ' + String(section.lines.length) + ' | ' + Math.round(section.coverage * 100) + '% |')
  }
  if (report.hooks.length > 0) {
    lines.push('')
    lines.push('## 钩子草稿')
    for (const hook of report.hooks) {
      lines.push('- **' + hook.label + '**：' + hook.lines.map((line) => '`' + line + '`').join(' / ') + ' — ' + hook.rationale + '（' + hook.syllables.join('/') + ' 音节）')
    }
  }
  if (report.rewrites.length > 0) {
    lines.push('')
    lines.push('## 压行建议')
    for (const entry of report.rewrites) {
      lines.push('- [' + entry.section + '] `' + entry.from + '`（' + String(entry.fromSyllables) + '）→ `' + entry.to + '`（' + String(entry.toSyllables) + '）' + (entry.ok ? '' : ' · ' + entry.note))
    }
  }
  if (report.rhymeOptions.length > 0) {
    lines.push('')
    lines.push('## 韵脚选项')
    for (const entry of report.rhymeOptions) {
      lines.push('- `' + entry.word + '` 完美韵：' + (entry.perfect.join(', ') || '—') + ' ｜ 近韵：' + (entry.near.join(', ') || '—'))
    }
  }
  if (report.advice.length > 0) {
    lines.push('')
    for (const entry of report.advice) lines.push('- ' + entry)
  }
  return lines.join('\n')
}
