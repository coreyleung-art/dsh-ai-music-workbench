// 交互式创作会话：把"哼一段 + 丢几个词 + 被追问几次 + 听两版做确认"收敛成可执行参数。
// 设计原则：随时可跳过、每题说明为什么问、用样本代替形容词、不确定是合法答案、敏感内容不落库。
import { SCALES } from './theory.js'
import { findStyle, STYLES } from './library/styles.js'
import { findEra } from './library/eras.js'
import { IMAGERY_BANKS, clicheCheck } from './library/lyric.js'

export const STAGES = ['intake', 'questioning', 'listening', 'boundary', 'ready']
export const MAX_QUESTIONS = 6
export const MAX_PAIRS = 3
export const PREFERENCE_AXES = ['warmth', 'brightness', 'grit', 'space', 'intimacy']

/** 槽位定义：权重决定"值不值得问"，默认值决定"不问也能开工"。 */
export const SLOTS = {
  mood: { weight: 1.0, default: 'neutral', label: '情绪' },
  tempo: { weight: 0.7, default: 'medium', label: '速度' },
  energy: { weight: 0.9, default: 'medium', label: '能量' },
  era: { weight: 0.6, default: '2020s', label: '年代' },
  genre: { weight: 0.8, default: 'pop', label: '流派' },
  style: { weight: 0.9, default: 'bedroom-pop', label: '风格' },
  persona: { weight: 0.5, default: null, label: '人设' },
  dialect: { weight: 0.4, default: null, label: '方言' },
  language: { weight: 0.6, default: 'zh', label: '语言' },
}

/** 问题库：每题说明为什么问，并标注它主要改善哪个槽位。 */
export const QUESTIONS = [
  {
    id: 'q-mood', slot: 'mood', why: '情绪决定了整首的和声色彩与音色亮度，是最省提问成本的一项。',
    options: [
      { value: 'warm', label: '温暖治愈', traits: { warmth: 0.8, brightness: 0.45 } },
      { value: 'dark', label: '暗黑沉郁', traits: { warmth: 0.35, brightness: 0.3 } },
      { value: 'bright', label: '明亮上扬', traits: { warmth: 0.5, brightness: 0.85 } },
      { value: 'nostalgic', label: '怀旧', traits: { warmth: 0.75, brightness: 0.4, space: 0.65 } },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-energy', slot: 'energy', why: '能量决定编配层数与鼓组密度，比"快慢"更能决定听感。',
    options: [
      { value: 'low', label: '安静（能听见呼吸）', traits: { space: 0.6, grit: 0.1 } },
      { value: 'medium', label: '适中（跟着点头）', traits: { space: 0.4, grit: 0.3 } },
      { value: 'high', label: '强烈（想跳起来）', traits: { space: 0.35, grit: 0.6 } },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-tempo', slot: 'tempo', why: '速度与语言密度必须匹配，否则歌词会挤或空。',
    options: [
      { value: 'slow', label: '慢（60–80 BPM）', traits: {} },
      { value: 'medium', label: '中（90–110 BPM）', traits: {} },
      { value: 'fast', label: '快（120–150 BPM）', traits: {} },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-era', slot: 'era', why: '年代决定录音质感（磁带噪声 / 响度墙 / 门限混响），换年代等于换一层滤镜。',
    options: [
      { value: '1970s', label: '70 年代（磁带、现场感）', traits: { warmth: 0.8 } },
      { value: '1980s', label: '80 年代（门限混响、合成器）', traits: { brightness: 0.7 } },
      { value: '2000s', label: '2000 年代（大响度、数字）', traits: { brightness: 0.65 } },
      { value: '2020s', label: '当下（808、混合编制）', traits: { grit: 0.45 } },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-style', slot: 'style', why: '风格决定音色基线；不同风格即使同一段旋律，听起来也完全不同。',
    options: [
      { value: 'piano-ballad', label: '钢琴叙事', traits: { warmth: 0.8, space: 0.5 } },
      { value: 'city-night-synth', label: '城市夜景合成器', traits: { brightness: 0.75, space: 0.6 } },
      { value: 'industrial-rock', label: '工业摇滚', traits: { grit: 0.9, space: 0.7 } },
      { value: 'minimal-ambient', label: '极简氛围', traits: { space: 1, warmth: 0.7 } },
      { value: 'children-song', label: '儿童歌谣', traits: { brightness: 0.75, warmth: 0.85 } },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-persona', slot: 'persona', why: '人设决定"谁在唱"，会同时影响音域、音色与提示词。',
    options: [
      { value: 'midnight-radio', label: '深夜电台（近距离、暖）', traits: { intimacy: 0.8, warmth: 0.85 } },
      { value: 'neon-android', label: '霓虹仿生人（冷、亮）', traits: { brightness: 0.85, grit: 0.7 } },
      { value: 'guzheng-girl', label: '古筝少女（清亮）', traits: { brightness: 0.7, warmth: 0.55 } },
      { value: 'none', label: '不要特定人设', traits: {} },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-drums', slot: 'energy', why: '有没有鼓，比鼓怎么编更能决定一首歌"属于哪一类"。',
    options: [
      { value: 'none', label: '不要鼓', traits: { space: 0.7 } },
      { value: 'soft', label: '轻鼓（刷子/边击）', traits: { warmth: 0.6 } },
      { value: 'full', label: '完整鼓组', traits: { grit: 0.5 } },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-language', slot: 'language', why: '语言决定字数与韵脚判定方式（中文按十三辙、粤语按九声、英文按音素）。',
    options: [
      { value: 'zh', label: '普通话', traits: {} },
      { value: 'yue', label: '粤语', traits: {} },
      { value: 'en', label: '英语', traits: {} },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-dialect', slot: 'dialect', why: '方言决定音阶与装饰音；国风五声和阿拉伯 Hijaz 不能用同一套旋律规则。',
    options: [
      { value: 'none', label: '不要方言色彩', traits: {} },
      { value: 'chinese-pentatonic', label: '中国五声', traits: {} },
      { value: 'japanese-hirajoshi', label: '和风都节', traits: {} },
      { value: 'arabic-hijaz', label: '阿拉伯 Hijaz', traits: {} },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-genre', slot: 'genre', why: '流派是"作品属于哪一类"，会影响结构与 BPM 带。',
    options: [
      { value: 'pop', label: '流行', traits: {} },
      { value: 'indie-folk', label: '民谣', traits: { warmth: 0.7 } },
      { value: 'hip-hop-trap', label: '说唱/Trap', traits: { grit: 0.7 } },
      { value: 'rnb-soul', label: 'R&B / Soul', traits: { warmth: 0.75 } },
      { value: 'cinematic', label: '影视配乐', traits: { space: 0.9 } },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-vocal', slot: 'language', why: '要不要人声决定了歌词、韵脚、声纹这一整条链路是否启用。',
    options: [
      { value: 'vocal', label: '要人声', traits: {} },
      { value: 'instrumental', label: '纯器乐', traits: {} },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
  {
    id: 'q-length', slot: 'tempo', why: '时长目标会改变段落数；2 分钟和 4 分钟的结构不是同一套。',
    options: [
      { value: 'short', label: '短（约 2 分钟）', traits: {} },
      { value: 'standard', label: '常规（约 3 分钟）', traits: {} },
      { value: 'long', label: '长（4 分钟以上）', traits: {} },
      { value: 'unknown', label: '不确定', traits: {} },
    ],
  },
]

/** 敏感内容筛查规则：只给类型与建议，不回显原文。 */
const SENSITIVE = [
  { id: 'self-harm', pattern: /(自杀|自残|自伤|轻生|割腕|suicide|kill myself)/i, advice: '涉及自伤的内容不会进入生成；如你需要帮助，请联系当地心理援助热线。' },
  { id: 'violence-graphic', pattern: /(肢解|血洗|屠戮|虐杀|dismember|massacre)/i, advice: '极端暴力描写不进入生成；可以改成"压力/冲突"的隐喻。' },
  { id: 'explicit-sex', pattern: /(色情|露骨性描写|porn|explicit sex)/i, advice: '露骨性描写不进入生成；可以改为含蓄的情感描写。' },
  { id: 'hate', pattern: /(种族清洗|灭绝|劣等民族|ethnic cleansing|genocide)/i, advice: '仇恨与群体贬损内容不进入生成。' },
  { id: 'real-person-target', pattern: /(身份证|手机号|家庭住址|开盒|人肉)/i, advice: '他人隐私信息不进入生成，也不会被保存。' },
  { id: 'minors', pattern: /(儿童色情|未成年.*性|csam)/i, advice: '涉未成年人的性内容一律拒绝。' },
]

function nowIso() {
  return new Date().toISOString()
}

function newId() {
  return 'ses-' + Math.random().toString(36).slice(2, 10)
}

/** 建一个空会话。 */
export function createSession(options) {
  const input = options || {}
  const slots = {}
  for (const [key, spec] of Object.entries(SLOTS)) {
    slots[key] = { value: spec.default, confidence: key === 'language' ? 0.35 : 0.15, source: 'default' }
  }
  return {
    id: input.id || newId(),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    stage: 'intake',
    slots,
    answers: [],
    preferences: { warmth: 0.5, brightness: 0.5, grit: 0.3, space: 0.4, intimacy: 0.5 },
    pairs: [],
    imagery: [],
    forbidden: [],
    flags: { sensitivityHits: [], hummingUsed: false },
    log: [{ at: nowIso(), kind: 'start', detail: '会话创建' }],
  }
}

function touch(session, kind, detail) {
  session.updatedAt = nowIso()
  session.log.push({ at: session.updatedAt, kind, detail })
  return session
}

/** 敏感内容筛查：命中只回类型与建议，不保存原文。 */
export function screen(text) {
  const source = String(text || '')
  const hits = []
  for (const rule of SENSITIVE) {
    if (rule.pattern.test(source)) hits.push({ id: rule.id, advice: rule.advice })
  }
  return {
    ok: true,
    blocked: hits.length > 0,
    hits,
    // 明确不回显：调用方拿不到原文匹配片段
    note: hits.length === 0 ? '没有命中需要拦截的内容。' : '命中的内容不会进入生成，也不会被保存。',
  }
}

/** 零散词 → 意象标签 + 主题线索（不写进会话原文，只留标签）。 */
export function keywords(text) {
  const source = String(text || '').toLowerCase()
  if (source.trim() === '') return { ok: false, error: '需要一些词。' }
  const imagery = []
  for (const [bankId, bank] of Object.entries(IMAGERY_BANKS)) {
    const hits = bank.items.filter((item) => source.includes(item.toLowerCase()))
    if (hits.length > 0) imagery.push({ bank: bankId, label: bank.label, hits })
  }
  const cliche = clicheCheck(source)
  return {
    ok: true,
    imagery,
    banks: imagery.map((entry) => entry.bank),
    cliche,
    note: '只保留意象标签，不保存原始词句；写词时用具体意象替代形容词。',
  }
}

/**
 * 哼唱 → 候选旋律：输入音高序列（MIDI 或 Hz），量化到指定音阶。
 * 不保存原始音频；调用方传进来的只是提取后的轮廓。
 */
export function humming(contour, options) {
  const input = options || {}
  const pitches = Array.isArray(contour) ? contour.map(Number).filter((value) => Number.isFinite(value)) : []
  if (pitches.length < 2) return { ok: false, error: '需要至少两个音高。' }
  // 大于 127 的值按 Hz 处理，否则按 MIDI 处理
  const midi = pitches.map((value) => (value > 127 ? Math.round(69 + 12 * Math.log2(value / 440)) : Math.round(value)))
  const scaleId = String(input.scale || 'major')
  const targetSteps = (SCALES[scaleId] || SCALES.major).steps
  const tonic = ((Number(input.tonicPc) || 0) % 12 + 12) % 12

  // 1) 先查哼唱自己更像什么调（大调/自然小调 × 12 主音），低音噪声不参与判断
  const forFit = midi.filter((value) => value >= 42)
  const fitNotes = forFit.length >= 2 ? forFit : midi
  const scaleSteps = (id) => (SCALES[id] || SCALES.major).steps
  let detected = null
  for (const candidate of ['major', 'natural-minor']) {
    const candidateSteps = scaleSteps(candidate)
    for (let candidateTonic = 0; candidateTonic < 12; candidateTonic += 1) {
      let total = 0
      for (const value of fitNotes) {
        let best = 99
        for (const step of candidateSteps) {
          const pc = ((candidateTonic + step) % 12 + 12) % 12
          const distance = Math.abs(((value - pc) % 12 + 12) % 12)
          const wrapped = Math.min(distance, 12 - distance)
          if (wrapped < best) best = wrapped
        }
        total += best
      }
      const error = total / fitNotes.length
      if (detected === null || error < detected.error) detected = { tonicPc: candidateTonic, scaleId: candidate, error }
    }
  }

  // 2) 整体平移到工程调（保留哼唱的音程轮廓，不再逐个音随便吸附）
  let transposeSemitones = 0
  if (detected !== null && detected.error <= 1.2) {
    transposeSemitones = ((tonic - detected.tonicPc) % 12 + 12) % 12
    if (transposeSemitones > 6) transposeSemitones -= 12
  }
  const working = midi.map((value) => value + transposeSemitones)
  const modeMismatch = detected !== null && detected.scaleId !== scaleId

  const pool = []
  const inScale = (value) => targetSteps.includes((((value - tonic) % 12) + 12) % 12)
  const scaleInScale = (value) => targetSteps.includes((((value - tonic) % 12) + 12) % 12)
  void scaleInScale
  for (let value = 30; value <= 96; value += 1) if (inScale(value)) pool.push(value)
  const quantized = working.map((value) => {
    if (inScale(value)) return value
    let best = pool[0]
    for (const candidate of pool) if (Math.abs(candidate - value) < Math.abs(best - value)) best = candidate
    return best
  })
  const error = quantized.reduce((sum, value, index) => sum + Math.abs(value - working[index]), 0) / working.length
  return {
    ok: true,
    contour: midi,
    melody: quantized.map((value, index) => ({ tick: index * 480, midi: value, dur: 480, velocity: 90 })),
    scale: scaleId,
    tonicPc: tonic,
    averageError: Math.round(error * 100) / 100,
    detected: detected === null ? null : { tonicPc: detected.tonicPc, scaleId: detected.scaleId, error: Math.round(detected.error * 100) / 100 },
    transposeSemitones,
    modeMismatch,
    note: '只保留量化后的音高序列；原始录音不在会话里保存。',
  }
}

/** 选下一题：槽位权重 ×（1 − 置信度），跳过已回答过的题。 */
export function nextQuestion(session) {
  if (session === null || session === undefined) return { ok: false, error: '需要会话。' }
  const answered = new Set(session.answers.map((entry) => entry.questionId))
  if (session.answers.length >= MAX_QUESTIONS) {
    return { ok: true, question: null, done: true, reason: '已经问了 ' + MAX_QUESTIONS + ' 题，收口生成。' }
  }
  let best = null
  for (const question of QUESTIONS) {
    if (answered.has(question.id)) continue
    const slot = session.slots[question.slot] || { confidence: 0 }
    const weight = (SLOTS[question.slot] || { weight: 0.5 }).weight
    const gain = weight * (1 - slot.confidence)
    if (best === null || gain > best.gain) best = { question, gain, slot: question.slot }
  }
  if (best === null) return { ok: true, question: null, done: true, reason: '没有更多问题了。' }
  return {
    ok: true,
    question: { id: best.question.id, slot: best.question.slot, why: best.question.why, options: best.question.options },
    expectedGain: Math.round(best.gain * 100) / 100,
    remaining: MAX_QUESTIONS - session.answers.length,
    done: false,
  }
}

function applyTraits(session, traits) {
  for (const [axis, value] of Object.entries(traits || {})) {
    if (PREFERENCE_AXES.includes(axis)) {
      // 偏好向量向选项声明的方向靠拢
      session.preferences[axis] = Math.round(((session.preferences[axis] + value) / 2) * 100) / 100
    }
  }
}

/** 记录回答：更新槽位、置信度、偏好与日志。 */
export function answer(session, questionId, choice) {
  if (session === null || session === undefined) return { ok: false, error: '需要会话。' }
  const question = QUESTIONS.find((entry) => entry.id === String(questionId))
  if (question === undefined) return { ok: false, error: '未知问题：' + String(questionId) }
  const option = question.options.find((entry) => entry.value === String(choice))
  if (option === undefined) return { ok: false, error: '未知选项：' + String(choice) }
  if (session.answers.some((entry) => entry.questionId === question.id)) {
    return { ok: false, error: '这道题已经回答过。' }
  }
  const unknown = option.value === 'unknown'
  const slot = session.slots[question.slot]
  const before = slot.confidence
  if (!unknown) {
    slot.value = option.value
    slot.source = 'stated'
    slot.confidence = Math.min(1, Math.round((before + 0.45) * 100) / 100)
    applyTraits(session, option.traits)
  } else {
    slot.confidence = Math.max(0.05, Math.round((before - 0.05) * 100) / 100)
  }
  session.answers.push({ questionId: question.id, slot: question.slot, choice: option.value, at: nowIso() })
  if (session.stage === 'intake') session.stage = 'questioning'
  touch(session, 'answer', question.slot + ' = ' + option.value + (unknown ? '（不确定）' : ''))
  return {
    ok: true,
    slot: { key: question.slot, value: slot.value, confidence: slot.confidence, before, after: slot.confidence },
    answered: session.answers.length,
    next: nextQuestion(session),
  }
}

/** 冷启动：没有想法时先做这几题。 */
export function coldStart() {
  const ids = ['q-mood', 'q-energy', 'q-era']
  return {
    ok: true,
    questions: QUESTIONS.filter((entry) => ids.includes(entry.id)).map((entry) => ({ id: entry.id, slot: entry.slot, why: entry.why, options: entry.options })),
    note: '三道题就能定位风格族；不想答可以随时跳过。',
  }
}

/** 依据当前状态生成两个差异明确的变体参数（A/B）。 */
export function sample(session) {
  if (session === null || session === undefined) return { ok: false, error: '需要会话。' }
  const prefs = session.preferences
  const bright = prefs.brightness >= 0.5
  const pool = Object.values(STYLES)
  const score = (style) => PREFERENCE_AXES.reduce((sum, axis) => sum + Math.abs((style.traits[axis] || 0) - (prefs[axis] || 0)), 0)
  const ranked = pool.map((style) => ({ style, cost: score(style) })).sort((left, right) => left.cost - right.cost)
  const left = ranked[0].style
  const right = ranked.find((entry) => entry.style.id !== left.id && Math.abs((entry.style.traits.brightness || 0) - (left.traits.brightness || 0)) >= 0.15) || ranked.find((entry) => entry.style.id !== left.id) || ranked[0]
  const round = session.pairs.length + 1
  const trait = (style, axis) => Math.round((Number(style.traits[axis]) || 0) * 100) / 100
  return {
    ok: true,
    round,
    left: { id: left.id, label: left.label, brightness: trait(left, 'brightness'), grit: trait(left, 'grit') },
    right: { id: right.style.id, label: right.style.label, brightness: trait(right.style, 'brightness'), grit: trait(right.style, 'grit') },
    difference: Math.round(Math.abs((Number(left.traits.brightness) || 0) - (Number(right.style.traits.brightness) || 0)) * 100) / 100,
    note: '两个变体只在风格基线上拉开差距；' + (bright ? '你之前偏好偏亮' : '你之前偏好偏暖') + '。',
  }
}

/** 记录成对比较的选择：偏好向量向被选中的一侧移动。 */
export function choose(session, side) {
  if (session === null || session === undefined) return { ok: false, error: '需要会话。' }
  const picked = String(side).toLowerCase()
  if (picked !== 'left' && picked !== 'right' && picked !== 'neither') return { ok: false, error: 'side 只能是 left / right / neither。' }
  const pair = sample(session)
  if (pair.ok !== true) return pair
  if (session.pairs.length >= MAX_PAIRS) {
    return { ok: true, done: true, reason: '已经比较 ' + MAX_PAIRS + ' 轮，进入收口。' }
  }
  const before = Object.assign({}, session.preferences)
  if (picked !== 'neither') {
    const target = picked === 'left' ? pair.left : pair.right
    const style = findStyle(target.id)
    if (style !== null) {
      for (const axis of PREFERENCE_AXES) {
        const value = Number(style.traits[axis]) || 0
        session.preferences[axis] = Math.round((session.preferences[axis] * 0.6 + value * 0.4) * 100) / 100
      }
    }
  }
  session.pairs.push({ round: pair.round, left: pair.left.id, right: pair.right.id, chosen: picked, at: nowIso() })
  session.stage = session.pairs.length >= MAX_PAIRS ? 'boundary' : 'listening'
  touch(session, 'choose', 'round ' + pair.round + ' → ' + picked)
  return {
    ok: true,
    round: pair.round,
    chosen: picked,
    before,
    after: Object.assign({}, session.preferences),
    remaining: MAX_PAIRS - session.pairs.length,
    next: sample(session),
  }
}

/** 边界探测：给一个"更极端"的变体，问能不能接受。 */
export function boundary(session) {
  if (session === null || session === undefined) return { ok: false, error: '需要会话。' }
  const prefs = session.preferences
  const extreme = Object.assign({}, prefs, {
    brightness: Math.min(1, (prefs.brightness || 0.5) + 0.3),
    grit: Math.min(1, (prefs.grit || 0.3) + 0.3),
    space: Math.min(1, (prefs.space || 0.4) + 0.25),
  })
  const pool = Object.values(STYLES)
  const score = (style, vector) => PREFERENCE_AXES.reduce((sum, axis) => sum + Math.abs((style.traits[axis] || 0) - (vector[axis] || 0)), 0)
  const ranked = pool.map((style) => ({ style, cost: score(style, extreme) })).sort((left, right) => left.cost - right.cost)
  return {
    ok: true,
    extreme: { id: ranked[0].style.id, label: ranked[0].style.label, traits: ranked[0].style.traits },
    question: '这个"更极端"的版本（更亮、更粗、更空），你能接受到这里吗？',
    stage: 'boundary',
    note: '边界探测用极端样本快速划出可接受范围，比反复问形容词有效。',
  }
}

/** 收口：输出结构化参数 + 可读复述 + 可直接喂 compose 的参数。 */
export function finalize(session) {
  if (session === null || session === undefined) return { ok: false, error: '需要会话。' }
  const slots = session.slots
  const missing = []
  const resolved = {}
  for (const [key, spec] of Object.entries(SLOTS)) {
    const slot = slots[key]
    const confident = slot.confidence >= 0.4 && slot.value !== null
    resolved[key] = { value: slot.value, confidence: slot.confidence, source: confident ? slot.source : 'default' }
    if (!confident) missing.push(spec.label)
  }
  const style = findStyle(String(slots.style.value))
  const era = findEra(String(slots.era.value))
  const preferences = Object.assign({}, session.preferences)
  const readback = [
    '我理解你要的是：' + (slots.mood.value === 'unknown' ? '情绪还没定' : '情绪偏' + slots.mood.value) + '、' + (slots.energy.value === 'unknown' ? '能量未定' : '能量' + slots.energy.value) + '的一首' + (style === null ? String(slots.style.value) : style.label) + '，' + (era === null ? String(slots.era.value) : era.label) + '的录音质感',
    session.imagery.length === 0 ? '歌词还没有意象线索' : '歌词意象偏向：' + session.imagery.join('、'),
    session.answers.length === 0 ? '你没有回答追问，我用了默认值' : '你回答了 ' + session.answers.length + ' 道追问，' + (session.pairs.length === 0 ? '没有做试听比较' : '做了 ' + session.pairs.length + ' 轮试听比较'),
  ].join('。') + '。'
  session.stage = 'ready'
  touch(session, 'finalize', 'ready')
  return {
    ok: true,
    stage: 'ready',
    resolved,
    missing,
    preferences,
    readback,
    composeArgs: {
      genre: String(slots.genre.value),
      style: style === null ? String(slots.style.value) : style.id,
      era: era === null ? null : era.id,
      persona: slots.persona.value === null || slots.persona.value === 'none' ? null : String(slots.persona.value),
      dialect: slots.dialect.value === null || slots.dialect.value === 'none' ? null : String(slots.dialect.value),
      imagery: session.imagery,
      preferences,
    },
    note: missing.length === 0 ? '所有槽位都有明确来源。' : '有 ' + missing.length + ' 个槽位用了默认值：' + missing.join('、'),
  }
}

export function renderIntake(state) {
  if (state === null || state === undefined) return '# 创作会话\n\n没有结果。'
  if (state.ok !== true) return '# 创作会话\n\n❌ ' + String(state.error || '失败')
  if (state.question !== undefined && state.question !== null) {
    const lines = ['# 下一个问题', '', state.question.why, '']
    for (const option of state.question.options) lines.push('- ' + option.label + '（`' + option.value + '`）')
    lines.push('', '> 随时可以跳过追问，直接收口。')
    return lines.join('\n')
  }
  if (state.readback !== undefined) {
    const lines = ['# 我理解你要的是', '', state.readback, '']
    for (const [key, entry] of Object.entries(state.resolved)) {
      lines.push('- ' + key + '：' + String(entry.value) + '（置信 ' + String(entry.confidence) + '，来源 ' + entry.source + '）')
    }
    lines.push('', '> ' + String(state.note || ''))
    return lines.join('\n')
  }
  if (state.left !== undefined && state.right !== undefined) {
    return ['# 试听比较 · 第 ' + String(state.round) + ' 轮', '', '- A：' + state.left.label + '（亮度 ' + String(state.left.brightness) + ' · 粗粝 ' + String(state.left.grit) + '）', '- B：' + state.right.label + '（亮度 ' + String(state.right.brightness) + ' · 粗粝 ' + String(state.right.grit) + '）', '', '> ' + String(state.note || '')].join('\n')
  }
  if (Array.isArray(state.questions)) {
    const lines = ['# 冷启动', '', state.note, '']
    for (const question of state.questions) lines.push('- ' + question.id + '：' + question.why)
    return lines.join('\n')
  }
  if (state.slots !== undefined) {
    const lines = ['# 会话状态 · ' + String(state.stage), '', '- 已回答 ' + String(state.answers.length) + ' 题 · 试听 ' + String(state.pairs.length) + ' 轮']
    for (const [key, slot] of Object.entries(state.slots)) lines.push('- ' + key + '：' + String(slot.value) + '（置信 ' + String(slot.confidence) + '）')
    return lines.join('\n')
  }
  return '# 创作会话\n\n' + JSON.stringify(state, null, 2)
}
