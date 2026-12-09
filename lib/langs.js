// Multi-language lyric counting: Japanese mora, Spanish syllables + stress position,
// Korean syllable blocks. These are counting rules, not full phonology.

const JP_SMALL = new Set(['ゃ', 'ゅ', 'ょ', 'ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ゎ'])
const JP_VOWELS = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゃゅょぁぃぅぇぉゎ'
const JP_KATA_START = 0x30a0
const JP_KATA_END = 0x30ff
const JP_HIRA_START = 0x3040
const JP_HIRA_END = 0x309f

/** Japanese mora: each kana is one mora, small kana merge into the previous, っ and ー count as one. */
export function countMora(text) {
  const source = String(text || '').replace(/[\s、。,.!?！？「」『』（）()]/g, '')
  let mora = 0
  for (const char of source) {
    const code = char.codePointAt(0)
    const isKana = (code >= JP_HIRA_START && code <= JP_HIRA_END) || (code >= JP_KATA_START && code <= JP_KATA_END)
    if (!isKana) continue
    if (JP_SMALL.has(char)) continue           // きゃ = 1 mora（小写的合并到前一个）
    if (char === 'っ' || char === 'ッ') { mora += 1; continue }
    if (char === 'ー') { mora += 1; continue }
    if (char === 'ん' || char === 'ン') { mora += 1; continue }
    mora += 1
  }
  return mora
}

const ES_VOWELS = 'aeiouáéíóúü'
const ES_STRONG = 'aeoáéó'
const ES_WEAK = 'iuüíú'

/** Spanish syllables: vowel groups, splitting strong+weak pairs into separate syllables. */
export function countSpanishSyllables(word) {
  const text = String(word || '').toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  if (text === '') return 0
  const groups = []
  let current = ''
  for (const char of text) {
    if (ES_VOWELS.includes(char)) {
      current += char
    } else if (current !== '') {
      groups.push(current)
      current = ''
    }
  }
  if (current !== '') groups.push(current)
  let syllables = 0
  for (const group of groups) {
    if (group.length === 1) { syllables += 1; continue }
    const strongCount = Array.from(group).filter((char) => ES_STRONG.includes(char)).length
    if (strongCount >= 2) syllables += strongCount
    else syllables += 1
  }
  return syllables
}

/** Stress position: aguda (last), llana/grave (penultimate), esdrújula (antepenultimate). */
export function spanishStress(word) {
  const text = String(word || '').toLowerCase().replace(/[^a-záéíóúüñ]/g, '')
  const syllables = countSpanishSyllables(text)
  if (syllables === 0) return { syllables: 0, stress: null, position: 0 }
  const hasAccent = /[áéíóú]/.test(text)
  const endsInVowelOrNS = /[aeiouáéíóú]$|[ns]$/.test(text)
  let position
  if (hasAccent) {
    // Count vowels before the accented one to place the stress.
    const index = text.search(/[áéíóú]/)
    let before = 0
    let seen = ''
    for (const char of text.slice(0, index)) {
      if (ES_VOWELS.includes(char)) { before += 1; seen += char } else if (before > 0 && !ES_VOWELS.includes(char)) { /* consonant */ }
    }
    position = Math.max(1, before % syllables || syllables)
  } else if (endsInVowelOrNS) {
    position = syllables          // llana
  } else {
    position = syllables          // aguda 落在最后一个
  }
  const label = hasAccent ? 'acentuada' : endsInVowelOrNS ? 'llana' : 'aguda'
  return { syllables, stress: hasAccent ? 'stressed-marked' : label, position }
}

const KO_START = 0xac00
const KO_END = 0xd7a3

/** Korean: each Hangul syllable block is one syllable; punctuation and spaces do not count. */
export function countKoreanSyllables(text) {
  let count = 0
  for (const char of String(text || '')) {
    const code = char.codePointAt(0)
    if (code >= KO_START && code <= KO_END) count += 1
  }
  return count
}

/**
 * Count a lyric line in the requested language.
 * @param {string} text
 * @param {'ja'|'es'|'ko'|'en'|'zh'} language
 */
export function countLine(text, language) {
  const lang = String(language || 'en').toLowerCase()
  if (lang === 'ja') {
    const mora = countMora(text)
    return { language: 'ja', unit: 'mora', syllables: mora, mora, note: '日语按 mora：拗音合并、促音与长音各算一个。' }
  }
  if (lang === 'es') {
    const words = String(text || '').split(/\s+/).filter(Boolean)
    const syllables = words.reduce((sum, word) => sum + countSpanishSyllables(word), 0)
    const stressed = words.map((word) => Object.assign({ word }, spanishStress(word)))
    return { language: 'es', unit: 'syllable', syllables, words: stressed, note: '西语按元音组切分，重音位置给出 aguda/llana 判断（未做 sinalefa 连读）。' }
  }
  if (lang === 'ko') {
    const syllables = countKoreanSyllables(text)
    return { language: 'ko', unit: 'syllable', syllables, note: '韩语按谚文音节块计数，未做连音化。' }
  }
  const syllables = String(text || '').split(/\s+/).filter(Boolean).reduce((sum, word) => sum + Math.max(1, (word.match(/[aeiouy]+/g) || []).length), 0)
  return { language: lang === 'zh' ? 'zh' : 'en', unit: 'syllable', syllables, note: '按元音组估算；中文请用拼音韵母（见 prosody）。' }
}

export function renderLangs(report) {
  if (report === null || report === undefined) return '—'
  const lines = ['# 多语言计数 · ' + String(report.language), '', '- 音节 ' + String(report.syllables) + '（' + String(report.unit) + '）']
  for (const entry of report.words || []) {
    lines.push('- ' + entry.word + '：' + String(entry.syllables) + ' 音节 · ' + String(entry.stress || '—'))
  }
  if (report.note) lines.push('', '> ' + report.note)
  return lines.join('\n')
}
