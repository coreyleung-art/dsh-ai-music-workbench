// Dialect grammar: which scale degrees carry weight, which phrases land where.
// A scale alone is not a dialect — vadi/samvadi and landing tones are what make it sound like itself.
import { SCALES } from './theory.js'

/**
 * vadi   = 主音（最常出现、乐句围绕它）
 * samvadi= 次音（次重要）
 * avoid  = 该方言里应避免的音级（相对主音的半音数）
 * landing= 允许的乐句落点（相对主音的半音数）
 */
export const GRAMMAR = {
  'chinese-pentatonic': { vadi: 0, samvadi: 7, avoid: [11, 1, 6], landing: [0, 7, 2], note: '宫调式：宫（0）与徵（7）为主，偏音（4/7/11）作经过。' },
  'japanese-hirajoshi': { vadi: 0, samvadi: 3, avoid: [4, 9], landing: [0, 3, 7], note: '都节：主音与降三度为骨架，四级与九级避开。' },
  'japanese-ryukyu': { vadi: 0, samvadi: 5, avoid: [3, 10], landing: [0, 5, 7], note: '琉球：大二与纯四形成明亮的上行，避降三。' },
  'blues-shuffle': { vadi: 7, samvadi: 3, avoid: [11, 2], landing: [7, 3, 0], note: '蓝调：五级与降三为蓝调音，避免大七与大二。' },
  'gospel-soul': { vadi: 0, samvadi: 4, avoid: [1, 6], landing: [0, 4, 7], note: '福音：主音与三度为核心，避免降二与增四。' },
  flamenco: { vadi: 0, samvadi: 1, avoid: [7, 11], landing: [0, 1, 4], note: '弗拉门戈：降二级是性格音，纯五在旋律里用得少。' },
  'arabic-hijaz': { vadi: 1, samvadi: 7, avoid: [4, 9], landing: [0, 1, 7], note: 'Hijaz：降二度为标志，避免大三与降六。' },
  'latin-clave': { vadi: 0, samvadi: 7, avoid: [1, 6], landing: [0, 7, 3], note: '拉丁：主音与五度稳定，切分来自节奏而不是音级。' },
  'celtic-dorian': { vadi: 0, samvadi: 7, avoid: [1, 6], landing: [0, 7, 10], note: '凯尔特 Dorian：大六度是关键，避降二。' },
  'bossa-nova': { vadi: 0, samvadi: 4, avoid: [1, 6], landing: [0, 4, 9], note: 'Bossa：七和弦色彩，旋律常落在三度与六度。' },
  'indian-bhairav': { vadi: 8, samvadi: 1, avoid: [2, 4], landing: [0, 1, 8], note: 'Bhairav vadi 是降六度（Dha），samvadi 是降二度（Re）。' },
  'indian-kafi': { vadi: 7, samvadi: 2, avoid: [11, 6], landing: [0, 7, 2], note: 'Kafi vadi 是五级（Pa），samvadi 是二级（Re）。' },
  'maqam-rast': { vadi: 7, samvadi: 4, avoid: [1, 6], landing: [0, 7, 5], note: 'Rast ghammaz 落在五度；三级与七级在中东是中立音（已近似）。' },
  'maqam-bayati': { vadi: 3, samvadi: 7, avoid: [4, 11], landing: [0, 3, 7], note: 'Bayati vadi 是降三度，ghammaz 在五度。' },
  'maqam-saba': { vadi: 3, samvadi: 1, avoid: [4, 7], landing: [0, 3, 1], note: 'Saba 的降四级是性格音，但主落点在主音与降三。' },
  'indonesian-slendro': { vadi: 0, samvadi: 4, avoid: [], landing: [0, 4, 7], note: 'Slendro 无半音关系，落点按 gong 与 kenong。' },
  'indonesian-pelog': { vadi: 0, samvadi: 3, avoid: [], landing: [0, 3, 7], note: 'Pelog pathet 决定落点，这里取 nyem 的近似。' },
  'west-african-kora': { vadi: 0, samvadi: 7, avoid: [1, 6], landing: [0, 7, 2], note: 'Kora ostinato：主音与五度构成循环骨架。' },
}

export function grammarFor(dialectId) {
  const entry = GRAMMAR[String(dialectId || '')]
  if (entry === undefined) return { vadi: 0, samvadi: 7, avoid: [], landing: [0, 7], note: '没有为该方言定义语法，按「主音 + 五度」处理。' }
  return entry
}

function relativePc(midi, tonicPc) {
  return (((Number(midi) - Number(tonicPc)) % 12) + 12) % 12
}

/**
 * Check a melody against a dialect's grammar.
 * @param {{melody:Array<{tick:number,midi:number}>, tonicPc:number, grammar:object, scaleId?:string}} options
 */
export function checkGrammar(options) {
  const input = options || {}
  const grammar = input.grammar || {}
  const melody = (Array.isArray(input.melody) ? input.melody : []).slice().sort((left, right) => left.tick - right.tick)
  if (melody.length < 4) return { ok: false, error: '旋律太短，无法判断语法。' }
  const tonicPc = Number(input.tonicPc) || 0
  const pcs = melody.map((note) => relativePc(note.midi, tonicPc))
  const counts = new Map()
  for (const pc of pcs) counts.set(pc, (counts.get(pc) || 0) + 1)
  const total = pcs.length
  const ratio = (pc) => (counts.get(pc) || 0) / total
  const vadi = Number(grammar.vadi) || 0
  const samvadi = Number(grammar.samvadi) || 7
  const avoid = Array.isArray(grammar.avoid) ? grammar.avoid : []
  const landing = Array.isArray(grammar.landing) ? grammar.landing : [0, 7]
  const violations = []

  if (ratio(vadi) < 0.1) violations.push({ ruleId: 'grammar/vadi', expected: '主音占比 ≥ 10%', actual: Math.round(ratio(vadi) * 100) + '%', pc: vadi, fix: '把更多乐句围绕主音（vadi）展开，或用它收句。' })
  if (ratio(samvadi) < 0.05) violations.push({ ruleId: 'grammar/samvadi', expected: '次音占比 ≥ 5%', actual: Math.round(ratio(samvadi) * 100) + '%', pc: samvadi, fix: '次音（samvadi）出现太少会丢掉方言的"重心"。' })
  const avoidHits = avoid.filter((pc) => ratio(pc) > 0.05)
  if (avoidHits.length > 0) violations.push({ ruleId: 'grammar/avoid', expected: '避免音占比 ≤ 5%', actual: avoidHits.map((pc) => pc + '：' + Math.round(ratio(pc) * 100) + '%').join('，'), pc: avoidHits[0], fix: '这些音不是禁用，而是应该只作经过音，不要长时间停留。' })

  // Section/line endings should land on an allowed degree.
  const endings = []
  for (let index = 1; index < melody.length; index += 1) {
    if (melody[index].tick - melody[index - 1].tick >= 2 * 480) endings.push(pcs[index - 1])
  }
  const offLanding = endings.filter((pc) => !landing.includes(pc))
  if (endings.length > 0 && offLanding.length / endings.length > 0.3) {
    violations.push({ ruleId: 'grammar/landing', expected: '乐句落点在 ' + landing.join('/'), actual: offLanding.length + '/' + endings.length + ' 个落点在落点集外', pc: offLanding[0], fix: '把乐句最后一个音改成主音、次音或该方言的落点音。' })
  }

  const score = Math.max(0, 100 - violations.length * 18)
  return {
    ok: true,
    score,
    total,
    vadi: { pc: vadi, ratio: Math.round(ratio(vadi) * 1000) / 1000 },
    samvadi: { pc: samvadi, ratio: Math.round(ratio(samvadi) * 1000) / 1000 },
    avoidHits,
    endings: endings.length,
    offLanding: offLanding.length,
    violations,
    note: grammar.note || '',
  }
}

/** Weight a candidate pitch by the grammar so generation leans on vadi/samvadi. */
export function grammarWeight(pc, grammar) {
  const entry = grammar || {}
  const avoid = Array.isArray(entry.avoid) ? entry.avoid : []
  if (Number(entry.vadi) === pc) return 1.6
  if (Number(entry.samvadi) === pc) return 1.25
  if (avoid.includes(pc)) return 0.6
  return 1
}

export function renderGrammar(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 方言语法\n\n❌ ' + String((report && report.error) || '没有结果')
  const lines = ['# 方言语法 · **' + String(report.score) + ' / 100**', '',
    '- 主音 ' + String(report.vadi.pc) + ' 占比 ' + Math.round(report.vadi.ratio * 100) + '% · 次音 ' + String(report.samvadi.pc) + ' 占比 ' + Math.round(report.samvadi.ratio * 100) + '%',
    '- 乐句落点 ' + String(report.endings) + ' 个，其中 ' + String(report.offLanding) + ' 个不在落点集']
  if (report.note) lines.push('- ' + report.note)
  for (const entry of report.violations) lines.push('- `' + entry.ruleId + '` ' + entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix)
  return lines.join('\n')
}

/** Scale steps for a dialect, used by callers that need the pitch set. */
export function stepsFor(scaleId) {
  const scale = SCALES[String(scaleId || '')]
  return scale === undefined ? SCALES.major.steps : scale.steps
}
