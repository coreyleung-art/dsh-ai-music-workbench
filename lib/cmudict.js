// CMU Pronouncing Dictionary 0.7b — phoneme-level English rhyme.
// 39 ARPAbet phonemes with stress digits 0/1/2 on vowels. Parsed lazily from
// data/cmudict-0.7b.txt (BSD-style CMU license, see docs/INTEGRATIONS.md).
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const DICT_PATH = join(HERE, '..', 'data', 'cmudict-0.7b.txt')

export const CMUDICT_SOURCE = {
  name: 'CMU Pronouncing Dictionary 0.7b',
  license: 'CMUdict (BSD-style, free for any purpose)',
  phonemes: 39,
}

const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW'])
const STRESSED_VOWEL = /^[A-Z]{2}[12]$/

let dict = null

function normalizeWord(word) {
  return String(word || '').toLowerCase().replace(/[^a-z']/g, '')
}

/** Strip CMUdict's alternate-pronunciation markers: WORD(2) → word. */
function loadDict() {
  if (dict !== null) return dict
  const map = new Map()
  if (existsSync(DICT_PATH) === false) { dict = map; return map }
  const text = readFileSync(DICT_PATH, 'utf8')
  for (const line of text.split('\n')) {
    if (line === '' || line.startsWith(';;;')) continue
    // "word PH1 PH2 ..." or "word(2) PH1 ..."
    const parts = line.trim().split(/\s+/)
    if (parts.length < 2) continue
    const head = parts[0]
    const variant = /\((\d+)\)$/.exec(head)
    if (variant !== null) continue                     // keep only the primary pronunciation
    const word = normalizeWord(head)
    if (word === '') continue
    if (map.has(word)) continue
    map.set(word, parts.slice(1))
  }
  dict = map
  return map
}

/** Phoneme array for a word, or null. */
export function phonemesOf(word) {
  return loadDict().get(normalizeWord(word)) || null
}

/** Syllable count = number of vowels carrying a stress digit. */
export function syllablesOf(word) {
  const phonemes = phonemesOf(word)
  if (phonemes === null) return null
  return phonemes.filter((phone) => VOWELS.has(phone.replace(/[012]$/, ''))).length
}

/** Stress pattern, e.g. "10" (trochee) or "01" (iamb). */
export function stressPatternOf(word) {
  const phonemes = phonemesOf(word)
  if (phonemes === null) return null
  return phonemes
    .filter((phone) => VOWELS.has(phone.replace(/[012]$/, '')))
    .map((phone) => (/^[A-Z]{2}1$/.test(phone) ? '1' : '0'))
    .join('')
}

/**
 * Rhyme key: from the last stressed vowel to the end.
 * "night" → AY1 T, "light" → AY1 T (perfect rhyme); "heart" → AA1 R T (not a rhyme).
 */
export function rhymeKeyOf(word) {
  const phonemes = phonemesOf(word)
  if (phonemes === null) return null
  let lastStressed = -1
  for (let index = phonemes.length - 1; index >= 0; index -= 1) {
    if (STRESSED_VOWEL.test(phonemes[index])) { lastStressed = index; break }
  }
  if (lastStressed < 0) {
    // No primary/secondary stress: fall back to the last vowel.
    for (let index = phonemes.length - 1; index >= 0; index -= 1) {
      if (VOWELS.has(phonemes[index].replace(/[012]$/, ''))) { lastStressed = index; break }
    }
  }
  if (lastStressed < 0) return null
  return phonemes.slice(lastStressed).join(' ')
}

/**
 * Classify a rhyme pair.
 * @returns {{kind:'perfect'|'near'|'none'|'identical', keyA:string, keyB:string, reason:string}}
 */
export function rhymeKind(a, b) {
  const keyA = rhymeKeyOf(a)
  const keyB = rhymeKeyOf(b)
  if (keyA === null || keyB === null) return { kind: 'none', keyA, keyB, reason: '词典里没有这个词' }
  if (keyA === keyB) {
    const words = normalizeWord(a) === normalizeWord(b)
    return {
      kind: words ? 'identical' : 'perfect',
      keyA, keyB,
      reason: words ? '同一个词' : '重读音节起完全同音',
    }
  }
  const splitA = keyA.split(' ')
  const splitB = keyB.split(' ')
  const vowelA = splitA[0].replace(/[012]$/, '')
  const vowelB = splitB[0].replace(/[012]$/, '')
  const tailA = splitA.slice(1).join(' ')
  const tailB = splitB.slice(1).join(' ')
  if (vowelA === vowelB && tailA !== tailB) {
    return { kind: 'near', keyA, keyB, reason: '韵腹相同、韵尾不同' }
  }
  // -n / -ng style families do not exist in English; vowel families are the honest near-rhyme.
  const VOWEL_FAMILIES = [
    ['AA', 'AO'], ['EH', 'AE'], ['IH', 'IY'], ['UH', 'UW'], ['AH', 'AA'],
  ]
  for (const family of VOWEL_FAMILIES) {
    if (family.includes(vowelA) && family.includes(vowelB) && tailA === tailB) {
      return { kind: 'near', keyA, keyB, reason: '韵腹同族、韵尾相同（近韵）' }
    }
  }
  return { kind: 'none', keyA, keyB, reason: '重读韵腹不同' }
}

/** Group a line of words by rhyme key. */
export function rhymeGroupsOf(words) {
  const list = Array.isArray(words) ? words : String(words || '').split(/[\s,，、]+/).filter(Boolean)
  const groups = new Map()
  const unknown = []
  for (const word of list) {
    const key = rhymeKeyOf(word)
    if (key === null) { unknown.push(word); continue }
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(word)
  }
  return {
    ok: true,
    words: list.length,
    groups: Array.from(groups.entries()).map(([key, entries]) => ({ key, words: entries })),
    unknown,
    note: '韵脚按「最后一个重读元音到词尾」计算，这是英文押韵的标准判据。',
  }
}

/** How much of the input the dictionary actually covers — no silent guessing. */
export function coverage(words) {
  const list = Array.isArray(words) ? words : String(words || '').split(/[\s,，、]+/).filter(Boolean)
  let hit = 0
  for (const word of list) if (rhymeKeyOf(word) !== null) hit += 1
  return { words: list.length, hit, ratio: list.length === 0 ? 0 : Math.round((hit / list.length) * 1000) / 1000 }
}

export function cmudictStatus() {
  return {
    ...CMUDICT_SOURCE,
    available: existsSync(DICT_PATH),
    entries: existsSync(DICT_PATH) ? loadDict().size : 0,
  }
}
