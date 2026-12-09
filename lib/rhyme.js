// Spelling-based rhyme engine: approximate but deterministic, and honest about being approximate.
import { rhymeKeyOf, rhymeKind as phonemeRhymeKind } from './cmudict.js'
const VOWEL_CLASS = [
  [/^(oo|ue|ew|u)$/, 'U'],
  [/^(ou|ow|oa|o)$/, 'O'],
  [/^(ee|ea|ie|i|y)$/, 'I'],
  [/^(ai|ay|ei|ey|eigh|a|e)$/, 'E'],
  [/^(oi|oy)$/, 'Y'],
  [/^(au|aw)$/, 'AO'],
  [/^(er|ir|ur|or)$/, 'R'],
]

/** Words whose spelling lies about their vowel; high-frequency enough to be worth listing. */
const EXCEPTIONS = {
  // /uː/ — "oo/ou/ue" spellings that rhyme with each other
  you: 'U|', through: 'U|', two: 'U|', do: 'U|', to: 'U|', who: 'U|', new: 'U|', blue: 'U|', true: 'U|',
  move: 'U|v', prove: 'U|v', approve: 'U|v', roof: 'U|f', food: 'U|d', moon: 'U|n', soon: 'U|n', room: 'U|m', bloom: 'U|m', gloom: 'U|m', broom: 'U|m',
  // /ʌ/ — the classic eye-rhyme traps: love/above/glove/dove never rhyme with prove/move
  love: 'A|v', above: 'A|v', glove: 'A|v', dove: 'A|v', of: 'A|v',
  come: 'A|m', some: 'A|m', done: 'A|n', none: 'A|n', one: 'A|n', won: 'A|n', son: 'A|n', month: 'A|nth',
  said: 'E|d', says: 'E|z', again: 'E|n', been: 'I|n', gone: 'O|n', want: 'AO|nt', was: 'O|z', what: 'O|t',
  night: 'I|t', light: 'I|t', right: 'I|t', sight: 'I|t', tight: 'I|t', fight: 'I|t', bright: 'I|t', flight: 'I|t', might: 'I|t', tonight: 'I|t',
  time: 'I|m', rhyme: 'I|m', climb: 'I|m', sign: 'I|n', line: 'I|n', mine: 'I|n', nine: 'I|n', shine: 'I|n',
  home: 'O|m', roam: 'O|m', dome: 'O|m', comb: 'O|m', foam: 'O|m', alone: 'O|n', stone: 'O|n', own: 'O|n', known: 'O|n', road: 'O|d',
  here: 'R|', near: 'R|', fear: 'R|', year: 'R|', clear: 'R|', tear: 'R|', dear: 'R|',
  heart: 'AO|rt', art: 'AO|rt', part: 'AO|rt', start: 'AO|rt', apart: 'AO|rt', dark: 'AO|rk', mark: 'AO|rk', spark: 'AO|rk',
  are: 'AO|r', star: 'AO|r', far: 'AO|r', car: 'AO|r', scar: 'AO|r', hard: 'AO|rd', card: 'AO|rd', guard: 'AO|rd', yard: 'AO|rd',
}

const CODA_RULES = [[/ght$/, 't'], [/ph$/, 'f'], [/ck$/, 'k'], [/dge$/, 'j'], [/mb$/, 'm'], [/([b-df-hj-np-tv-z])\1$/, '$1']]

/** Common songwriting vocabulary; groups are derived from the spelling, not hand-listed. */
const LEXICON = `
night light right sight tight fight bright flight white wide wild wind window wire wake
time rhyme climb line mine nine shine sign wide hide ride side tide glide guide pride
home alone stone own known road hold gold cold old told bold fold sold soul whole
heart part start art dark mark spark car far star scar hard card guard yard
fire wire higher liar tired desire entire admire
rain pain chain train plain plane lane name game same frame flame blame shame
day way say play stay pray grey gray may lay pay ray replace
night silence violence license island
love above glove dove enough rough tough cover other brother mother lover
say away today okay birthday
eyes skies lies rise wise surprise realize
fall all call small tall wall hall behind
dream seem team beam gleam stream
feel real steal deal heal please ease
friend end bend lend send trend spend pretend
back track black crack lack stack attack
town down crown drown around ground sound found
room bloom gloom broom soon moon noon
house mouse spouse around allowed
hold control roll toll goal
mind find kind blind behind remind
break wake sake take make shake mistake
open broken token spoken frozen golden
free me see three tree key be we she
go slow show low know no so glow flow
run sun none one gun done come
young song long strong wrong along
touch much such clutch rush crush
town now how allow somehow
water daughter after later paper
something nothing everything anything
baby maybe crazy lazy lady
story glory morning warning falling calling
dance chance glance romance
boy joy toy voice choice noise
girl world word heard burned turned
smile mile while trial style
street beat heat meet sweet repeat retreat
name same flame game blame came
slow grow throw below shadow window
fade shade grade made afraid
think drink pink sink link blink
blue true new you through
fade wait late fate gate hate eight
road cold gold hold told sold
give live forgive believe leave
hold home alone stone phone zone roam dome comb foam
man plan hand stand brand land sand
` 

const WORDS = Array.from(new Set(LEXICON.split(/\s+/).map((word) => word.trim().toLowerCase()).filter(Boolean)))

function normalizeCoda(coda) {
  let value = coda
  for (const [pattern, replacement] of CODA_RULES) value = value.replace(pattern, replacement)
  return value
}

/** Approximate rhyme key: one of six vowel classes plus a normalized coda. */
export function rhymeKey(word) {
  const raw = String(word || '').toLowerCase().replace(/[^a-z]/g, '')
  if (raw === '') return ''
  if (EXCEPTIONS[raw] !== undefined) return EXCEPTIONS[raw]
  let text = raw
  if (text.length > 3 && /[^aeiouy]e$/.test(text)) text = text.slice(0, -1)
  const groups = Array.from(text.matchAll(/[aeiouy]+/g))
  if (groups.length === 0) return '|' + normalizeCoda(text)
  const last = groups[groups.length - 1]
  const vowel = last[0]
  // Unmatched spellings keep their own identity instead of collapsing into one catch-all bucket.
  let vowelClass = vowel
  for (const [pattern, value] of VOWEL_CLASS) {
    if (pattern.test(vowel)) { vowelClass = value; break }
  }
  const coda = normalizeCoda(text.slice(last.index + vowel.length))
  return vowelClass + '|' + coda
}

/** Phoneme-level rhyme check (CMUdict). Returns null when the dictionary has no entry. */
export function phonemeRhyme(wordA, wordB) {
  const report = phonemeRhymeKind(wordA, wordB)
  if (report.keyA === null || report.keyB === null) return null
  return report
}

/** The rhyme key the dictionary would use, or null. */
export function dictionaryRhymeKey(word) {
  return rhymeKeyOf(word)
}

function codaOf(key) {
  const parts = String(key || '').split('|')
  return parts.length > 1 ? parts[1] : ''
}

function vowelOf(key) {
  return String(key || '').split('|')[0] || ''
}

function editDistance(a, b) {
  const left = String(a || '')
  const right = String(b || '')
  const rows = left.length + 1
  const cols = right.length + 1
  const table = Array.from({ length: rows }, () => new Array(cols).fill(0))
  for (let i = 0; i < rows; i += 1) table[i][0] = i
  for (let j = 0; j < cols; j += 1) table[0][j] = j
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      table[i][j] = Math.min(
        table[i - 1][j] + 1,
        table[i][j - 1] + 1,
        table[i - 1][j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1),
      )
    }
  }
  return table[rows - 1][cols - 1]
}

const INDEX = new Map()
for (const word of WORDS) {
  const key = rhymeKey(word)
  if (!INDEX.has(key)) INDEX.set(key, [])
  INDEX.get(key).push(word)
}

export function vocabularySize() {
  return WORDS.length
}

/**
 * Perfect rhymes share the key; near rhymes share the vowel and differ in the coda by one letter.
 * @returns {{perfect:string[], near:string[]}}
 */
export function rhymeSuggestions(word, options) {
  const input = options !== null && typeof options === 'object' ? options : {}
  const limit = Math.max(1, Math.min(40, Number(input.limit) || 8))
  const target = String(word || '').trim().toLowerCase()
  const key = rhymeKey(target)
  if (key === '') return { word: target, key: '', perfect: [], near: [] }
  const perfect = (INDEX.get(key) || []).filter((entry) => entry !== target).slice(0, limit)
  const near = []
  const vowel = vowelOf(key)
  const coda = codaOf(key)
  for (const [candidateKey, words] of INDEX) {
    if (candidateKey === key) continue
    if (vowelOf(candidateKey) !== vowel) continue
    if (editDistance(codaOf(candidateKey), coda) > 1) continue
    for (const entry of words) {
      if (entry === target) continue
      near.push(entry)
      if (near.length >= limit) break
    }
    if (near.length >= limit) break
  }
  return { word: target, key, perfect, near }
}

/** Rhyme scheme for a block of lines, using the same keys as the suggestions. */
export function rhymeSchemeOf(lines) {
  const keys = []
  const letters = []
  const scheme = (Array.isArray(lines) ? lines : []).map((line) => {
    const words = String(line || '').trim().match(/[A-Za-z][A-Za-z'-]*/g)
    if (words === null || words.length === 0) return '·'
    const key = rhymeKey(words[words.length - 1])
    if (key === '|' || key === '') return '·'
    const found = keys.indexOf(key)
    if (found >= 0) return letters[found]
    const letter = String.fromCharCode(65 + keys.length)
    keys.push(key)
    letters.push(letter)
    return letter
  })
  const counts = {}
  for (const letter of scheme) counts[letter] = (counts[letter] || 0) + 1
  const rhymed = scheme.filter((letter) => letter !== '·' && counts[letter] >= 2).length
  return {
    scheme: scheme.join(''),
    coverage: scheme.length === 0 ? 0 : rhymed / scheme.length,
    groups: keys.length,
  }
}

const FUNCTION_WORDS = new Set(`a an the of to in on at for and or but with by from as is are was were be been am do does did
will would can could should may might must not no so if then than that this these those it its he she they them their his her
my your our me us you i we`.split(/\s+/).filter(Boolean))

/** Only articles, prepositions, conjunctions and auxiliaries make a weak line ending; pronouns are fine. */
const WEAK_ENDINGS = new Set(`a an the of to in on at for and or but with by from as is are was were be been am do does did
will would can could should may might must that this these those than so if then not it its`.split(/\s+/).filter(Boolean))

const STRESS_EXCEPTIONS = new Set(`about above across again against alone along among around away before behind below beneath
beside between beyond inside into itself myself outside throughout today tonight until upon without begin believe become because
forget forgive together another remember provide decide`.split(/\s+/).filter(Boolean))

const SYLLABLE_COUNT = (word) => {
  const text = String(word || '').toLowerCase().replace(/[^a-z']/g, '')
  if (text === '') return 0
  const groups = text.replace(/[^a-z]/g, '').match(/[aeiouy]+/g)
  let count = groups === null ? 1 : groups.length
  if (count > 1 && /[^aeiouy]le$/.test(text)) {
    // "-le" keeps its own syllable
  } else if (count > 1 && /[^aeiouy]e$/.test(text)) count -= 1
  return Math.max(1, count)
}

/** Rough stress pattern, one character per syllable: 1 stressed, 0 unstressed. Function words stay weak. */
export function stressOf(word) {
  const text = String(word || '').toLowerCase().replace(/[^a-z']/g, '')
  if (text === '') return ''
  const count = SYLLABLE_COUNT(text)
  if (FUNCTION_WORDS.has(text)) return '0'.repeat(count)
  if (STRESS_EXCEPTIONS.has(text)) return '0'.repeat(Math.max(0, count - 1)) + '1'
  if (count === 1) return '1'
  if (/(tion|sion|cian|ic|ical|ity|ify|ogy|ular)$/.test(text)) return '0'.repeat(Math.max(1, count - 2)) + '10'
  if (count === 2) return '10'
  return '0'.repeat(count - 2) + '10'
}

export function lineStress(line) {
  const words = String(line || '').match(/[A-Za-z][A-Za-z'-]*/g) || []
  return words.map((word) => stressOf(word)).join('')
}

export function lineSyllables(line) {
  const words = String(line || '').match(/[A-Za-z][A-Za-z'-]*|[\u3400-\u9fff]/g) || []
  return words.reduce((sum, word) => sum + (/[\u3400-\u9fff]/.test(word) ? 1 : SYLLABLE_COUNT(word)), 0)
}

/** A line that ends on a function word lands on a weak syllable — hard to sing a cadence on. */
export function weakEnding(line) {
  const words = String(line || '').trim().match(/[A-Za-z][A-Za-z'-]*/g)
  if (words === null || words.length === 0) return null
  const last = words[words.length - 1].toLowerCase()
  if (!WEAK_ENDINGS.has(last)) return null
  return { word: last, fix: '换一个实词结尾（名词/动词/形容词），或用「动词 + 宾语」把重音放到行尾。' }
}

/**
 * Prosody read-out: long runs of the same stress value are what make a line hard to sing,
 * so the check looks at runs rather than imposing one metre on every genre.
 */
export function prosody(line) {
  const pattern = lineStress(line)
  if (pattern === '') return null
  let longest = 0
  let runValue = ''
  let current = 0
  let currentValue = ''
  for (const char of pattern) {
    if (char === currentValue) current += 1
    else { currentValue = char; current = 1 }
    if (current > longest) { longest = current; runValue = char }
  }
  const ending = weakEnding(line)
  return {
    pattern,
    longestRun: longest,
    runValue,
    flagged: longest >= 4,
    endsStrong: ending === null,
    weakEnding: ending,
    hint: longest >= 4
      ? (runValue === '0' ? '连续 ' + String(longest) + ' 个轻音节，唱起来会糊；把其中一个词换成重音词。' : '连续 ' + String(longest) + ' 个重音节，会显得喊；插一个轻的虚词分开。')
      : '重音分布正常。',
  }
}

export function listVocabulary() {
  return WORDS.slice().sort()
}
