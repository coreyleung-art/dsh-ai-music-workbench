// Bounded candidate search: compose N variants, score each with the critic, keep the best.
// Everything is derived from the base seed, so the same search always yields the same winner.
import { compose } from './compose.js'
import { critique } from './critic.js'

export const MAX_CANDIDATES = 24
export const DEFAULT_CANDIDATES = 8

const TEMPLATES = ['mpc58', 'mpc54', 'mpc62', 'tight', 'lazy', 'pushed', 'triplet', 'shuffle']

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function compact(result) {
  return {
    index: result.index,
    variantSeed: result.variantSeed,
    humanize: result.humanize,
    score: result.critique.score,
    grade: result.critique.grade,
    axes: Object.fromEntries(Object.entries(result.critique.axes).map(([axis, entry]) => [axis, entry.score])),
  }
}

/**
 * @param {{plan:object, candidates?:number, base?:object, voice?:object, qc?:object, weights?:object}} options
 *   base is passed straight to compose (lyricsText, dialect, meter, groove, humanize, ...)
 */
export function searchCompositions(options) {
  const input = options || {}
  const plan = input.plan
  if (plan === null || plan === undefined || Array.isArray(plan.sections) !== true) {
    return { ok: false, error: '需要 plan（先 plan 再搜索）。' }
  }
  const count = clamp(Math.round(Number(input.candidates) || DEFAULT_CANDIDATES), 1, MAX_CANDIDATES)
  const base = input.base || {}
  const wantsHumanize = base.humanize !== undefined && base.humanize !== null && base.humanize !== false
  const fixedTemplate = typeof base.humanize === 'string' ? base.humanize : null
  const started = Date.now()
  const results = []
  for (let index = 0; index < count; index += 1) {
    // Vary the melody/drum seed (variantSeed) and, when humanising, the feel template.
    const template = wantsHumanize ? (fixedTemplate === null ? TEMPLATES[index % TEMPLATES.length] : fixedTemplate) : null
    const composition = compose(Object.assign({}, base, {
      plan,
      variantSeed: index,
      humanize: wantsHumanize ? (template === null ? true : template) : base.humanize,
    }))
    if (composition.ok !== true) return composition
    const scored = critique({ composition, plan, voice: input.voice, qc: input.qc, weights: input.weights })
    if (scored.ok !== true) return scored
    results.push({ index, variantSeed: index, humanize: template, composition, critique: scored })
  }
  const ranked = results.slice().sort((left, right) => {
    if (right.critique.score !== left.critique.score) return right.critique.score - left.critique.score
    return left.index - right.index
  })
  const best = ranked[0]
  return {
    ok: true,
    candidates: count,
    elapsedMs: Date.now() - started,
    scorecard: ranked.map(compact),
    best: { variantSeed: best.variantSeed, humanize: best.humanize, score: best.critique.score, grade: best.critique.grade, composition: best.composition, critique: best.critique },
    runnerUps: ranked.slice(1, 4).map(compact),
    spread: ranked.length > 1 ? Math.round((ranked[0].critique.score - ranked[ranked.length - 1].critique.score) * 10) / 10 : 0,
    note: '分数只用于在候选之间排序：它衡量的是"在这套规则下更规整"，不是"更好听"。真正决定留在 DAW 里。',
  }
}

export function renderSearch(result) {
  if (result === null || result === undefined || result.ok !== true) {
    return '# 候选搜索\n\n❌ ' + String((result && result.error) || '失败')
  }
  const lines = ['# 候选搜索 · ' + String(result.candidates) + ' 个 · 用时 ' + String(result.elapsedMs) + ' ms', '']
  lines.push('| # | seed | feel | 总分 | 等级 | 和声 | 声部 | 旋律 | 律动 | 编曲 | 歌词 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const entry of result.scorecard) {
    lines.push('| ' + String(entry.index) + ' | ' + String(entry.variantSeed) + ' | ' + String(entry.humanize || '—') + ' | **' + String(entry.score) + '** | ' + entry.grade
      + ' | ' + String(entry.axes.harmony) + ' | ' + String(entry.axes.voiceLeading) + ' | ' + String(entry.axes.melody)
      + ' | ' + String(entry.axes.groove) + ' | ' + String(entry.axes.arrangement) + ' | ' + String(entry.axes.lyricFit) + ' |')
  }
  lines.push('')
  lines.push('- 最优：seed ' + String(result.best.variantSeed) + (result.best.humanize ? ' · feel ' + result.best.humanize : '') + ' · **' + String(result.best.score) + '** 分（' + result.best.grade + '）')
  if (result.runnerUps.length > 0) lines.push('- 次优：' + result.runnerUps.map((entry) => 'seed ' + String(entry.variantSeed) + ' ' + String(entry.score) + ' 分').join(' · '))
  lines.push('- 分差 ' + String(result.spread) + '：分差太小说明这几个候选差别不大，换 brief 比换 seed 更有效。')
  lines.push('')
  lines.push('> ' + String(result.note || ''))
  return lines.join('\n')
}
