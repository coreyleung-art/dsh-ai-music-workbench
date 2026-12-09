// Shared word primitives. Kept separate so lyrics.js and rhyme.js do not import each other.
const HAN = /[\u3400-\u9fff]/

export function syllables(word) {
  const text = String(word || '').toLowerCase().replace(/[^a-z'\u2019-]/g, '')
  if (text === '') return 0
  if (text.includes('-')) {
    return text.split('-').filter(Boolean).reduce((sum, part) => sum + syllables(part), 0)
  }
  const letters = text.replace(/[^a-z]/g, '')
  if (letters === '') return 0
  const groups = letters.match(/[aeiouy]+/g)
  let count = groups === null ? 1 : groups.length
  if (count > 1 && /[^aeiouy]le$/.test(letters)) {
    // "little", "table": the final -le carries its own syllable
  } else if (count > 1 && /[^aeiouy]e$/.test(letters)) {
    count -= 1
  }
  return Math.max(1, count)
}

/** Syllables for a whole line: Han characters count one each, Latin words by vowel groups. */
export function countSyllables(line) {
  const tokens = String(line || '').match(/[\u3400-\u9fff]|[A-Za-z][A-Za-z'\u2019-]*/g)
  if (tokens === null) return 0
  let total = 0
  for (const token of tokens) total += HAN.test(token) ? 1 : syllables(token)
  return total
}

export function countWords(text) {
  const tokens = String(text || '').match(/[\u3400-\u9fff]|[A-Za-z0-9][A-Za-z0-9'\u2019-]*/g)
  return tokens === null ? 0 : tokens.length
}
