// Cantonese (粤语) support: nine tones, Jyutping parsing, rhyme families, and the tone→melody
// constraint that decides whether a lyric line is singable. 粤语不能"倒字"——旋律方向和字调相反时，
// 听众会听成另一个字，所以这一层是硬规则，不是风格建议。

export const TONES = {
  1: { name: '阴平', contour: 'level', value: '55', checked: false, note: '高平' },
  2: { name: '阴上', contour: 'rising', value: '35', checked: false, note: '高升' },
  3: { name: '阴去', contour: 'level', value: '33', checked: false, note: '中平' },
  4: { name: '阳平', contour: 'falling', value: '21', checked: false, note: '低降' },
  5: { name: '阳上', contour: 'rising', value: '13', checked: false, note: '低升' },
  6: { name: '阳去', contour: 'level', value: '22', checked: false, note: '低平' },
  7: { name: '阴入', contour: 'short', value: '5', checked: true, note: '短促，调高同阴平' },
  8: { name: '中入', contour: 'short', value: '3', checked: true, note: '短促，调高同阴去' },
  9: { name: '阳入', contour: 'short', value: '2', checked: true, note: '短促，调高同阳去' },
}

const INITIALS = ['gw', 'kw', 'ng', 'gw', 'kw', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'z', 'c', 's', 'j', 'w', 'ng', '']
const CHECKED_CODAS = ['p', 't', 'k']

/** Standard Jyutping finals, longest first so parsing is unambiguous. */
const FINALS = [
  'aang', 'aap', 'aat', 'aak', 'aai', 'aau', 'aam', 'aan', 'aang',
  'oeng', 'oet', 'oek', 'oeng', 'ung', 'ung', 'uk', 'ui', 'un',
  'eoi', 'eon', 'eot', 'eng', 'ek', 'ei',
  'aai', 'aam', 'aan', 'aap', 'aat', 'aak', 'aa',
  'ai', 'au', 'am', 'an', 'ang', 'ap', 'at', 'ak',
  'iu', 'im', 'in', 'ing', 'ip', 'it', 'ik',
  'oi', 'ou', 'on', 'ong', 'ot', 'ok',
  'yu', 'yun', 'yut',
  'oe', 'oeng', 'oet', 'oek',
  'e', 'i', 'o', 'u', 'm', 'ng',
].sort((left, right) => right.length - left.length)

/** Strip a trailing tone digit (1–9). */
function splitTone(text) {
  const match = /^([a-zü]+)([1-9])$/i.exec(text)
  if (match === null) return { body: text, tone: null }
  return { body: match[1].toLowerCase(), tone: Number(match[2]) }
}

/** Parse one Jyutping syllable: sam1 → {initial:'s', final:'am', tone:1, checked:false}. */
export function parseJyutping(syllable) {
  const raw = String(syllable || '').trim().toLowerCase()
  if (raw === '') return { ok: false, error: '空音节' }
  const { body, tone } = splitTone(raw)
  if (tone === null) return { ok: false, error: '缺少声调数字：' + raw }
  let initial = ''
  for (const candidate of INITIALS) {
    if (candidate !== '' && body.startsWith(candidate)) { initial = candidate; break }
  }
  const rest = body.slice(initial.length)
  const final = FINALS.find((entry) => entry === rest) || FINALS.find((entry) => rest.startsWith(entry) && entry.length >= 1) || rest
  const checked = CHECKED_CODAS.some((coda) => final.endsWith(coda))
  // Checked syllables are written with tone 1/3/6 in Jyutping but behave as 7/8/9.
  const effectiveTone = checked && (tone === 1 || tone === 3 || tone === 6)
    ? (tone === 1 ? 7 : tone === 3 ? 8 : 9)
    : tone
  const toneInfo = TONES[effectiveTone]
  if (toneInfo === undefined) return { ok: false, error: '未知调号：' + raw }
  return {
    ok: true,
    raw,
    initial,
    final: rest === '' ? '' : final,
    body,
    tone: effectiveTone,
    writtenTone: tone,
    checked,
    contour: toneInfo.contour,
    toneName: toneInfo.name,
    toneValue: toneInfo.value,
  }
}

/** Nucleus of a final (strip the coda), used to decide near rhymes. */
export function nucleusOf(final) {
  return String(final || '').replace(/(ng|[ptkmn])$/, '')
}

/**
 * Compare two finals.
 * @returns {'perfect'|'near'|'none'} perfect = same final, near = same nucleus, different coda
 */
export function rhymeCompare(finalA, finalB) {
  const a = String(finalA || '')
  const b = String(finalB || '')
  if (a === '' || b === '') return 'none'
  if (a === b) return 'perfect'
  if (nucleusOf(a) === nucleusOf(b) && nucleusOf(a) !== '') return 'near'
  return 'none'
}

/**
 * Check a lyric line (with Jyutping) against a melody.
 * @param {{syllables:Array<{text:string, jyutping:string}>, melody:Array<{tick:number,midi:number,dur:number}>, ppq?:number}} options
 */
export function checkCantonese(options) {
  const input = options || {}
  const syllables = Array.isArray(input.syllables) ? input.syllables : []
  const melody = Array.isArray(input.melody) ? input.melody.slice().sort((left, right) => left.tick - right.tick) : []
  if (syllables.length === 0 || melody.length === 0) return { ok: false, error: '需要粤语歌词（带 Jyutping）与旋律。' }
  const ppq = Number(input.ppq) || 480
  const parsed = syllables.map((entry) => {
    const info = parseJyutping(entry.jyutping)
    return { text: String(entry.text || ''), jyutping: String(entry.jyutping || ''), info }
  })
  const violations = []
  const total = Math.min(parsed.length, melody.length)
  for (let index = 0; index < total; index += 1) {
    const entry = parsed[index]
    if (entry.info.ok !== true) continue
    const note = melody[index]
    const previous = index === 0 ? null : melody[index - 1]
    const next = index + 1 < melody.length ? melody[index + 1] : null
    const motion = previous === null ? 0 : note.midi - previous.midi
    const contour = entry.info.contour
    if (contour === 'level' && previous !== null && Math.abs(motion) > 2) {
      violations.push({ index, word: entry.text, jyutping: entry.jyutping, ruleId: 'yue/tone-level', tone: entry.info.tone, expected: '平调：旋律移动 ≤ 2 半音', actual: (motion > 0 ? '+' : '') + String(motion) + ' 半音', fix: '把这个音拉回前一个音附近，或换一个平调的候选词。' })
    }
    if (contour === 'rising' && previous !== null && motion < -1) {
      violations.push({ index, word: entry.text, jyutping: entry.jyutping, ruleId: 'yue/tone-rising', tone: entry.info.tone, expected: '升调：旋律不应下行', actual: String(motion) + ' 半音', fix: '把旋律改成上行或保持，或把该字换成低降调的字。' })
    }
    if (contour === 'falling' && previous !== null && motion > 1) {
      violations.push({ index, word: entry.text, jyutping: entry.jyutping, ruleId: 'yue/tone-falling', tone: entry.info.tone, expected: '降调：旋律不应上行', actual: '+' + String(motion) + ' 半音', fix: '把旋律改成下行或保持，或把该字换成升调的字。' })
    }
    if (entry.info.checked === true && note.dur > ppq / 2 + 1) {
      violations.push({ index, word: entry.text, jyutping: entry.jyutping, ruleId: 'yue/checked-duration', tone: entry.info.tone, expected: '入声：时值 ≤ 八分音符', actual: String(Math.round(note.dur)) + ' ticks', fix: '把入声字改成八分或更短，长音留给非入声。' })
    }
    void next
  }
  const score = total === 0 ? 0 : Math.max(0, Math.round(100 - (violations.length / total) * 100))
  return {
    ok: true,
    score,
    syllables: total,
    violations,
    byRule: violations.reduce((accumulator, entry) => { accumulator[entry.ruleId] = (accumulator[entry.ruleId] || 0) + 1; return accumulator }, {}),
    note: '粤语倒字是硬错误，不是风格问题：旋律方向与字调相反时，听众会听成另一个字。',
  }
}

/**
 * Minimally adjust a melody so it stops contradicting the tones.
 * Only offending notes move, and only to a tone that satisfies the contour and is a scale tone.
 */
export function fitMelodyToTones(options) {
  const input = options || {}
  const melody = (Array.isArray(input.melody) ? input.melody : []).map((note) => Object.assign({}, note)).sort((left, right) => left.tick - right.tick)
  const syllables = Array.isArray(input.syllables) ? input.syllables : []
  const pool = Array.isArray(input.pool) && input.pool.length > 0 ? input.pool.slice().sort((left, right) => left - right) : null
  const ppq = Number(input.ppq) || 480
  const changes = []
  let previousMidi = null
  for (let index = 0; index < Math.min(melody.length, syllables.length); index += 1) {
    const note = melody[index]
    const info = parseJyutping(syllables[index] && syllables[index].jyutping)
    if (info.ok !== true) { previousMidi = note.midi; continue }
    const motion = previousMidi === null ? 0 : note.midi - previousMidi
    // Which options keep this word singable?
    const allowed = (value) => {
      if (previousMidi === null) return true
      const delta = value - previousMidi
      if (info.contour === 'level') return Math.abs(delta) <= 2
      if (info.contour === 'rising') return delta >= -1
      if (info.contour === 'falling') return delta <= 1
      return true
    }
    const violated = !allowed(note.midi)
    if (violated) {
      const candidates = (pool === null ? [note.midi] : pool).filter(allowed)
      if (candidates.length > 0) {
        // Move as little as possible from the written note.
        let next = candidates[0]
        for (const value of candidates) if (Math.abs(value - note.midi) < Math.abs(next - note.midi)) next = value
        if (next !== note.midi) {
          changes.push({ index, kind: 'pitch', from: note.midi, to: next, tone: info.tone, contour: info.contour })
          note.midi = next
        }
      }
    }
    if (info.checked === true && note.dur > ppq / 2) {
      changes.push({ index, kind: 'duration', from: Math.round(note.dur), to: Math.round(ppq / 2) })
      note.dur = Math.round(ppq / 2)
    }
    void motion
    previousMidi = note.midi
  }
  return { ok: true, melody, changes, changed: changes.length }
}

/** Report helper: parse a Jyutping line and group the rhyme. */
export function rhymeReport(jyutpingList) {
  const list = Array.isArray(jyutpingList) ? jyutpingList : String(jyutpingList || '').split(/[\s,]+/).filter(Boolean)
  const parsed = list.map((entry) => ({ raw: entry, info: parseJyutping(entry) }))
  const good = parsed.filter((entry) => entry.info.ok === true)
  const last = good.length > 0 ? good[good.length - 1].info.final : ''
  return {
    ok: true,
    syllables: parsed.map((entry) => (entry.info.ok === true
      ? { jyutping: entry.raw, initial: entry.info.initial, final: entry.info.final, tone: entry.info.tone, name: entry.info.toneName, contour: entry.info.contour, checked: entry.info.checked }
      : { jyutping: entry.raw, error: entry.info.error || '解析失败' })),
    lastFinal: last,
    rhymed: good.map((entry) => ({ jyutping: entry.raw, final: entry.info.final, vs: last, kind: rhymeCompare(entry.info.final, last) })),
  }
}

export function renderCantonese(report) {
  if (report === null || report === undefined) return '# 粤语\n\n没有结果。'
  if (report.ok !== true) return '# 粤语\n\n❌ ' + String(report.error || '失败')
  if (Array.isArray(report.syllables) && report.violations === undefined) {
    const lines = ['# 粤语解析', '']
    for (const entry of report.syllables) {
      lines.push(entry.error !== undefined
        ? '- `' + entry.jyutping + '` ❌ ' + entry.error
        : '- `' + entry.jyutping + '` → ' + entry.initial + ' + ' + entry.final + ' · 第 ' + String(entry.tone) + ' 声（' + entry.name + '，' + entry.contour + (entry.checked ? '，入声' : '') + '）')
    }
    return lines.join('\n')
  }
  const lines = ['# 粤语倒字检查 · **' + String(report.score) + ' / 100**', '',
    '- 音节 ' + String(report.syllables) + ' · 违规 ' + String(report.violations.length) + (report.changed !== undefined ? ' · 已修 ' + String(report.changed) + ' 处' : '')]
  for (const entry of report.violations) {
    lines.push('- `' + entry.ruleId + '` ' + String(entry.index + 1) + '. ' + entry.word + '（' + entry.jyutping + '）' + entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix)
  }
  for (const change of report.changes || []) {
    lines.push('- 修正 #' + String(change.index + 1) + ' ' + change.kind + '：' + String(change.from) + ' → ' + String(change.to))
  }
  lines.push('')
  lines.push('> ' + String(report.note || '粤语倒字是硬错误：旋律方向与字调相反时，听众会听成另一个字。'))
  return lines.join('\n')
}

export function renderRhyme(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 粤语押韵\n\n没有结果。'
  const lines = ['# 粤语押韵 · 尾韵「' + String(report.lastFinal) + '」', '']
  for (const entry of report.rhymed || []) {
    const label = entry.kind === 'perfect' ? '完美韵' : entry.kind === 'near' ? '近韵（同韵腹不同韵尾）' : '不押'
    lines.push('- `' + entry.jyutping + '` 韵母 ' + entry.final + ' → ' + label)
  }
  lines.push('')
  lines.push('> 粤语韵按韵母严格分组；-n / -ng、入声与非入声只算近韵，不算同韵。')
  return lines.join('\n')
}
