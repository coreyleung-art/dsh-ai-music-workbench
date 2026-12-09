// Prosody: does the stressed syllable land on the long/high/strong note?
// Also Mandarin finals, because 押韵 in Chinese is 韵母 — characters alone are not a rhyme key.
import { countSyllables } from './lyrics.js'

const FUNCTION_WORDS = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'and', 'or', 'but', 'for', 'with', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'it', 'its', 'this', 'that', 'these', 'those', 'i', 'you', 'we', 'they', 'he', 'she', 'my', 'your', 'our', 'their', 'from', 'by', 'so', 'if', 'then', 'than', 'not', 'no', 'do', 'does', 'did', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'may', 'might', 'must', 'shall', 'should'])

const STRESS_SHIFT_SUFFIX = ['tion', 'sion', 'ic', 'ical', 'ity', 'ify', 'graphy', 'logy', 'metry', 'nomy']

export function isFunctionWord(word) {
  return FUNCTION_WORDS.has(String(word || '').toLowerCase().replace(/[^a-z']/g, ''))
}

/** Which syllable of a word carries the primary stress (0-based). Heuristic, not a dictionary. */
export function stressIndexOf(word) {
  const clean = String(word || '').toLowerCase().replace(/[^a-z']/g, '')
  if (clean === '') return 0
  if (FUNCTION_WORDS.has(clean)) return 0
  const syllables = splitSyllables(clean)
  if (syllables.length <= 1) return 0
  // Verb-like prefixes (be-gin, de-liver, re-peat) stress the second syllable.
  if (/^(be|de|re|pre|dis|en|em|for|per|con|com)/.test(clean) && syllables.length >= 2) return 1
  // Suffixes that pull stress to the syllable before them.
  for (const suffix of STRESS_SHIFT_SUFFIX) {
    if (clean.endsWith(suffix) && syllables.length >= 2) return syllables.length - 2
  }
  if (syllables.length === 2) return clean.endsWith('ate') || clean.endsWith('ize') || clean.endsWith('ise') || clean.endsWith('ect') ? 1 : 0
  return 0
}

export function splitSyllables(word) {
  const clean = String(word || '').toLowerCase()
  const parts = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]*$|[^aeiouy](?=[^aeiouy]))?/g)
  return parts === null ? [clean] : parts
}

/** Expanded syllable → does this syllable carry the stress? Function words carry none. */
export function syllableStress(words) {
  const out = []
  for (const word of words) {
    const syllables = splitSyllables(word)
    const weak = isFunctionWord(word)
    const stress = stressIndexOf(word)
    for (let index = 0; index < Math.max(1, syllables.length); index += 1) {
      out.push({ word, syllable: syllables[index] || word, stressed: weak !== true && index === stress })
    }
  }
  return out
}

const VOWELS = { a: 1, e: 1, i: 1, o: 1, u: 1 }

/** Vowel openness 0..1 used to check "high note needs an open vowel". */
export function vowelOpenness(syllable) {
  const text = String(syllable || '').toLowerCase()
  let best = 0
  for (const character of text) {
    const open = { a: 1, o: 0.9, e: 0.7, u: 0.4, i: 0.25, y: 0.3 }[character]
    if (open !== undefined && open > best) best = open
  }
  void VOWELS
  return best
}

const PINYIN_FINALS = ['iang', 'iong', 'uang', 'ueng', 'ian', 'iao', 'uai', 'uan', 'ang', 'eng', 'ing', 'ong', 'ian', 'in', 'un', 'ün', 'ia', 'ie', 'iu', 'ai', 'ei', 'ao', 'ou', 'ua', 'uo', 'ui', 'üe', 'an', 'en', 'er', 'a', 'o', 'e', 'i', 'u', 'ü']

/** Split a pinyin syllable into initial + final (no tone needed). */
export function parsePinyin(syllable) {
  const text = String(syllable || '').toLowerCase().replace(/[1-5]/g, '').replace(/[^a-zü]/g, '')
  if (text === '') return null
  const initialMatch = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(text)
  const initial = initialMatch === null ? '' : initialMatch[1]
  let final = text.slice(initial.length)
  // y/w spellings: yu→ü, yi→i, wu→u, ya→ia, wa→ua…
  if (initial === 'y') final = final === 'u' ? 'ü' : (final === '' ? 'i' : 'i' + final)
  if (initial === 'w') final = final === '' ? 'u' : 'u' + final
  const known = PINYIN_FINALS.find((entry) => final === entry) || PINYIN_FINALS.find((entry) => final.endsWith(entry)) || final
  return { initial, final: known, raw: text }
}

/** The thirteen Mandarin rhyme categories (十三辙). */
export const RHYME_CATEGORIES = {
  发花: ['a', 'ia', 'ua'],
  梭波: ['o', 'e', 'uo'],
  乜斜: ['ie', 'üe'],
  一七: ['i', 'ü', 'er', 'in', 'ing'],
  姑苏: ['u'],
  怀来: ['ai', 'uai'],
  灰堆: ['ei', 'ui'],
  遥条: ['ao', 'iao'],
  油求: ['ou', 'iu'],
  言前: ['an', 'ian', 'uan', 'üan'],
  人辰: ['en', 'in', 'un', 'ün'],
  江阳: ['ang', 'iang', 'uang'],
  中东: ['eng', 'ing', 'ong', 'iong', 'ueng'],
}

export function rhymeCategoryOf(final) {
  const value = String(final || '')
  for (const [category, finals] of Object.entries(RHYME_CATEGORIES)) {
    if (finals.includes(value)) return category
  }
  return null
}

/** Rhyme key for a Chinese word written in pinyin; null when the input is not pinyin. */
export function chineseRhymeKey(word) {
  const parsed = parsePinyin(word)
  if (parsed === null) return null
  const category = rhymeCategoryOf(parsed.final)
  return category === null ? null : { final: parsed.final, category }
}

/**
 * Score how well the lyric fits the melody.
 * @param {{lyrics:string, melody:Array<{tick:number,midi:number,dur:number}>, meter:object}} options
 */
export function analyzeProsody(options) {
  const input = options || {}
  const melody = Array.isArray(input.melody) ? input.melody.slice().sort((left, right) => left.tick - right.tick) : []
  const words = Array.isArray(input.words) && input.words.length > 0
    ? input.words
    : String(input.lyrics || '').split(/[^A-Za-z\u00c0-\u024f']+/).filter((word) => word !== '')
  if (melody.length === 0 || words.length === 0) {
    return { ok: false, error: '需要歌词与旋律。' }
  }
  const meter = input.meter || { barTicks: 1920, accents: [0, 2] }
  const barTicks = Number(meter.barTicks) || 1920
  const accents = new Set((meter.accents || [0, 2]).map((value) => Math.round(value * 4)))
  const syllables = syllableStress(words)
  const findings = []
  let aligned = 0
  let stressedOnStrong = 0
  let stressedLonger = 0
  let stressedHigher = 0
  let weakAccented = 0
  const pitchHigh = melody.reduce((max, note) => Math.max(max, note.midi), 0)
  const pitchLow = melody.reduce((min, note) => Math.min(min, note.midi), 127)
  const span = Math.max(1, pitchHigh - pitchLow)
  let closedVowelHigh = 0

  for (let index = 0; index < Math.min(syllables.length, melody.length); index += 1) {
    const syllable = syllables[index]
    const note = melody[index]
    const previous = melody[index - 1]
    aligned += 1
    const within = note.tick % barTicks
    const slot = Math.round((within / 480) * 4)
    const onAccent = accents.has(slot)
    const next = melody[index + 1]
    const lengthHere = Number(note.dur) || 240
    const lengthNext = next === undefined ? lengthHere : Number(next.dur) || 240
    if (syllable.stressed) {
      if (onAccent) stressedOnStrong += 1
      if (lengthHere > lengthNext) stressedLonger += 1
      if (previous !== undefined && note.midi > previous.midi) stressedHigher += 1
      const height = (note.midi - pitchLow) / span
      if (height > 0.75 && vowelOpenness(syllable.syllable) < 0.5) closedVowelHigh += 1
    } else if (onAccent) {
      weakAccented += 1
    }
  }

  const stressedTotal = syllables.slice(0, aligned).filter((entry) => entry.stressed).length || 1
  const coverage = aligned / Math.max(1, syllables.length)
  const strongRatio = stressedOnStrong / stressedTotal
  const lengthRatio = stressedLonger / stressedTotal
  const pitchRatio = stressedHigher / stressedTotal
  const score = Math.round(Math.max(0, Math.min(100,
    40 + strongRatio * 25 + lengthRatio * 20 + pitchRatio * 15 - (weakAccented / Math.max(1, aligned)) * 20 - (closedVowelHigh / Math.max(1, aligned)) * 25
  )))
  if (strongRatio < 0.4) {
    findings.push({
      ruleId: 'prosody/stress-weak-beat', severity: 'warning', where: '歌词 · 旋律',
      expected: '重读音节落在强拍', actual: String(stressedOnStrong) + '/' + String(stressedTotal),
      fix: '把重音词的音节挪到强拍，或把该音改成更长的时值。',
    })
  }
  if (lengthRatio < 0.35 && pitchRatio < 0.35) {
    findings.push({
      ruleId: 'prosody/no-accentuation', severity: 'info', where: '歌词 · 旋律',
      expected: '重音音节更长或更高', actual: '更长 ' + String(stressedLonger) + ' · 更高 ' + String(stressedHigher),
      fix: '给重音音节更长的时值（最直接），或让旋律在重音处上行。',
    })
  }
  if (weakAccented > 0) {
    findings.push({
      ruleId: 'prosody/weak-on-strong', severity: 'info', where: '歌词 · 旋律',
      expected: '虚词落在弱拍', actual: String(weakAccented) + ' 个功能词落在强拍',
      fix: '虚词（the/of/to）压在强拍上会有「砸字」感，往前挪一个八分。',
    })
  }
  if (closedVowelHigh > 0) {
    findings.push({
      ruleId: 'prosody/closed-vowel-high', severity: 'info', where: '歌词 · 旋律',
      expected: '高音配开口元音', actual: String(closedVowelHigh) + ' 处高音落在闭元音上',
      fix: '高音处换成 a/o 之类的开口元音，/i/ /u/ 唱上去会挤。',
    })
  }
  if (coverage < 0.9) {
    findings.push({ ruleId: 'prosody/coverage', severity: 'info', where: '歌词 · 旋律', expected: '每个音节都有音', actual: '覆盖 ' + Math.round(coverage * 100) + '%', fix: '音节比音符多：删词或让旋律多一个音。' })
  }
  return {
    ok: true,
    score,
    aligned,
    syllables: syllables.length,
    coverage: Math.round(coverage * 100) / 100,
    stats: { stressedTotal, stressedOnStrong, stressedLonger, stressedHigher, weakAccented, closedVowelHigh },
    findings,
    note: '重音判断是启发式的（功能词弱读 + 后缀规则），不是词典；结果是取舍建议，不是规则。',
  }
}

/**
 * Mandarin rhyme check. Accepts pinyin words; character-only input is reported as unsupported
 * instead of pretending characters are a rhyme key.
 */
export function chineseRhymeReport(pinyinWords) {
  const list = Array.isArray(pinyinWords) ? pinyinWords : String(pinyinWords || '').split(/\s+/).filter(Boolean)
  const groups = new Map()
  const unknown = []
  for (const word of list) {
    const key = chineseRhymeKey(word)
    if (key === null) { unknown.push(word); continue }
    if (!groups.has(key.category)) groups.set(key.category, [])
    groups.get(key.category).push({ word, final: key.final })
  }
  return {
    ok: true,
    groups: Array.from(groups.entries()).map(([category, words]) => ({ category, words })),
    unknown,
    note: unknown.length > 0
      ? '有 ' + String(unknown.length) + ' 个词不是拼音：中文押韵需要拼音（韵母）才能判断，汉字本身不构成韵脚。'
      : '按十三辙归并：同辙即近韵（an/ian/uan 同属言前）。',
  }
}
