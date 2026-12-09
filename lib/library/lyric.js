// 词库：风格 / 流派 / 年代 / 结构 / 韵式 / 陈词滥调 / 意象。
// 「词」的每一层都要能落到可校验的数字上：行字数、韵密度、意象密度、韵式。

// ---------- 词风格 ----------
export const LYRIC_STYLES = {
  'narrative-folk': {
    id: 'narrative-folk', label: '叙事民谣', pov: 'first',
    lineChars: [7, 13], rhymeDensity: 0.35, imageryDensity: 0.4, register: 'plain',
    structure: ['verse', 'verse', 'chorus', 'verse'],
    do: ['具体地点与时间（"三月的站台"）', '一个动作推动一句', '让细节承担情绪'],
    avoid: ['抽象名词堆叠', '直接说"我好难过"'],
    imagery: { nature: 0.4, city: 0.2, object: 0.3, body: 0.1, time: 0.3 },
  },
  'imagist': {
    id: 'imagist', label: '意象派', pov: 'third',
    lineChars: [5, 11], rhymeDensity: 0.15, imageryDensity: 0.85, register: 'literary',
    structure: ['verse', 'chorus', 'verse', 'chorus'],
    do: ['一句一个画面', '用通感代替解释', '留白'],
    avoid: ['叙事骨架', '口号'],
    imagery: { nature: 0.6, city: 0.2, object: 0.4, body: 0.3, time: 0.4 },
  },
  'colloquial': {
    id: 'colloquial', label: '口语独白', pov: 'first',
    lineChars: [6, 12], rhymeDensity: 0.2, imageryDensity: 0.25, register: 'casual',
    structure: ['verse', 'pre-chorus', 'chorus', 'verse'],
    do: ['像说话一样断句', '允许不完整句', '用语气词'],
    avoid: ['书面成语', '文言词'],
    imagery: { nature: 0.1, city: 0.5, object: 0.3, body: 0.2, time: 0.2 },
  },
  'classical-chinese': {
    id: 'classical-chinese', label: '古风', pov: 'third',
    lineChars: [5, 9], rhymeDensity: 0.75, imageryDensity: 0.7, register: 'literary',
    structure: ['verse', 'verse', 'chorus', 'verse'],
    do: ['五言/七言节奏', '典故与器物', '对仗'],
    avoid: ['网络流行语', '现代城市名词'],
    imagery: { nature: 0.7, object: 0.6, time: 0.5, body: 0.2, city: 0 },
  },
  'urban-monologue': {
    id: 'urban-monologue', label: '都市独白', pov: 'first',
    lineChars: [6, 12], rhymeDensity: 0.25, imageryDensity: 0.45, register: 'casual',
    structure: ['verse', 'chorus', 'bridge', 'chorus'],
    do: ['夜晚、地铁、屏幕', '自问自答', '短句钩子'],
    avoid: ['田园意象', '古文'],
    imagery: { city: 0.8, object: 0.4, body: 0.2, time: 0.3, nature: 0.1 },
  },
  'anthem': {
    id: 'anthem', label: '口号颂歌', pov: 'first-plural',
    lineChars: [5, 10], rhymeDensity: 0.6, imageryDensity: 0.2, register: 'plain',
    structure: ['verse', 'chorus', 'chorus', 'chorus'],
    do: ['重复句', '共同主语（我们）', '短促动词'],
    avoid: ['长句', '私密细节'],
    imagery: { nature: 0.3, city: 0.3, object: 0.1, body: 0.3, time: 0.2 },
  },
  'love-letter': {
    id: 'love-letter', label: '情书体', pov: 'second',
    lineChars: [6, 12], rhymeDensity: 0.55, imageryDensity: 0.5, register: 'warm',
    structure: ['verse', 'chorus', 'verse', 'chorus'],
    do: ['称呼对方', '具体承诺', '季节与天气'],
    avoid: ['第三人称叙述', '说教'],
    imagery: { nature: 0.4, time: 0.5, body: 0.4, object: 0.3, city: 0.2 },
  },
  'rap-flow': {
    id: 'rap-flow', label: '说唱叙事', pov: 'first',
    lineChars: [9, 16], rhymeDensity: 0.7, imageryDensity: 0.4, register: 'street',
    structure: ['verse', 'hook', 'verse', 'hook'],
    do: ['密集押韵（内韵）', '地名与品牌', '自传体'],
    avoid: ['文言', '空洞口号'],
    imagery: { city: 0.7, body: 0.3, object: 0.4, time: 0.2, nature: 0.1 },
  },
  'children-rhyme': {
    id: 'children-rhyme', label: '童谣', pov: 'third',
    lineChars: [4, 8], rhymeDensity: 0.85, imageryDensity: 0.3, register: 'simple',
    structure: ['verse', 'chorus', 'verse', 'chorus'],
    do: ['短句', '重复', '动物与数字'],
    avoid: ['抽象概念', '成人情感'],
    imagery: { nature: 0.5, object: 0.4, body: 0.2, time: 0.2, city: 0.1 },
  },
  'experimental': {
    id: 'experimental', label: '实验文本', pov: 'mixed',
    lineChars: [3, 14], rhymeDensity: 0.2, imageryDensity: 0.75, register: 'literary',
    structure: ['verse', 'bridge', 'verse', 'outro'],
    do: ['跳接、重复变形', '打破语法', '声音优先于语义'],
    avoid: ['规整韵律', '叙事闭环'],
    imagery: { object: 0.6, body: 0.5, time: 0.6, nature: 0.3, city: 0.3 },
  },
}

export const LYRIC_STYLE_IDS = Object.keys(LYRIC_STYLES)

// ---------- 词流派 ----------
export const LYRIC_GENRES = {
  'love-song': { id: 'love-song', label: '情歌', themes: ['相遇', '失去', '等待'], pov: 'second', structure: ['verse', 'chorus', 'bridge', 'chorus'] },
  'narrative': { id: 'narrative', label: '叙事', themes: ['成长', '迁徙', '事故'], pov: 'first', structure: ['verse', 'verse', 'chorus', 'verse'] },
  'hymn': { id: 'hymn', label: '颂歌', themes: ['赞颂', '集体', '信念'], pov: 'first-plural', structure: ['verse', 'chorus', 'chorus'] },
  'protest': { id: 'protest', label: '抗议', themes: ['不公', '抗争', '团结'], pov: 'first-plural', structure: ['verse', 'chorus', 'verse', 'chorus'] },
  'dance': { id: 'dance', label: '舞曲', themes: ['夜', '身体', '释放'], pov: 'second', structure: ['verse', 'pre-chorus', 'chorus', 'drop'] },
  'children': { id: 'children', label: '儿歌', themes: ['动物', '数字', '日常'], pov: 'third', structure: ['verse', 'chorus', 'verse', 'chorus'] },
  'rap': { id: 'rap', label: '说唱', themes: ['自我', '街头', '拼搏'], pov: 'first', structure: ['verse', 'hook', 'verse', 'hook'] },
  'experimental': { id: 'experimental', label: '实验', themes: ['碎片', '时间', '梦境'], pov: 'mixed', structure: ['verse', 'bridge', 'outro'] },
}

export const LYRIC_GENRE_IDS = Object.keys(LYRIC_GENRES)

// ---------- 词年代 ----------
export const LYRIC_ERAS = {
  'hk-80s': { id: 'hk-80s', label: '港乐 1980s', lineChars: [7, 11], rhymeDensity: 0.7, register: 'literary', themes: ['离愁', '都市', '命运'], notes: '粤语九声对旋律极敏感，倒字是硬错误。' },
  'campus-90s': { id: 'campus-90s', label: '校园民谣 1990s', lineChars: [6, 12], rhymeDensity: 0.4, register: 'plain', themes: ['毕业', '同桌', '夏天'], notes: '具体校园细节优先于抒情。' },
  'web-2000s': { id: 'web-2000s', label: '网络歌曲 2000s', lineChars: [5, 10], rhymeDensity: 0.8, register: 'casual', themes: ['失恋', '手机', '打工'], notes: '钩子重复度高，副歌第一句就是记忆点。' },
  'edm-2010s': { id: 'edm-2010s', label: '电子抒情 2010s', lineChars: [4, 9], rhymeDensity: 0.5, register: 'plain', themes: ['自我', '远方', '燃烧'], notes: '短句 + 英文切入是常态。' },
  'short-video-2020s': { id: 'short-video-2020s', label: '短视频 2020s', lineChars: [4, 8], rhymeDensity: 0.75, register: 'casual', themes: ['情绪切片', '共鸣', '怀旧'], notes: '前 15 秒必须有钩子，第一句决定留存。' },
  'spoken-word': { id: 'spoken-word', label: '口语诗', lineChars: [8, 16], rhymeDensity: 0.15, register: 'literary', themes: ['身份', '城市', '记忆'], notes: '节奏靠停顿，不靠韵脚。' },
}

export const LYRIC_ERA_IDS = Object.keys(LYRIC_ERAS)

// ---------- 叙事结构 ----------
export const FORMS = {
  'verse-chorus': { id: 'verse-chorus', label: '主歌–副歌', sections: ['verse', 'chorus', 'verse', 'chorus', 'bridge', 'chorus'], note: '最常见；副歌第一句必须是钩子。' },
  aaba: { id: 'aaba', label: 'AABA', sections: ['verse', 'verse', 'bridge', 'verse'], note: '老派但不老；靠旋律记忆点撑。' },
  'story-arc': { id: 'story-arc', label: '故事弧', sections: ['verse', 'verse', 'chorus', 'verse', 'outro'], note: '时间推进，副歌是转折点。' },
  'list-song': { id: 'list-song', label: '列举体', sections: ['verse', 'verse', 'verse'], note: '同一句式重复，靠内容递进。' },
  'call-response': { id: 'call-response', label: '呼应体', sections: ['verse', 'chorus', 'verse', 'chorus'], note: '主歌提问、副歌回答。' },
  'through-composed': { id: 'through-composed', label: '通谱体', sections: ['a', 'b', 'c', 'd'], note: '不重复；风险高，靠叙事或情绪撑。' },
}

export const FORM_IDS = Object.keys(FORMS)

// ---------- 韵式 ----------
export const RHYME_SCHEMES = {
  AABB: { id: 'AABB', label: '对句韵', pattern: 'AABB', note: '最易记，适合口号与童谣。' },
  ABAB: { id: 'ABAB', label: '交叉韵', pattern: 'ABAB', note: '叙事常用，弱化重复感。' },
  ABBA: { id: 'ABBA', label: '抱韵', pattern: 'ABBA', note: '收束感强，适合段落结尾。' },
  AAAA: { id: 'AAAA', label: '全韵', pattern: 'AAAA', note: '密度高，容易腻；短段可用。' },
  free: { id: 'free', label: '自由韵', pattern: '', note: '不押韵，靠节奏与意象。' },
}

export const RHYME_SCHEME_IDS = Object.keys(RHYME_SCHEMES)

// ---------- 陈词滥调（AI 写作雷区） ----------
export const CLICHES = [
  '璀璨', '永恒', '灵魂深处', '心之所向', '岁月静好', '星辰大海', '不负韶华',
  '温柔以待', '人间值得', '治愈', '光年', '深渊', '呼吸之间', '万丈光芒',
  '无与伦比', '淋漓尽致', '刻骨铭心', '惊天动地', '感天动地', '泪流满面',
  '心碎一地', '爱而不得', '命中注定', '一眼万年', '此生不换', '至死不渝',
  'epic', 'ethereal', 'haunting', 'soaring', 'cinematic vibes', 'anthemic',
  'shimmering', 'cascading', 'neon-lit soul', 'heart on fire',
]

/** 检测陈词滥调：返回命中项与按密度的评级。 */
export function clicheCheck(text) {
  const source = String(text || '')
  const hits = []
  for (const word of CLICHES) {
    if (source.includes(word)) hits.push(word)
    else if (word.length > 4 && new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(source)) hits.push(word)
  }
  const words = source.split(/\s+/).filter(Boolean).length
  const density = words === 0 ? 0 : hits.length / words
  const level = hits.length === 0 ? 'clean' : density > 0.08 ? 'heavy' : hits.length > 3 ? 'noticeable' : 'mild'
  return {
    ok: true,
    hits: Array.from(new Set(hits)),
    count: new Set(hits).size,
    level,
    note: level === 'clean' ? '没有命中常见陈词滥调。' : '这些词在 AI 文本里高频出现，换一个具体意象通常更好。',
  }
}

// ---------- 意象库 ----------
export const IMAGERY_BANKS = {
  city: { id: 'city', label: '都市', items: ['霓虹', '地铁', '天台', '便利店', '红绿灯', '电梯', '玻璃幕墙', '出租车', '便利店灯', '手机屏幕'] },
  nature: { id: 'nature', label: '自然', items: ['潮汐', '麦田', '苔藓', '雪线', '雷暴', '芦苇', '霜', '海雾', '荒原', '星群'] },
  object: { id: 'object', label: '器物', items: ['旧磁带', '锈钥匙', '玻璃杯', '铁皮盒', '手写票根', '铜铃', '缝衣针', '胶片', '收音机', '信封'] },
  body: { id: 'body', label: '身体', items: ['指纹', '脊椎', '喉咙', '掌纹', '脉搏', '锁骨', '睫毛', '膝盖', '体温', '耳鸣'] },
  time: { id: 'time', label: '时间', items: ['黄昏', '凌晨四点', '季末', '闰年', '最后一班', '倒计时', '旧照片', '初雪', '毕业季', '隔夜'] },
}

export const IMAGERY_IDS = Object.keys(IMAGERY_BANKS)

/** 给某个词风格挑意象：按权重排序，权重为 0 的库不出。 */
export function imageryFor(styleId, limit) {
  const entry = LYRIC_STYLES[String(styleId || '')]
  if (entry === undefined) return { ok: false, error: '未知词风格：' + String(styleId) }
  const ranked = Object.entries(entry.imagery)
    .filter(([, weight]) => weight > 0)
    .sort((left, right) => right[1] - left[1])
    .map(([bank, weight]) => ({
      bank,
      label: IMAGERY_BANKS[bank] === undefined ? bank : IMAGERY_BANKS[bank].label,
      weight,
      items: IMAGERY_BANKS[bank] === undefined ? [] : IMAGERY_BANKS[bank].items.slice(0, Number(limit) || 5),
    }))
  return { ok: true, style: entry.id, banks: ranked }
}

/** 词风格 + 词年代 的合并建议（两者冲突时以风格为准并提示）。 */
export function lyricProfile(styleId, eraId) {
  const style = LYRIC_STYLES[String(styleId || '')]
  if (style === undefined) return { ok: false, error: '未知词风格：' + String(styleId) }
  const era = LYRIC_ERAS[String(eraId || '')] || null
  const warnings = []
  if (era !== null) {
    const overlap = era.lineChars[1] < style.lineChars[0] || era.lineChars[0] > style.lineChars[1]
    if (overlap) {
      warnings.push({ ruleId: 'lyric/era-line-width', message: era.label + ' 的行长（' + era.lineChars.join('–') + ' 字）与风格「' + style.label + '」（' + style.lineChars.join('–') + ' 字）不重叠，取交集会很难写' })
    }
  }
  return {
    ok: true,
    style: style.id,
    era: era === null ? null : era.id,
    form: style.structure,
    rhymeScheme: style.rhymeDensity >= 0.7 ? 'AABB' : style.rhymeDensity >= 0.4 ? 'ABAB' : 'free',
    lineChars: style.lineChars,
    rhymeDensity: style.rhymeDensity,
    imageryDensity: style.imageryDensity,
    pov: style.pov,
    register: style.register,
    do: style.do,
    avoid: style.avoid.concat(era === null ? [] : [era.notes]),
    imagery: imageryFor(style.id, 4).banks,
    warnings,
  }
}
