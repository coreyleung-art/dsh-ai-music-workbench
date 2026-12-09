// Engine-aware prompt construction: descriptor budgets, synonym collapsing, and section-tag dialects.
import { SYNONYM_GROUPS, findEngine } from './presets.js'
import { findDialect } from './dialects.js'
import { parseLyrics } from './lyrics.js'

/** English style-box tags per genre id. Chinese labels read well in the panel, poorly in a prompt. */
const GENRE_TAGS = {
  pop: 'pop',
  'indie-folk': 'indie folk',
  'hip-hop-trap': 'trap',
  'boom-bap': 'boom bap',
  house: 'house',
  techno: 'techno',
  synthwave: 'synthwave',
  lofi: 'lo-fi chill',
  'alt-rock': 'alt rock',
  'rnb-soul': 'r&b soul',
  cinematic: 'cinematic orchestral',
  'k-pop': 'k-pop',
}

const DANCE_GENRES = new Set(['house', 'techno', 'hip-hop-trap', 'boom-bap', 'k-pop'])

function clean(value) {
  return String(value || '').trim().replace(/\s+/g, ' ')
}

function dedupe(descriptors) {
  const kept = []
  const removed = []
  const seen = new Set()
  const usedGroups = new Set()
  const groupOf = new Map()
  for (let index = 0; index < SYNONYM_GROUPS.length; index += 1) {
    for (const member of SYNONYM_GROUPS[index]) groupOf.set(member, index)
  }
  for (const descriptor of descriptors) {
    const key = descriptor.text.toLowerCase()
    if (seen.has(key)) { removed.push({ text: descriptor.text, reason: '重复' }); continue }
    // "dizi" is covered by "dizi flute": keep the fuller descriptor, drop the redundant one.
    if (key.length >= 3) {
      const covered = kept.find((entry) => {
        const other = entry.text.toLowerCase()
        return other !== key && (other.includes(key) || key.includes(other))
      })
      if (covered !== undefined) {
        removed.push({ text: descriptor.text, reason: '与「' + covered.text + '」重叠' })
        continue
      }
    }
    const group = groupOf.get(key)
    if (group !== undefined && usedGroups.has(group)) {
      const owner = kept.find((entry) => groupOf.get(entry.text.toLowerCase()) === group)
      removed.push({ text: descriptor.text, reason: '与「' + (owner !== undefined ? owner.text : '同组词') + '」同义' })
      continue
    }
    seen.add(key)
    if (group !== undefined) usedGroups.add(group)
    kept.push(descriptor)
  }
  return { kept, removed }
}

function descriptorsOf(spec, voice, dialect, personaLine) {
  const list = []
  const tag = GENRE_TAGS[spec.genreId] || clean(spec.genre)
  // Dialect tags go first: they describe the idiom more specifically than the genre label.
  if (dialect !== null && dialect !== undefined) {
    for (const entry of (dialect.promptTags || []).slice(0, 4)) list.push({ text: clean(entry), priority: 0.5, group: '方言' })
  }
  list.push({ text: tag, priority: 0, group: '核心' })
  if (Number(spec.bpm) > 0) list.push({ text: String(spec.bpm) + ' BPM', priority: 1, group: '速度' })
  if (clean(spec.key) !== '') list.push({ text: 'in ' + clean(spec.key), priority: 1, group: '调性' })
  // A measured voice profile beats a guessed descriptor: it came out of the reference recording.
  const measured = voice !== null && voice !== undefined && voice.profile !== undefined && typeof voice.profile.promptLine === 'string'
    ? clean(voice.profile.promptLine)
    : ''
  // Priority: measured voice > persona > genre default.
  const vocal = measured !== '' ? measured : (personaLine !== '' ? personaLine : clean(spec.vocal))
  const hasVocals = vocal !== '' && !/^(instrumental|no vocal)/i.test(vocal)
  if (hasVocals) list.push({ text: vocal, priority: 2, group: measured !== '' ? '实测声线' : '人声' })
  // Dialect instruments are already merged into spec.instruments by the planner; the tags carry the idiom words.
  for (const instrument of (spec.instruments || []).slice(0, 4)) list.push({ text: clean(instrument), priority: 3, group: '乐器' })
  for (const mood of (spec.mood || []).slice(0, 3)) list.push({ text: clean(mood), priority: 4, group: '情绪' })
  for (const note of (spec.mix || []).slice(0, 2)) list.push({ text: clean(note), priority: 5, group: '混音' })
  for (const reference of (spec.references || []).slice(0, 2)) list.push({ text: clean(reference), priority: 6, group: '参考' })
  return list
}

function assemble(descriptors, limit) {
  const kept = []
  const dropped = []
  let length = 0
  for (const descriptor of descriptors) {
    const addition = (kept.length === 0 ? 0 : 2) + descriptor.text.length
    if (typeof limit === 'number' && length + addition > limit) {
      dropped.push(descriptor.text)
      continue
    }
    kept.push(descriptor)
    length += addition
  }
  let text = kept.map((entry) => entry.text).join(', ')
  if (typeof limit === 'number' && text.length > limit) {
    text = text.slice(0, Math.max(0, limit - 1)) + '…'
  }
  return { text, kept, dropped, used: text.length }
}

function formatTag(section, engine) {
  const base = section.instrumental === true ? section.role : (section.label || section.role)
  if (engine.barTags === true) return '[' + String(base).toUpperCase() + ' ' + String(section.bars) + ']'
  return '[' + base + ']'
}

function cueLine(section) {
  const parts = []
  const on = Object.entries(section.layers || {}).filter(([, value]) => value !== 'off').map(([key]) => key)
  parts.push('energy ' + String(section.energy))
  if (on.length > 0) parts.push(on.join('+'))
  return '(' + parts.join(' · ') + ')'
}

/**
 * Build the style box, the section-tagged lyric box, and the exclusion list for one engine.
 * `lyricsText` may be empty: the lyric box then holds explicit per-section placeholders.
 */
export function buildPrompts(options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const plan = input.plan !== null && typeof input.plan === 'object' ? input.plan : {}
  const spec = plan.spec !== null && typeof plan.spec === 'object' ? plan.spec : {}
  const sections = Array.isArray(plan.sections) ? plan.sections : []
  const engine = findEngine(input.engine)
  const cues = input.cues === true
  const voice = input.voice !== null && typeof input.voice === 'object' ? input.voice : null
  const persona = input.persona !== null && typeof input.persona === 'object' ? input.persona : null
  const personaLine = persona !== null && typeof persona.promptLine === 'string' ? persona.promptLine.trim() : ''
  const dialect = findDialect(input.dialect !== undefined && input.dialect !== null ? input.dialect : (spec.dialectId || ''))
  const warnings = []

  const all = descriptorsOf(spec, voice, dialect, personaLine)
  const { kept, removed } = dedupe(all)
  const style = assemble(kept, engine.styleMax)
  const conservative = assemble(kept.filter((entry) => entry.priority <= 3).slice(0, 7), engine.styleMax)

  if (engine.styleMax === null) {
    warnings.push({ ruleId: 'prompt/limit-unknown', severity: 'info', message: engine.label + ' 没有公布风格框字符上限；按经验控制在 200 字符内更稳。' })
  }
  if (removed.length > 0) {
    warnings.push({ ruleId: 'prompt/synonyms-collapsed', severity: 'info', message: '合并了 ' + removed.length + ' 个同义/重复描述：' + removed.map((entry) => entry.text + '（' + entry.reason + '）').join('、') + '。同义堆叠会稀释引擎注意力。' })
  }
  if (style.dropped.length > 0) {
    warnings.push({ ruleId: 'prompt/truncated', severity: 'warning', message: '超出字符上限，已按优先级丢弃：' + style.dropped.join('、') + '。' })
  }
  if (style.kept.length > 12) {
    warnings.push({ ruleId: 'prompt/too-many-descriptors', severity: 'info', message: '有效描述 ' + style.kept.length + ' 个偏多；每个词都应该带来新信息，删掉重复语义再试。' })
  }
  if (DANCE_GENRES.has(spec.genreId) && !(Number(spec.bpm) > 0)) {
    warnings.push({ ruleId: 'prompt/no-bpm', severity: 'warning', message: '舞曲/说唱类不写 BPM 很容易跑偏。' })
  }
  const voiceMeasured = voice !== null && voice.profile !== undefined && typeof voice.profile.promptLine === 'string' && clean(voice.profile.promptLine) !== ''
  if (voiceMeasured) {
    warnings.push({ ruleId: 'prompt/voice-measured', severity: 'info', message: '人声描述取自实测声纹（' + clean(voice.profile.promptLine) + '），比曲风预设更贴近参考录音。' })
  }

  const dialectAvoid = dialect === null || dialect === undefined ? [] : (dialect.avoid || [])
  const avoid = Array.from(new Set((spec.avoid || []).map((entry) => clean(entry)).filter(Boolean).concat(dialectAvoid)))
  if (dialect !== null && dialect !== undefined) {
    warnings.push({ ruleId: 'prompt/dialect', severity: 'info', message: '方言「' + dialect.label + '」已注入风格词与排除项（' + dialectAvoid.join('、') + '）；它的音阶是 ' + dialect.scale + '，与大小调混写会互相抵消。' })
  }
  const negativeCap = typeof engine.negatives === 'number' ? engine.negatives : 0
  const negativeItems = avoid.slice(0, Math.max(0, negativeCap))
  if (avoid.length > 0 && negativeCap === 0) {
    warnings.push({ ruleId: 'prompt/negatives-unsupported', severity: 'info', message: engine.label + ' 不支持排除项，' + avoid.length + ' 条排除被忽略。' })
  }
  if (avoid.length > negativeCap && negativeCap > 0) {
    warnings.push({ ruleId: 'prompt/negatives-capped', severity: 'info', message: '排除项最多 ' + negativeCap + ' 条，已保留前 ' + negativeCap + ' 条：' + negativeItems.join(', ') + '。' })
  }

  const parsed = parseLyrics(input.lyricsText || '')
  const byKind = {}
  for (const section of parsed.sections) {
    byKind[section.kind] = byKind[section.kind] || []
    byKind[section.kind].push(section)
  }
  const used = {}
  const lyricLines = []
  const tags = []
  let placeholders = 0
  for (const section of sections) {
    const tag = formatTag(section, engine)
    tags.push(tag)
    lyricLines.push(tag)
    used[section.kind] = (used[section.kind] || 0) + 1
    const source = (byKind[section.kind] || [])[used[section.kind] - 1]
    if (section.instrumental === true) {
      if (cues) lyricLines.push('(instrumental · energy ' + String(section.energy) + ')')
      lyricLines.push('')
      continue
    }
    if (cues) lyricLines.push(cueLine(section))
    if (source !== undefined && source.lines.length > 0) {
      for (const line of source.lines) lyricLines.push(line.text)
    } else {
      placeholders += 1
      lyricLines.push('(write ' + String(Math.max(1, section.lines)) + ' lines · ' + section.syllableTarget[0] + '-' + section.syllableTarget[1] + ' syllables)')
    }
    lyricLines.push('')
  }
  const lyricsText = lyricLines.join('\n').replace(/\n{3,}/g, '\n\n').trim()

  if (placeholders > 0) {
    warnings.push({ ruleId: 'prompt/lyrics-placeholder', severity: 'warning', message: '有 ' + placeholders + ' 个演唱段落还没有歌词，歌词框里是占位行；先写词再做歌词体检。' })
  }
  if (spec.rap === true && engine.dialect === 'suno') {
    warnings.push({ ruleId: 'prompt/rap-voice', severity: 'info', message: '说唱段落建议单独用 [Rap Verse] 标签，让引擎切换到说唱发声。' })
  }
  if (sections.length > 0 && sections.every((section) => section.instrumental === true)) {
    warnings.push({ ruleId: 'prompt/instrumental', severity: 'info', message: '该结构没有演唱段落：歌词框只用段落标签，并在风格里写 instrumental。' })
  }
  if (engine.lyricsMax === null) {
    warnings.push({ ruleId: 'prompt/lyrics-limit-unknown', severity: 'info', message: engine.label + ' 没有公布歌词框上限。' })
  } else if (lyricsText.length > engine.lyricsMax) {
    warnings.push({ ruleId: 'prompt/lyrics-over-limit', severity: 'block', message: '歌词框 ' + lyricsText.length + ' 字符，超过 ' + engine.label + ' 的 ' + engine.lyricsMax + ' 上限。' })
  }
  if (engine.barTags !== true && cues) {
    warnings.push({ ruleId: 'prompt/bar-tags-unsupported', severity: 'info', message: engine.label + ' 不支持小节数标签，段落标签里不带小节数。' })
  }

  return {
    ok: true,
    engine: {
      id: engine.id, label: engine.label, vendor: engine.vendor, kind: engine.kind,
      styleMax: engine.styleMax, lyricsMax: engine.lyricsMax, maxDurationSec: engine.maxDurationSec,
      barTags: engine.barTags, negatives: engine.negatives, stems: engine.stems,
      limitsSource: engine.limitsSource, licensing: engine.licensing, dialect: engine.dialect,
    },
    title: clean(spec.title),
    style: {
      text: style.text,
      used: style.used,
      limit: engine.styleMax,
      remaining: typeof engine.styleMax === 'number' ? engine.styleMax - style.used : null,
      descriptors: style.kept.map((entry) => ({ text: entry.text, group: entry.group })),
      dropped: style.dropped,
      removed,
    },
    styleConservative: { text: conservative.text, used: conservative.used },
    lyrics: {
      text: lyricsText,
      used: lyricsText.length,
      limit: engine.lyricsMax,
      remaining: typeof engine.lyricsMax === 'number' ? engine.lyricsMax - lyricsText.length : null,
      tags,
      filled: placeholders === 0,
      placeholders,
    },
    negative: { text: negativeItems.map((entry) => 'no ' + entry).join(', '), items: negativeItems },
    voiceMeasured,
    warnings,
    cues,
  }
}

export function renderPromptMarkdown(prompts) {
  const lines = []
  lines.push('# ' + (prompts.title || 'Untitled') + ' · ' + prompts.engine.label)
  lines.push('')
  lines.push('## Style')
  lines.push('```text')
  lines.push(prompts.style.text)
  lines.push('```')
  lines.push('')
  lines.push('- 字符 ' + prompts.style.used + (prompts.style.limit === null ? '（该引擎未公布上限）' : ' / ' + prompts.style.limit))
  if (prompts.negative.text !== '') {
    lines.push('- 排除项：`' + prompts.negative.text + '`')
  }
  lines.push('')
  lines.push('## Lyrics')
  lines.push('```text')
  lines.push(prompts.lyrics.text)
  lines.push('```')
  lines.push('')
  lines.push('- 字符 ' + prompts.lyrics.used + (prompts.lyrics.limit === null ? '（该引擎未公布上限）' : ' / ' + prompts.lyrics.limit))
  if (prompts.warnings.length > 0) {
    lines.push('')
    lines.push('## 校验')
    for (const entry of prompts.warnings) lines.push('- `' + entry.ruleId + '` [' + entry.severity + '] ' + entry.message)
  }
  return lines.join('\n')
}
