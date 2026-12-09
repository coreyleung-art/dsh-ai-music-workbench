// 年代库（eras）：录音与编配的时代特征。"80 年代"不只是音色，是磁带、门限混响和编配习惯。
// 这些字段会同时喂给：母带（噪声/饱和）、音色（乐器）、编配（层数/律动）、提示词（年代标签）。

export const ERA_FIELDS = ['recording', 'instruments', 'drums', 'arrangement', 'tempoBand', 'lyricThemes']

const era = (input) => ({
  bpmBand: input.tempoBand,
  promptTags: [],
  avoid: [],
  ...input,
})

export const ERAS = {
  '1950s': era({
    id: '1950s', label: '1950 年代', range: [1950, 1959],
    recording: { tape: 0.9, hiss: 0.5, brickwall: 0, gatedReverb: 0, dry: 0.25, saturation: 0.55, mono: true },
    instruments: ['upright bass', 'brushed drums', 'piano', 'big band horns'],
    drums: { feel: 'swing8', ghostNotes: 0.3, ride: 'dominant' },
    arrangement: { layers: 3, harmony: 'I–vi–ii–V', horns: 'section' },
    tempoBand: [90, 160],
    lyricThemes: ['爱情', '舞会', '远行', '思念'],
    promptTags: ['1950s', 'mono', 'tape hiss', 'big band', 'crooner vocal'],
    avoid: ['808', 'synth pad', 'gated reverb', 'auto-tune'],
  }),
  '1960s': era({
    id: '1960s', label: '1960 年代', range: [1960, 1969],
    recording: { tape: 0.8, hiss: 0.35, brickwall: 0, gatedReverb: 0.05, dry: 0.2, saturation: 0.5, mono: false },
    instruments: ['electric guitar', 'bass guitar', 'organ', 'tambourine'],
    drums: { feel: 'motown', ghostNotes: 0.4, ride: 'mixed' },
    arrangement: { layers: 4, harmony: 'I–IV–V、Modal', horns: 'section' },
    tempoBand: [100, 150],
    lyricThemes: ['青春', '自由', '社会变化', '爱情'],
    promptTags: ['1960s', 'motown', 'vintage organ', 'live band'],
    avoid: ['808', 'digital synth', 'auto-tune'],
  }),
  '1970s': era({
    id: '1970s', label: '1970 年代', range: [1970, 1979],
    recording: { tape: 0.75, hiss: 0.3, brickwall: 0, gatedReverb: 0.1, dry: 0.2, saturation: 0.55, mono: false },
    instruments: ['electric piano', 'clavinet', 'synthesizer', 'funk guitar'],
    drums: { feel: 'funk16', ghostNotes: 0.55, ride: 'hihat' },
    arrangement: { layers: 5, harmony: 'vamp、I7–IV7', horns: 'section' },
    tempoBand: [90, 130],
    lyricThemes: ['自我', '城市', '反叛', '享乐'],
    promptTags: ['1970s', 'analog synth', 'funk', 'live drums', 'warm bass'],
    avoid: ['trap', 'brickwall loudness'],
  }),
  '1980s': era({
    id: '1980s', label: '1980 年代', range: [1980, 1989],
    recording: { tape: 0.55, hiss: 0.2, brickwall: 0, gatedReverb: 0.9, dry: 0.1, saturation: 0.4, mono: false },
    instruments: ['analog polysynth', 'gated snare', 'chorus guitar', 'drum machine'],
    drums: { feel: 'pop', ghostNotes: 0.1, ride: 'hihat' },
    arrangement: { layers: 5, harmony: 'IV–V–iii–vi、大七和弦', horns: 'synth-brass' },
    tempoBand: [96, 128],
    lyricThemes: ['都市夜', '梦想', '霓虹', '离别'],
    promptTags: ['1980s', 'gated reverb', 'analog synth', 'chorus guitar', 'drum machine'],
    avoid: ['trap hats', 'post-2010 sub bass'],
  }),
  '1990s': era({
    id: '1990s', label: '1990 年代', range: [1990, 1999],
    recording: { tape: 0.35, hiss: 0.12, brickwall: 0.1, gatedReverb: 0.2, dry: 0.3, saturation: 0.3, mono: false },
    instruments: ['distorted guitar', 'sampler', 'turntable', 'digital piano'],
    drums: { feel: 'boomBap', ghostNotes: 0.5, ride: 'hihat' },
    arrangement: { layers: 4, harmony: 'loop + 采样切分', horns: 'sample' },
    tempoBand: [84, 130],
    lyricThemes: ['街头', '成长', '失落', '友情'],
    promptTags: ['1990s', 'boom bap', 'grunge guitar', 'sampled drums'],
    avoid: ['EDM drop', 'modern trap'],
  }),
  '2000s': era({
    id: '2000s', label: '2000 年代', range: [2000, 2009],
    recording: { tape: 0.1, hiss: 0.02, brickwall: 0.75, gatedReverb: 0.15, dry: 0.45, saturation: 0.2, mono: false },
    instruments: ['digital synth', 'programmed drums', 'autotuned vocal', 'strings pad'],
    drums: { feel: 'pop', ghostNotes: 0.15, ride: 'hihat' },
    arrangement: { layers: 5, harmony: 'I–V–vi–IV', horns: 'synth' },
    tempoBand: [90, 130],
    lyricThemes: ['青春', '失恋', '网络', '偶像'],
    promptTags: ['2000s', 'loud master', 'digital synth', 'auto-tune', 'big chorus'],
    avoid: ['vinyl noise', 'mono'],
  }),
  '2010s': era({
    id: '2010s', label: '2010 年代', range: [2010, 2019],
    recording: { tape: 0.05, hiss: 0.01, brickwall: 0.9, gatedReverb: 0.05, dry: 0.55, saturation: 0.15, mono: false },
    instruments: ['sub bass', 'sidechained pad', 'clicky hats', 'vocal chop'],
    drums: { feel: 'edm', ghostNotes: 0.05, ride: 'hihat' },
    arrangement: { layers: 5, harmony: '单和弦 + 变奏', horns: 'synth' },
    tempoBand: [100, 150],
    lyricThemes: ['自我表达', '派对', '异乡', '生长'],
    promptTags: ['2010s', 'EDM', 'sidechain', 'vocal chop', 'loud master'],
    avoid: ['tape hiss', 'live room'],
  }),
  '2020s': era({
    id: '2020s', label: '2020 年代', range: [2020, 2029],
    recording: { tape: 0.15, hiss: 0.03, brickwall: 0.6, gatedReverb: 0.05, dry: 0.5, saturation: 0.25, mono: false },
    instruments: ['808', 'granular texture', 'processed vocal', 'hybrid orchestra'],
    drums: { feel: 'trap', ghostNotes: 0.2, ride: 'hihat' },
    arrangement: { layers: 5, harmony: '单和弦 + 调式交替', horns: 'hybrid' },
    tempoBand: [70, 150],
    lyricThemes: ['孤独', '身份', '短句钩子', '怀旧'],
    promptTags: ['2020s', 'hybrid', '808', 'granular', 'short hook'],
    avoid: ['gated reverb cliché', 'mono'],
  }),
}

export const ERA_IDS = Object.keys(ERAS)

export function findEra(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === '') return null
  if (ERAS[key] !== undefined) return ERAS[key]
  const numeric = Number(key.replace(/s$/, ''))
  if (Number.isFinite(numeric)) {
    for (const entry of Object.values(ERAS)) {
      if (numeric >= entry.range[0] && numeric <= entry.range[1]) return entry
    }
  }
  for (const entry of Object.values(ERAS)) {
    if (entry.label.includes(key)) return entry
  }
  return null
}

/**
 * 风格 × 年代 兼容性：返回 {ok, level, clashes:[{ruleId, what, fix}]}
 * 只判断"技术上互相矛盾"的组合（如 1950s 用 808、2020s 用 mono），不判断审美。
 */
export function eraStyleCompatibility(styleEntry, eraEntry) {
  const clashes = []
  if (styleEntry === null || styleEntry === undefined) return { ok: false, error: '需要风格。' }
  if (eraEntry === null || eraEntry === undefined) return { ok: false, error: '需要年代。' }
  const styleText = (styleEntry.promptTags || []).join(' ').toLowerCase() + ' ' + (styleEntry.groove || '')
  const eraAvoid = (eraEntry.avoid || []).map((entry) => entry.toLowerCase())
  for (const banned of eraAvoid) {
    if (styleText.includes(banned)) {
      clashes.push({
        ruleId: 'era/style-clash',
        what: eraEntry.label + ' 通常不用「' + banned + '」，但风格「' + styleEntry.label + '」带了这个特征',
        fix: '换一个风格，或明确标注这是跨年代实验（anachronism 是有意的）。',
      })
    }
  }
  // 记录工艺上的硬矛盾
  if (eraEntry.recording.mono === true && /stereo|wide|pan/i.test(styleText)) {
    clashes.push({ ruleId: 'era/mono', what: eraEntry.label + ' 是单声道，风格要求宽立体声', fix: '把宽度收掉，或换年代。' })
  }
  const tapeEra = eraEntry.recording.tape >= 0.5
  if (tapeEra && /brickwall|loud master|sidechain/i.test(styleText)) {
    clashes.push({ ruleId: 'era/tape-vs-brickwall', what: eraEntry.label + ' 是磁带时代，风格要求现代响度墙', fix: '降低响度、加饱和度，或换年代。' })
  }
  const modern = eraEntry.recording.brickwall >= 0.6
  if (modern && /tape hiss|vinyl noise|mono/i.test(styleText)) {
    clashes.push({ ruleId: 'era/modern-vs-tape', what: eraEntry.label + ' 是现代数字制作，风格要求磁带噪声', fix: '要么接受"复古滤镜"，要么换年代。' })
  }
  const level = clashes.length === 0 ? 'compatible' : clashes.length === 1 ? 'tense' : 'conflicting'
  return {
    ok: true,
    level,
    clashes,
    note: clashes.length === 0 ? '风格与年代不冲突。' : '这些是技术矛盾，不是审美问题；确认是有意为之即可保留。',
  }
}
