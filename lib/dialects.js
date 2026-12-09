// Musical dialects: idiom-level bundles of scale, chord pool, rhythm, ornaments and prompt vocabulary.
import { buildExtendedDialects } from './dialects-extra.js'
// These are prompting/arrangement approximations, not ethnomusicological authorities.

export const DIALECTS = [
  {
    id: 'chinese-pentatonic',
    patches: { chords: 'pad-warm', melody: 'lead-dizi', bass: 'bass-sine', counter: 'pluck-guzheng', drums: 'kit-roomy' },
    label: '中国风五声',
    family: 'east-asian',
    scale: 'pentatonic-major',
    bpm: [70, 110],
    feel: 'pentatonic',
    chords: [{ offset: 0, quality: 'maj' }, { offset: 9, quality: 'min' }, { offset: 5, quality: 'maj' }, { offset: 7, quality: 'maj' }],
    chordLabels: ['I', 'vi', 'IV', 'V'],
    progressions: [[0, 2, 1, 2], [0, 1, 2, 0], [0, 2, 0, 1]],
    rhythm: { kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [] },
    bass: [[0, 2], [2, 2]],
    ornaments: ['grace', 'none'],
    instruments: ['guzheng', 'dizi flute', 'erhu', 'pipa', 'chinese floor tom'],
    promptTags: ['Chinese pentatonic', 'guzheng', 'dizi', 'erhu', 'restrained ornamentation'],
    avoid: ['blues inflections', '12-bar form', 'power chords'],
    lyricNote: '中文歌词最贴合；句尾落在宫音（主）或徵音（属）上最稳。',
    theoryNote: '五声音阶没有半音冲突，和弦叠置自由；避免把 4/7 级当主音长留。',
  },
  {
    id: 'japanese-hirajoshi',
    patches: { chords: 'pad-dark', melody: 'lead-shakuhachi', bass: 'bass-sine', counter: 'pluck-koto', drums: 'kit-roomy' },
    label: '和风都节',
    family: 'east-asian',
    scale: 'hirajoshi',
    bpm: [60, 96],
    feel: 'wa',
    chords: [{ offset: 0, quality: 'min' }, { offset: 8, quality: 'maj' }, { offset: 10, quality: 'maj' }, { offset: 5, quality: 'min' }],
    chordLabels: ['i', 'bVI', 'bVII', 'iv'],
    progressions: [[0, 1, 2, 1], [0, 2, 0, 1]],
    rhythm: { kick: [0], snare: [2], hat: 'none', accent: [] },
    bass: [[0, 4]],
    ornaments: ['grace', 'grace'],
    instruments: ['koto', 'shakuhachi', 'taiko', 'shamisen'],
    promptTags: ['Japanese hirajoshi', 'koto', 'shakuhachi', 'taiko', 'sparse', 'ma'],
    avoid: ['western cadence', 'busy drums', 'funk bass'],
    lyricNote: '日语或纯器乐；英文歌词容易压过音阶的漂浮感。',
    theoryNote: '都节的半音位置在 2–3 与 7–8 级之间，不要按西方和声解决这些音。',
  },
  {
    id: 'japanese-ryukyu',
    patches: { chords: 'pad-warm', melody: 'pluck-koto', bass: 'bass-finger', counter: 'pluck-koto', drums: 'kit-tight' },
    label: '琉球音阶',
    family: 'east-asian',
    scale: 'yo',
    bpm: [70, 110],
    feel: 'ryukyu',
    chords: [{ offset: 0, quality: 'maj' }, { offset: 7, quality: 'maj' }, { offset: 5, quality: 'maj' }, { offset: 9, quality: 'min' }],
    chordLabels: ['I', 'V', 'IV', 'vi'],
    progressions: [[0, 1, 2, 1], [0, 3, 2, 1]],
    rhythm: { kick: [0, 2], snare: [1, 3], hat: 'eighths', accent: [] },
    bass: [[0, 2], [2, 2]],
    ornaments: ['none', 'grace'],
    instruments: ['sanshin', 'taiko', 'hand claps', 'shime-daiko'],
    promptTags: ['Ryukyu scale', 'sanshin', 'island folk', 'hand claps'],
    avoid: ['minor pentatonic', 'distortion'],
    lyricNote: '短句、重复句尾，适合呼应式合唱。',
    theoryNote: '琉球音阶是大调五声去掉 4 级，主—属关系比功能和声更松。',
  },
  {
    id: 'blues-shuffle',
    patches: { chords: 'pad-dark', melody: 'lead-flute', bass: 'bass-picked', counter: 'pluck-wood', drums: 'kit-tight' },
    label: '蓝调 shuffle',
    family: 'african-american',
    scale: 'blues',
    bpm: [70, 120],
    feel: 'shuffle',
    chords: [{ offset: 0, quality: '7' }, { offset: 5, quality: '7' }, { offset: 7, quality: '7' }, { offset: 9, quality: 'min7' }],
    chordLabels: ['I7', 'IV7', 'V7', 'vi7'],
    progressions: [[0, 1, 0, 2], [0, 1, 0, 0], [0, 2, 1, 0]],
    rhythm: { kick: [0, 2], snare: [1, 3], hat: 'swing8', accent: [] },
    bass: [[0, 1.5], [1.5, 1], [3, 1]],
    ornaments: ['bend', 'grace'],
    instruments: ['electric guitar', 'harmonica', 'upright bass', 'shuffled drums', 'hammond organ'],
    promptTags: ['blues shuffle', '12-bar feel', 'slide guitar', 'harmonica', 'swing eighths'],
    avoid: ['four-on-the-floor', 'quantized hats', 'orchestral pads'],
    lyricNote: 'AAB 三句式最经典：第一句提问，第二句重复，第三句回答。',
    theoryNote: '属七和弦当主和弦用；蓝调音（b3/b5/b7）与和弦大三度同时存在是有意的摩擦。',
  },
  {
    id: 'gospel-soul',
    patches: { chords: 'pad-warm', melody: 'lead-flute', bass: 'bass-finger', counter: 'pad-glass', drums: 'kit-roomy' },
    label: '福音 / Soul',
    family: 'african-american',
    scale: 'major',
    bpm: [66, 96],
    feel: 'gospel',
    chords: [{ offset: 2, quality: 'min7' }, { offset: 7, quality: '7' }, { offset: 0, quality: 'maj' }, { offset: 9, quality: 'min7' }],
    chordLabels: ['ii7', 'V7', 'I', 'vi7'],
    progressions: [[0, 1, 2, 2], [2, 3, 0, 1], [0, 1, 3, 1]],
    rhythm: { kick: [0, 2.5], snare: [1, 3], hat: 'eighths', accent: [] },
    bass: [[0, 1.5], [1.5, 1], [3, 1]],
    ornaments: ['run', 'grace'],
    instruments: ['hammond organ', 'gospel choir', 'electric piano', 'live drums'],
    promptTags: ['gospel soul', 'hammond organ', 'choir stacks', 'ii-V-I', 'tritone substitution'],
    avoid: ['lo-fi', 'minimal arrangement'],
    lyricNote: '副歌用短句叠唱（call and response），桥段常半音上行转调。',
    theoryNote: 'ii–V–I 与三全音替代是骨架；结尾常升半音转调。',
  },
  {
    id: 'flamenco',
    patches: { chords: 'pluck-wood', melody: 'lead-flute', bass: 'bass-picked', counter: 'pluck-wood', drums: 'kit-tight' },
    label: '弗拉门戈',
    family: 'iberian',
    scale: 'phrygian-dominant',
    bpm: [90, 140],
    feel: 'flamenco',
    chords: [{ offset: 0, quality: 'min' }, { offset: 10, quality: 'maj' }, { offset: 8, quality: 'maj' }, { offset: 7, quality: 'maj' }],
    chordLabels: ['i', 'bVII', 'bVI', 'V'],
    progressions: [[0, 1, 2, 3], [0, 3, 0, 3], [0, 2, 1, 3]],
    rhythm: { kick: [0, 1.5, 3], snare: [2], hat: 'sixteenths', accent: [0, 1.5, 2.5, 3.5] },
    bass: [[0, 1], [1, 1], [2.5, 0.5]],
    ornaments: ['tremolo', 'grace'],
    instruments: ['spanish guitar', 'cajon', 'palmas', 'cante voice'],
    promptTags: ['flamenco', 'phrygian dominant', 'rasgueado', 'cajon', 'palmas'],
    avoid: ['major cadence', 'synthesizers', 'english pop vocal'],
    lyricNote: '西语短句，句尾拖长；cante 的装饰音比歌词本身更重要。',
    theoryNote: '安达卢西亚终止 i–bVII–bVI–V 是核心；V 为大三和弦，提供调式内的导音拉力。',
  },
  {
    id: 'arabic-hijaz',
    patches: { chords: 'pad-dark', melody: 'lead-dizi', bass: 'bass-sine', counter: 'pluck-wood', drums: 'kit-roomy' },
    label: '阿拉伯 Hijaz',
    family: 'maqam',
    scale: 'hijaz',
    bpm: [80, 130],
    feel: 'maqam',
    chords: [{ offset: 0, quality: 'min' }, { offset: 1, quality: 'maj' }, { offset: 5, quality: 'maj' }, { offset: 7, quality: 'maj' }],
    chordLabels: ['i', 'bII', 'iv', 'v'],
    progressions: [[0, 1, 0, 2], [0, 3, 1, 0]],
    rhythm: { kick: [0, 2.5], snare: [1, 3], hat: 'sixteenths', accent: [0, 2.5] },
    bass: [[0, 2], [2, 1], [3, 1]],
    ornaments: ['grace', 'bend'],
    instruments: ['oud', 'qanun', 'darbuka', 'ney flute'],
    promptTags: ['maqam hijaz', 'oud', 'qanun', 'darbuka', 'ornamented melody'],
    avoid: ['functional harmony', 'four-chord pop loop'],
    lyricNote: '长音加装饰音型；避免写成均分的流行句式。',
    theoryNote: 'bII 是 Hijaz 的特征音级；四分音（中立三度）无法在 12-TET 表示，这里用近似音高，需人耳修正。',
  },
  {
    id: 'latin-clave',
    patches: { chords: 'pluck-wood', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-tight' },
    label: '拉丁（Clave）',
    family: 'latin',
    scale: 'natural-minor',
    bpm: [90, 130],
    feel: 'clave',
    chords: [{ offset: 0, quality: 'min' }, { offset: 5, quality: 'min' }, { offset: 7, quality: '7' }, { offset: 3, quality: 'maj' }],
    chordLabels: ['i', 'iv', 'V7', 'bIII'],
    progressions: [[0, 1, 2, 2], [0, 3, 1, 2], [0, 2, 1, 0]],
    rhythm: { kick: [0, 2], snare: [1, 3], hat: 'clave32', accent: [0, 1.5, 3] },
    bass: [[0, 1.5], [1.5, 1], [3, 1]],
    ornaments: ['montuno', 'none'],
    instruments: ['congas', 'timbales', 'piano montuno', 'tres guitar', 'bongos'],
    promptTags: ['son clave', 'montuno piano', 'congas', 'timbales', 'tresillo'],
    avoid: ['straight rock beat', 'power chords'],
    lyricNote: '西语或英语皆可；副歌句子短，留出打击乐空间。',
    theoryNote: '3-2 clave 的重音决定贝斯与钢琴切分；和声以 i–iv–V 为骨架，bIII 常用于桥段。',
  },
  {
    id: 'celtic-dorian',
    patches: { chords: 'pad-warm', melody: 'lead-dizi', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-roomy' },
    label: '凯尔特 Dorian',
    family: 'celtic',
    scale: 'dorian',
    bpm: [96, 150],
    feel: 'jig',
    chords: [{ offset: 0, quality: 'min' }, { offset: 7, quality: 'maj' }, { offset: 10, quality: 'maj' }, { offset: 5, quality: 'min' }],
    chordLabels: ['i', 'IV', 'bVII', 'iv'],
    progressions: [[0, 1, 2, 1], [0, 2, 1, 0], [0, 1, 0, 2]],
    rhythm: { kick: [0, 1.5], snare: [1, 2.5], hat: 'jig', accent: [0, 1.5, 3] },
    bass: [[0, 1.5], [1.5, 1], [3, 0.5]],
    ornaments: ['grace', 'none'],
    instruments: ['fiddle', 'tin whistle', 'bodhran', 'uilleann pipes', 'bouzouki'],
    promptTags: ['celtic dorian', 'fiddle', 'tin whistle', 'bodhran', 'jig lilt'],
    avoid: ['blue notes', 'four-on-the-floor'],
    lyricNote: '英语/盖尔语；每句 3+3+2 的律动让咬字自然。',
    theoryNote: 'Dorian 的六度是大六度（不像小调），i–IV–bVII 是凯尔特常见的明亮小调感。',
  },
  {
    id: 'bossa-nova',
    patches: { chords: 'pad-glass', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-tight' },
    label: 'Bossa Nova',
    family: 'latin',
    scale: 'major',
    bpm: [72, 100],
    feel: 'bossa',
    chords: [{ offset: 0, quality: 'maj7' }, { offset: 9, quality: 'min7' }, { offset: 2, quality: 'min7' }, { offset: 7, quality: '7' }],
    chordLabels: ['Imaj7', 'vi7', 'ii7', 'V7'],
    progressions: [[0, 1, 2, 3], [2, 3, 0, 1], [0, 2, 3, 1]],
    rhythm: { kick: [0, 2], snare: [1.5, 2.5], hat: 'sixteenth-light', accent: [0, 1.5, 2, 3] },
    bass: [[0, 1.5], [1.5, 1], [3, 1]],
    ornaments: ['none', 'grace'],
    instruments: ['nylon guitar', 'soft brushes', 'upright bass', 'flute'],
    promptTags: ['bossa nova', 'nylon guitar', 'brushed drums', 'ii-V-I', 'soft swing'],
    avoid: ['loud drums', 'distortion', 'four-on-the-floor'],
    lyricNote: '葡语/英语的轻声演唱，句子短、留白多。',
    theoryNote: '七和弦是常态而非装饰；ii–V–I 与经过减和弦构成和声色彩。',
  },
]

export function findDialect(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === '' || key === 'none' || key === 'auto') return null
  return DIALECTS.find((dialect) => dialect.id === key || dialect.label.toLowerCase() === key) || null
}

export function listDialects() {
  return DIALECTS.map((dialect) => ({
    id: dialect.id,
    label: dialect.label,
    family: dialect.family,
    scale: dialect.scale,
    patches: dialect.patches,
    approximation: dialect.approximation,
    bpm: dialect.bpm,
    chordLabels: dialect.chordLabels,
    instruments: dialect.instruments,
    ornaments: dialect.ornaments,
    promptTags: dialect.promptTags,
    avoid: dialect.avoid,
    lyricNote: dialect.lyricNote,
    theoryNote: dialect.theoryNote,
  }))
}

/** Chord specs (offsets + qualities) for a dialect, relative to a tonic pitch class. */
export function dialectChords(dialect, tonicPc) {
  if (dialect === null || dialect === undefined) return []
  return (dialect.chords || []).map((chord, index) => ({
    index,
    rootPc: ((tonicPc + chord.offset) % 12 + 12) % 12,
    quality: chord.quality,
    label: (dialect.chordLabels || [])[index] || String(index + 1),
    offset: chord.offset,
  }))
}

/** Resolve a section's progression to chord indices, resolving the final section on the tonic. */
export function progressionForSection(dialect, sectionIndex, sectionCount) {
  const lists = (dialect && dialect.progressions) || []
  if (lists.length === 0) return [0]
  const list = lists[Math.abs(sectionIndex) % lists.length]
  if (sectionCount > 0 && sectionIndex === sectionCount - 1) {
    return list.slice(0, -1).concat([0])
  }
  return list
}

export function dialectFamilies() {
  const families = {}
  for (const dialect of DIALECTS) families[dialect.family] = (families[dialect.family] || 0) + 1
  return families
}

// Extended dialects reuse a base template so their chord pools stay coherent.
for (const extra of buildExtendedDialects((id) => DIALECTS.find((entry) => entry.id === id) || null)) {
  if (DIALECTS.every((entry) => entry.id !== extra.id)) DIALECTS.push(extra)
}
