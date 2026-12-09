// Chinese and Cantonese character data, bundled offline.
//   data/pinyin-kMandarin.txt  — characters → Hanyu Pinyin (mozillazg/pinyin-data, MIT; Unihan kMandarin)
//   data/jyutping-chars.json   — characters → Jyutping (rime-cantonese, CC BY 4.0), single characters only
// Both are parsed lazily once and cached in memory; nothing here touches the network.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { rhymeCategoryOf } from './prosody.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = join(HERE, '..', 'data')

export const SOURCES = {
  pinyin: { file: 'pinyin-kMandarin.txt', upstream: 'mozillazg/pinyin-data (MIT) · Unihan kMandarin', license: 'MIT / Unihan' },
  jyutping: { file: 'jyutping-chars.json', upstream: 'rime-cantonese chars_to_jyutping (CC BY 4.0)', license: 'CC BY 4.0' },
}

let pinyinMap = null
let jyutpingMap = null

function loadPinyin() {
  if (pinyinMap !== null) return pinyinMap
  const map = new Map()
  const path = join(DATA_DIR, SOURCES.pinyin.file)
  if (!existsSync(path)) { pinyinMap = map; return map }
  const text = readFileSync(path, 'utf8')
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const match = /^U\+([0-9A-Fa-f]+):\s*([^#]+)/.exec(trimmed)
    if (match === null) continue
    const code = parseInt(match[1], 16)
    // Multiple readings are separated by spaces; the first is the most common one.
    const first = match[2].trim().split(/\s+/)[0]
    if (first === undefined || first === '') continue
    const character = String.fromCodePoint(code)
    if (!map.has(character)) map.set(character, first)
  }
  pinyinMap = map
  return map
}

function loadJyutping() {
  if (jyutpingMap !== null) return jyutpingMap
  const path = join(DATA_DIR, SOURCES.jyutping.file)
  if (!existsSync(path)) { jyutpingMap = new Map(); return jyutpingMap }
  const parsed = JSON.parse(readFileSync(path, 'utf8'))
  jyutpingMap = new Map(Object.entries(parsed))
  return jyutpingMap
}

/** Hanyu Pinyin for one character (tone marks stripped, tone number kept if present). */
export function pinyinOf(character) {
  if (character === undefined || character === null) return null
  const key = Array.from(String(character))[0]
  if (key === undefined) return null
  return loadPinyin().get(key) || null
}

/** Pinyin for every Han character in the text, in order. */
export function pinyinOfText(text) {
  const out = []
  for (const character of String(text || '')) {
    if (/[\u3400-\u9fff]/.test(character) === false) continue
    out.push({ character, pinyin: pinyinOf(character) })
  }
  return out
}

/** Strip the tone from a pinyin syllable: tiān → tian. */
export function tonefree(pinyin) {
  return String(pinyin || '')
    .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e').replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u').replace(/[ǖǘǚǜü]/g, 'v')
    .replace(/[1-5]/g, '')
    .toLowerCase()
}

const FINALS = ['iang', 'iong', 'uang', 'ueng', 'ian', 'iao', 'uai', 'uan', 'ang', 'eng', 'ing', 'ong', 'in', 'un', 'an', 'en', 'er', 'ai', 'ei', 'ao', 'ou', 'ia', 'ie', 'iu', 'ua', 'uo', 'ui', 'ue', 'a', 'o', 'e', 'i', 'u', 'v']

/** Final (韵母) of a pinyin syllable. */
export function finalOf(pinyin) {
  const syllable = tonefree(pinyin)
  if (syllable === '') return null
  const initial = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(syllable)
  let rest = initial === null ? syllable : syllable.slice(initial[1].length)
  if (initial !== null && initial[1] === 'y') rest = rest === 'u' ? 'v' : (rest === '' ? 'i' : 'i' + rest)
  if (initial !== null && initial[1] === 'w') rest = rest === '' ? 'u' : 'u' + rest
  const hit = FINALS.find((entry) => entry === rest)
  return hit === undefined ? rest : hit
}

/**
 * Rhyme report straight from Chinese characters — no pinyin input needed.
 * @returns {{ok:boolean, count:number, groups:Array, unknown:Array, note:string}}
 */
export function rhymeFromText(text) {
  const entries = pinyinOfText(text)
  if (entries.length === 0) return { ok: false, error: '没有汉字：需要中文文本。' }
  const groups = new Map()
  const unknown = []
  const rows = []
  for (const entry of entries) {
    if (entry.pinyin === null) { unknown.push(entry.character); continue }
    const final = finalOf(entry.pinyin)
    const category = final === null ? null : rhymeCategoryOf(final === 'v' ? 'ü' : final)
    rows.push({ character: entry.character, pinyin: entry.pinyin, final, category })
    if (category === null) { unknown.push(entry.character); continue }
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push({ character: entry.character, pinyin: entry.pinyin, final })
  }
  return {
    ok: true,
    count: rows.length,
    rows,
    groups: Array.from(groups.entries()).map(([category, words]) => ({ category, words })),
    unknown,
    note: '汉字先查拼音（Unihan kMandarin），再按韵母归入十三辙；多音字只取最常用读音。',
  }
}

/** Jyutping for one character, or null when unknown. */
export function jyutpingOf(character) {
  const key = Array.from(String(character || ''))[0]
  if (key === undefined) return null
  return loadJyutping().get(key) || null
}

/** Jyutping for every character of a Cantonese line. */
export function jyutpingOfText(text) {
  const out = []
  for (const character of String(text || '')) {
    if (/[\u3400-\u9fff]/.test(character) === false) continue
    out.push({ character, jyutping: jyutpingOf(character) })
  }
  return out
}

/** Data availability, for the integrations report. */
export function zhDataStatus() {
  return {
    pinyin: { ...SOURCES.pinyin, available: existsSync(join(DATA_DIR, SOURCES.pinyin.file)) },
    jyutping: { ...SOURCES.jyutping, available: existsSync(join(DATA_DIR, SOURCES.jyutping.file)) },
    note: '两份数据都是构建期下载并随包分发的，运行时不联网。',
  }
}
