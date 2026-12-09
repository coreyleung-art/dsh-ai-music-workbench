// Persona → timbre: a character has a sound before it has a song.
// A persona is a 5-dimensional timbre vector plus register / articulation / prompt tendencies;
// the patches are *derived* from the vector, so the mapping is inspectable and testable.
import { PATCHES, listPatches } from './patches.js'

/** The five axes. 0 = none of it, 1 = maximum. */
export const TRAITS = ['warmth', 'brightness', 'grit', 'space', 'intimacy']

export const PERSONAS = {
  'midnight-radio': {
    id: 'midnight-radio', label: '深夜电台', traits: { warmth: 0.85, brightness: 0.3, grit: 0.15, space: 0.55, intimacy: 0.8 },
    register: -2, articulation: ['slide'], gm: { melody: 73, bass: 33 },
    promptLine: 'intimate late-night radio voice, warm low end, close mic, soft breath',
    keywords: ['深夜', '电台', '低语', 'close', 'intimate', 'warm', 'whisper', '凌晨'],
  },
  'neon-android': {
    id: 'neon-android', label: '霓虹仿生人', traits: { warmth: 0.2, brightness: 0.85, grit: 0.7, space: 0.6, intimacy: 0.25 },
    register: 0, articulation: ['bend'], gm: { melody: 81, bass: 39 },
    promptLine: 'synthetic android vocal, glassy bright, metallic edge, wide stereo',
    keywords: ['霓虹', '赛博', '仿生', '合成', 'neon', 'cyber', 'android', 'synthetic', '机器人'],
  },
  'guzheng-girl': {
    id: 'guzheng-girl', label: '古筝少女', traits: { warmth: 0.55, brightness: 0.7, grit: 0.35, space: 0.4, intimacy: 0.6 },
    register: 3, articulation: ['grace', 'strum'], gm: { melody: 107, bass: 32 },
    promptLine: 'delicate guzheng plucks, airy young voice, gentle grace notes',
    keywords: ['古筝', '少女', '古风', '国风', 'guzheng', 'koto', 'oriental', '清亮'],
  },
  'industrial-voice': {
    id: 'industrial-voice', label: '工业低语', traits: { warmth: 0.3, brightness: 0.45, grit: 0.95, space: 0.7, intimacy: 0.3 },
    register: -4, articulation: ['bend'], gm: { melody: 87, bass: 39 },
    promptLine: 'industrial distorted vocal, gritty midrange, metal room',
    keywords: ['工业', '失真', '金属', '噪', 'industrial', 'distorted', 'gritty', '机械'],
  },
  'lullaby-child': {
    id: 'lullaby-child', label: '摇篮童声', traits: { warmth: 0.8, brightness: 0.5, grit: 0.05, space: 0.45, intimacy: 0.95 },
    register: 5, articulation: ['none'], gm: { melody: 73, bass: 32 },
    promptLine: 'soft child-like voice, breathy, very close, nursery intimacy',
    keywords: ['摇篮', '童声', '温柔', '哄睡', 'lullaby', 'child', 'soft', '睡前'],
  },
  'desert-storyteller': {
    id: 'desert-storyteller', label: '荒漠说书人', traits: { warmth: 0.6, brightness: 0.4, grit: 0.65, space: 0.9, intimacy: 0.45 },
    register: -1, articulation: ['slide', 'grace'], gm: { melody: 71, bass: 32 },
    promptLine: 'weathered storyteller voice, wide desert reverb, oud and ney',
    keywords: ['荒漠', '说书', '中东', '沙漠', 'desert', 'storyteller', 'oud', 'maqam'],
  },
  'city-pop-80s': {
    id: 'city-pop-80s', label: '城市流行 80s', traits: { warmth: 0.65, brightness: 0.75, grit: 0.3, space: 0.5, intimacy: 0.5 },
    register: 0, articulation: ['grace'], gm: { melody: 81, bass: 34 },
    promptLine: '80s city pop vocal, glossy chorus, bright keys, gated reverb',
    keywords: ['城市', '80', 'city pop', '复古', '迪斯科', 'funk', '都市'],
  },
  'cinematic-hero': {
    id: 'cinematic-hero', label: '电影英雄', traits: { warmth: 0.5, brightness: 0.6, grit: 0.4, space: 0.95, intimacy: 0.2 },
    register: -3, articulation: ['tremolo'], gm: { melody: 61, bass: 42 },
    promptLine: 'cinematic heroic vocal, huge hall, orchestral weight',
    keywords: ['电影', '英雄', '史诗', 'cinematic', 'hero', 'epic', '宏大', 'trailer'],
  },
}

export const PERSONA_IDS = Object.keys(PERSONAS)

/** Score a persona against free text (Chinese or English keywords). */
export function resolvePersona(text) {
  const value = String(text || '').toLowerCase()
  if (value.trim() === '') return { ok: false, error: '需要人设描述或 id。' }
  const direct = PERSONAS[value.trim()]
  if (direct !== undefined) return { ok: true, persona: direct, score: 1, matched: ['id'] }
  let best = null
  for (const persona of Object.values(PERSONAS)) {
    let score = 0
    const matched = []
    for (const keyword of persona.keywords) {
      if (value.includes(keyword)) { score += 1; matched.push(keyword) }
    }
    if (value.includes(persona.label)) { score += 2; matched.push(persona.label) }
    if (score > 0 && (best === null || score > best.score)) best = { persona, score, matched }
  }
  if (best === null) return { ok: false, error: '没有匹配到人设：' + String(text) + '（可用 persona 动作的 list 查看）' }
  return { ok: true, persona: best.persona, score: best.score, matched: best.matched }
}

const STEM_FAMILIES = {
  chords: ['pad'],
  melody: ['lead', 'air'],
  bass: ['bass'],
  counter: ['pluck'],
  drums: ['kit'],
}

const WAVE_GIRT = { saw: 0.8, square: 0.9, triangle: 0.35, sine: 0.15 }

function traitDistanceOfPatch(patch, traits) {
  // cutoff → brightness; reverb send → space; wave → grit; low cutoff + pad/bass → warmth; short attack → less intimate
  const brightness = Math.max(0, Math.min(1, Math.log2(Math.max(80, patch.cutoff) / 200) / 6))
  const space = Math.max(0, Math.min(1, Number(patch.sends.reverb) || 0))
  // A filtered saw is warm, not gritty: perceived grit follows the harmonics that survive the filter.
  const grit = (WAVE_GIRT[patch.wave] === undefined ? 0.4 : WAVE_GIRT[patch.wave]) * (0.4 + brightness * 0.6)
  // Warmth is the mirror of brightness: a low cutoff is warm, a high cutoff is bright.
  const warmth = 1 - brightness
  const intimacy = Math.max(0, Math.min(1, 1 - Math.min(1, Number(patch.attack) || 0) * 3))
  const distance = Math.abs(brightness - traits.brightness) * 1.2
    + Math.abs(space - traits.space) * 0.9
    + Math.abs(grit - traits.grit) * 1.0
    + Math.abs(Math.max(0, Math.min(1, warmth)) - traits.warmth) * 0.8
    + Math.abs(intimacy - traits.intimacy) * 0.7
  return distance
}

/**
 * Pick the best patch per stem for a trait vector.
 * @returns {Record<string, string>} stem → patch id
 */
export function patchesForTraits(traits) {
  const vector = Object.assign({ warmth: 0.5, brightness: 0.5, grit: 0.3, space: 0.4, intimacy: 0.5 }, traits || {})
  const out = {}
  for (const [stem, families] of Object.entries(STEM_FAMILIES)) {
    let bestId = null
    let bestCost = Infinity
    for (const patch of Object.values(PATCHES)) {
      if (!families.includes(patch.family)) continue
      const cost = traitDistanceOfPatch(patch, vector)
      if (cost < bestCost) { bestCost = cost; bestId = patch.id }
    }
    if (bestId !== null) out[stem] = bestId
  }
  return out
}

/** Apply a persona to a composition: patches, articulation, register shift. */
export function applyPersona(composition, personaOrId, options) {
  const input = options || {}
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) {
    return { ok: false, error: '需要 composition。' }
  }
  const persona = typeof personaOrId === 'string' ? PERSONAS[personaOrId] : personaOrId
  if (persona === null || persona === undefined || persona.traits === undefined) {
    return { ok: false, error: '未知人设：' + String(personaOrId) }
  }
  const patches = patchesForTraits(persona.traits)
  const shift = Number(persona.register) || 0
  const sections = composition.sections.map((section) => {
    if (shift === 0 || !Array.isArray(section.melody)) return section
    return Object.assign({}, section, { melody: section.melody.map((note) => Object.assign({}, note, { midi: note.midi + shift })) })
  })
  return {
    ok: true,
    persona: { id: persona.id, label: persona.label, traits: persona.traits, register: shift, articulation: persona.articulation, promptLine: persona.promptLine },
    composition: Object.assign({}, composition, { sections, patches, persona: persona.id }),
    patches,
    warnings: shift === 0 ? [] : [{ ruleId: 'persona/register', severity: 'info', message: persona.label + '：旋律整体移 ' + String(shift) + ' 个半音以贴合人设音域' }],
    note: input.note || '音色由特质向量推导，不是手挑的预设表。',
  }
}

/** Compare two personas on the trait axes. */
export function comparePersonas(a, b) {
  const left = typeof a === 'string' ? PERSONAS[a] : a
  const right = typeof b === 'string' ? PERSONAS[b] : b
  if (left === undefined || right === undefined) return { ok: false, error: '未知人设' }
  const delta = {}
  let total = 0
  for (const trait of TRAITS) {
    const value = Math.round(((right.traits[trait] || 0) - (left.traits[trait] || 0)) * 100) / 100
    delta[trait] = value
    total += Math.abs(value)
  }
  const patchesLeft = patchesForTraits(left.traits)
  const patchesRight = patchesForTraits(right.traits)
  const changedStems = Object.keys(patchesLeft).filter((stem) => patchesLeft[stem] !== patchesRight[stem])
  return {
    ok: true,
    distance: Math.round(total * 100) / 100,
    byTrait: delta,
    patches: { left: patchesLeft, right: patchesRight, changedStems },
    note: changedStems.length === 0 ? '两个人设推导出同一套音色：特质太接近。' : '有 ' + String(changedStems.length) + ' 条轨换了音色。',
  }
}

/** List personas with their derived patches. */
export function listPersonas() {
  return PERSONA_IDS.map((id) => {
    const persona = PERSONAS[id]
    return { id, label: persona.label, traits: persona.traits, register: persona.register, patches: patchesForTraits(persona.traits) }
  })
}

export function renderPersona(report) {
  if (report === null || report === undefined) return '—'
  if (report.ok !== true) return '# 人设音色\n\n❌ ' + String(report.error)
  if (Array.isArray(report)) {
    const lines = ['# 人设 · ' + String(report.length) + ' 个', '']
    for (const entry of report) {
      lines.push('- **' + entry.label + '**（' + entry.id + '）· 音域偏移 ' + (entry.register > 0 ? '+' : '') + String(entry.register))
      lines.push('  - 特质：暖 ' + entry.traits.warmth + ' · 亮 ' + entry.traits.brightness + ' · 粗 ' + entry.traits.grit + ' · 空间 ' + entry.traits.space + ' · 近 ' + entry.traits.intimacy)
      lines.push('  - 推导音色：' + Object.entries(entry.patches).map(([stem, id]) => stem + '→' + id).join(' · '))
    }
    return lines.join('\n')
  }
  const lines = ['# 人设音色 · ' + String(report.persona ? report.persona.label : ''), '']
  if (report.persona !== undefined && report.persona.traits !== undefined) {
    const traits = report.persona.traits
    lines.push('- 特质：暖 ' + traits.warmth + ' · 亮 ' + traits.brightness + ' · 粗 ' + traits.grit + ' · 空间 ' + traits.space + ' · 近 ' + traits.intimacy)
  }
  if (report.patches !== undefined && report.patches !== null && !Array.isArray(report.patches)) {
    lines.push('- 音色：' + Object.entries(report.patches).map(([stem, id]) => stem + '→' + id).join(' · '))
  }
  if (report.persona !== undefined && report.persona.promptLine) lines.push('- 提示词：' + report.persona.promptLine)
  for (const warning of report.warnings || []) lines.push('- ' + warning.message)
  if (report.note) lines.push('', '> ' + report.note)
  return lines.join('\n')
}

export function renderPersonaCompare(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 人设对比\n\n❌ ' + String((report && report.error) || '没有结果')
  const lines = ['# 人设对比 · 距离 ' + String(report.distance), '']
  for (const [trait, value] of Object.entries(report.byTrait)) lines.push('- ' + trait + '：' + (value > 0 ? '+' : '') + String(value))
  lines.push('')
  lines.push('- 左：' + Object.entries(report.patches.left).map(([stem, id]) => stem + '→' + id).join(' · '))
  lines.push('- 右：' + Object.entries(report.patches.right).map(([stem, id]) => stem + '→' + id).join(' · '))
  lines.push('')
  lines.push('> ' + String(report.note || ''))
  return lines.join('\n')
}

/** Sanity: every persona must stay inside 0..1 and derive a full patch set. */
export function validatePersonas() {
  const problems = []
  for (const persona of Object.values(PERSONAS)) {
    for (const trait of TRAITS) {
      const value = Number(persona.traits[trait])
      if (!Number.isFinite(value) || value < 0 || value > 1) problems.push(persona.id + '.' + trait + ' 越界')
    }
    const patches = patchesForTraits(persona.traits)
    if (Object.keys(patches).length < 5) problems.push(persona.id + ' 推导出的音色不足 5 条轨')
  }
  return { ok: problems.length === 0, problems, count: PERSONA_IDS.length, patches: listPatches().length }
}

/**
 * Adjust a persona's register shift so the melody stays inside a measured voice range.
 * @param {object} persona
 * @param {{profile?:{melodyRange?:number[]}, pitch?:{medianNote?:string}}} voice
 */
export function fitPersonaToVoice(personaOrId, voice) {
  const persona = typeof personaOrId === 'string' ? PERSONAS[personaOrId] : personaOrId
  if (persona === null || persona === undefined || persona.traits === undefined) return { ok: false, error: '未知人设：' + String(personaOrId) }
  const range = voice !== null && voice !== undefined && voice.profile !== undefined && Array.isArray(voice.profile.melodyRange)
    ? voice.profile.melodyRange
    : null
  if (range === null) return { ok: false, error: '没有声纹画像：先跑一次 voice 分析。' }
  const low = Number(range[0])
  const high = Number(range[1])
  const shift = Number(persona.register) || 0
  const warnings = []
  // The persona shift applies to a default melody band around C4; keep the result inside the measured range.
  const DEFAULT_LOW = 60
  const DEFAULT_HIGH = 79
  let adjusted = shift
  const bandWidth = DEFAULT_HIGH - DEFAULT_LOW
  const rangeWidth = high - low
  if (bandWidth > rangeWidth) {
    // The persona's working band is wider than the voice: centre it instead of picking a side.
    adjusted = Math.round((low + high) / 2 - (DEFAULT_LOW + DEFAULT_HIGH) / 2)
    warnings.push({ ruleId: 'persona/register-fit', severity: 'info', message: persona.label + '：人设基准带（' + String(bandWidth) + ' 半音）比实测音域（' + String(rangeWidth) + ' 半音）宽，偏移只能折中到 ' + String(adjusted) })
    return {
      ok: true, persona: persona.id, originalShift: shift, shift: adjusted, clamp: true,
      voiceRange: [low, high], voiceRangeLabel: range.join('–'),
      centerHzHint: Math.round(440 * Math.pow(2, (((low + high) / 2) - 69) / 12)),
      warnings,
      note: '人设与声纹的音域宽度不匹配：这里只做折中，不假装能同时满足。',
    }
  }
  if (DEFAULT_LOW + adjusted < low) {
    adjusted = low - DEFAULT_LOW
    warnings.push({ ruleId: 'persona/register-fit', severity: 'info', message: persona.label + '：音域偏移 ' + String(shift) + ' 会让旋律低于实测低音，已收紧到 ' + String(adjusted) + ' 个半音' })
  }
  if (DEFAULT_HIGH + adjusted > high) {
    adjusted = high - DEFAULT_HIGH
    warnings.push({ ruleId: 'persona/register-fit', severity: 'info', message: persona.label + '：音域偏移 ' + String(shift) + ' 会让旋律高于实测高音，已收紧到 ' + String(adjusted) + ' 个半音' })
  }
  const center = (low + high) / 2
  return {
    ok: true,
    persona: persona.id,
    originalShift: shift,
    shift: adjusted,
    clamp: adjusted !== shift,
    voiceRange: [low, high],
    voiceRangeLabel: range.map((value) => value).join('–'),
    centerHzHint: Math.round(440 * Math.pow(2, (center - 69) / 12)),
    warnings,
    note: '人设的音域偏移按实测音域收紧：旋律以 C4–G5 为基准带，避免把人设"演"到唱不了的地方。',
  }
}

export function renderPersonaFit(fit) {
  if (fit === null || fit === undefined || fit.ok !== true) return '# 人设 ↔ 声纹\n\n❌ ' + String((fit && fit.error) || '没有结果')
  const lines = ['# 人设 ↔ 声纹 · ' + String(fit.persona), '',
    '- 实测音域 ' + String(fit.voiceRange[0]) + '–' + String(fit.voiceRange[1]) + '（中间音 ≈ ' + String(fit.centerHzHint) + ' Hz）',
    '- 人设想要的偏移 ' + (fit.originalShift > 0 ? '+' : '') + String(fit.originalShift) + ' → 实际用 ' + (fit.shift > 0 ? '+' : '') + String(fit.shift) + (fit.clamp ? '（已收紧）' : '（可接受）')]
  for (const warning of fit.warnings || []) lines.push('- ' + warning.message)
  lines.push('', '> ' + String(fit.note || ''))
  return lines.join('\n')
}
