// Curated music-domain data. All values are editable defaults, not measurements.

/** Generation engines and their documented limits. `limitsSource: 'unverified'` means the vendor does not publish the number. */
export const ENGINES = [
  {
    id: 'suno-v5.5',
    label: 'Suno v5.5',
    vendor: 'Suno',
    kind: 'cloud',
    styleMax: 1000,
    lyricsMax: 5000,
    maxDurationSec: 480,
    barTags: true,
    negatives: 4,
    stems: true,
    midiExport: true,
    dialect: 'suno',
    limitsSource: 'documented',
    licensing: '订阅者获得商业使用权，但通常不被视为生成内容的版权所有人；以当期账户条款为准。',
  },
  {
    id: 'suno-v4.5',
    label: 'Suno v4.5',
    vendor: 'Suno',
    kind: 'cloud',
    styleMax: null,
    lyricsMax: null,
    maxDurationSec: 240,
    barTags: false,
    negatives: 2,
    stems: true,
    midiExport: false,
    dialect: 'suno',
    limitsSource: 'unverified',
    licensing: '同上；旧模型可能在授权模型上线后被弃用，重要生成物应尽快下载留档。',
  },
  {
    id: 'udio-v4',
    label: 'Udio v4',
    vendor: 'Udio',
    kind: 'cloud',
    styleMax: null,
    lyricsMax: null,
    maxDurationSec: 600,
    barTags: false,
    negatives: 3,
    stems: true,
    midiExport: false,
    dialect: 'plain',
    limitsSource: 'unverified',
    licensing: '平台转向授权模型后下载与商用范围有变动，交付前需重新核对条款。',
  },
  {
    id: 'ace-step-1.5',
    label: 'ACE-Step 1.5（本地）',
    vendor: 'open source',
    kind: 'local',
    styleMax: null,
    lyricsMax: null,
    maxDurationSec: null,
    barTags: false,
    negatives: 0,
    stems: true,
    midiExport: false,
    dialect: 'plain',
    limitsSource: 'unverified',
    licensing: '模型权重 MIT；生成物的权利取决于你的运行环境与训练数据来源，需自行确认。',
  },
  {
    id: 'stable-audio-open',
    label: 'Stable Audio Open',
    vendor: 'Stability AI',
    kind: 'local',
    styleMax: null,
    lyricsMax: null,
    maxDurationSec: 47,
    barTags: false,
    negatives: 0,
    stems: false,
    midiExport: false,
    dialect: 'plain',
    limitsSource: 'documented',
    licensing: '仅器乐/声音设计；不含人声。适合做 loop 与音效素材。',
  },
  {
    id: 'musicgen',
    label: 'MusicGen',
    vendor: 'Meta',
    kind: 'local',
    styleMax: null,
    lyricsMax: null,
    maxDurationSec: 30,
    barTags: false,
    negatives: 0,
    stems: false,
    midiExport: false,
    dialect: 'plain',
    limitsSource: 'documented',
    licensing: '仅器乐；权重许可随型号不同（部分为 CC-BY-NC），商用前确认。',
  },
]

/** Loudness delivery targets. Streaming platforms normalise on playback; these are the reference masters. */
export const PLATFORMS = [
  { id: 'spotify', label: 'Spotify', integrated: -14, truePeak: -1, modes: { loud: -11, normal: -14, quiet: -19 }, note: '用户端响度归一化；-14 为通用参考。' },
  { id: 'apple-music', label: 'Apple Music', integrated: -16, truePeak: -1, note: 'Sound Check 目标更保守，动态大的曲目上传 -16 更稳。' },
  { id: 'youtube', label: 'YouTube', integrated: -14, truePeak: -1, note: '视频平台统一归一化到 -14。' },
  { id: 'tidal', label: 'TIDAL', integrated: -14, truePeak: -1, note: '' },
  { id: 'amazon', label: 'Amazon Music', integrated: -14, truePeak: -2, note: '真峰上限更严。' },
  { id: 'deezer', label: 'Deezer', integrated: -15, truePeak: -1, note: '' },
  { id: 'podcast', label: '播客（立体声）', integrated: -16, truePeak: -1, note: '单声道常用 -19。' },
]

export const LOUDNESS_SOURCE = '平台公开指引与 2026 汇总表；数值可被插件配置覆盖，不构成交付保证。'

/** Section vocabulary. `lines` is the lyric-line budget per 2 bars. */
export const SECTION_KINDS = {
  intro: { label: 'Intro', energy: 30, lines: 0, instrumental: true },
  verse: { label: 'Verse', energy: 55, lines: 1 },
  'pre-chorus': { label: 'Pre-Chorus', energy: 70, lines: 0.5 },
  chorus: { label: 'Chorus', energy: 90, lines: 1 },
  'post-chorus': { label: 'Post-Chorus', energy: 75, lines: 0.5 },
  hook: { label: 'Hook', energy: 85, lines: 1 },
  bridge: { label: 'Bridge', energy: 45, lines: 1 },
  rap: { label: 'Rap', energy: 80, lines: 1.5 },
  breakdown: { label: 'Breakdown', energy: 28, lines: 0.25, instrumental: true },
  build: { label: 'Build', energy: 65, lines: 0, instrumental: true },
  drop: { label: 'Drop', energy: 95, lines: 0, instrumental: true },
  groove: { label: 'Groove', energy: 60, lines: 0, instrumental: true },
  peak: { label: 'Peak', energy: 92, lines: 0, instrumental: true },
  break: { label: 'Break', energy: 32, lines: 0, instrumental: true },
  solo: { label: 'Solo', energy: 80, lines: 0, instrumental: true },
  'dance-break': { label: 'Dance Break', energy: 85, lines: 0, instrumental: true },
  theme: { label: 'Theme', energy: 55, lines: 0, instrumental: true },
  climax: { label: 'Climax', energy: 95, lines: 0, instrumental: true },
  resolve: { label: 'Resolve', energy: 40, lines: 0, instrumental: true },
  outro: { label: 'Outro', energy: 25, lines: 0, instrumental: true },
}

export const LAYERS = [
  { id: 'drums', label: '鼓组' },
  { id: 'bass', label: '低频' },
  { id: 'keys', label: '键盘/和声器' },
  { id: 'pads', label: 'Pad/氛围' },
  { id: 'guitar', label: '吉他' },
  { id: 'lead', label: '主唱/主奏' },
  { id: 'harmony', label: '和声/叠唱' },
  { id: 'fx', label: '音效/过渡' },
]

export const GENRES = [
  {
    id: 'pop',
    label: '流行 Pop',
    aliases: ['pop', '流行', '流行歌', 'mainstream'],
    bpm: [96, 120], bpmDefault: 104, key: 'C major',
    moods: ['bright', 'anthemic', 'warm'],
    vocal: 'female alto, clear, confident, tight doubles on the chorus',
    instruments: ['punchy modern drums', 'sub bass', 'bright piano', 'plucked synth'],
    mix: ['wide chorus vocals', 'sidechain pads', 'radio-loud master'],
    structure: [['intro', 4], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['bridge', 8], ['chorus', 8], ['outro', 4]],
    syllables: { verse: [7, 10], chorus: [9, 12], default: [6, 12] },
    words: [200, 350],
  },
  {
    id: 'indie-folk',
    label: '独立民谣 Indie folk',
    aliases: ['folk', '民谣', 'indie folk', 'acoustic'],
    bpm: [72, 100], bpmDefault: 86, key: 'G major',
    moods: ['intimate', 'wistful', 'earthy'],
    vocal: 'male tenor, warm, slightly raspy, close-mic intimate delivery',
    instruments: ['fingerpicked acoustic guitar', 'upright bass', 'brushed drums', 'banjo accents'],
    mix: ['room ambience', 'tape warmth', 'vocal forward'],
    structure: [['intro', 4], ['verse', 8], ['chorus', 8], ['verse', 8], ['chorus', 8], ['bridge', 8], ['chorus', 8], ['outro', 4]],
    syllables: { verse: [7, 9], chorus: [9, 11], default: [6, 11] },
    words: [180, 320],
  },
  {
    id: 'hip-hop-trap',
    label: 'Trap',
    aliases: ['trap', '嘻哈', '说唱', 'hip hop', 'hip-hop'],
    bpm: [130, 150], bpmDefault: 140, key: 'F minor',
    moods: ['dark', 'confident', 'moody'],
    vocal: 'male baritone, laid-back flow, ad-libs on the tail of each line',
    instruments: ['808 bass with glide', 'crisp hi-hat rolls', 'dark bell melody', 'sparse kick'],
    mix: ['808 sidechained to kick', 'wide hats', 'vocal upfront with slap delay'],
    structure: [['intro', 4], ['hook', 8], ['verse', 16], ['hook', 8], ['verse', 16], ['hook', 8], ['outro', 4]],
    syllables: { verse: [10, 16], hook: [8, 12], default: [8, 16] },
    words: [160, 500],
    rap: true,
  },
  {
    id: 'boom-bap',
    label: 'Boom bap',
    aliases: ['boom bap', 'boombap', 'old school hip hop'],
    bpm: [85, 95], bpmDefault: 90, key: 'D minor',
    moods: ['nostalgic', 'gritty', 'dusty'],
    vocal: 'male mid register, conversational flow, doubled hooks',
    instruments: ['sampled drum break', 'upright bass loop', 'vinyl crackle', 'jazzy Rhodes'],
    mix: ['vinyl noise', 'punchy transient', 'slightly saturated bus'],
    structure: [['intro', 4], ['verse', 16], ['hook', 8], ['verse', 16], ['hook', 8], ['verse', 16], ['hook', 8], ['outro', 4]],
    syllables: { verse: [9, 14], hook: [7, 11], default: [7, 14] },
    words: [200, 500],
    rap: true,
  },
  {
    id: 'house',
    label: 'House',
    aliases: ['house', '浩室', 'deep house', 'club'],
    bpm: [120, 126], bpmDefault: 124, key: 'A minor',
    moods: ['hypnotic', 'uplifting', 'sleek'],
    vocal: 'female soprano, airy, chopped one-line hook',
    instruments: ['four-on-the-floor kick', 'offbeat open hats', 'round bassline', 'electric piano stabs'],
    mix: ['club-ready low end', 'plate reverb', 'sidechained pads'],
    structure: [['intro', 8], ['build', 8], ['drop', 16], ['break', 8], ['build', 8], ['drop', 16], ['outro', 8]],
    syllables: { verse: [6, 9], chorus: [7, 10], default: [9, 16] },
    words: [40, 150],
  },
  {
    id: 'techno',
    label: 'Techno',
    aliases: ['techno', '科技舞曲', 'industrial techno'],
    bpm: [128, 140], bpmDefault: 132, key: 'E minor',
    moods: ['driving', 'hypnotic', 'cold'],
    vocal: 'sparse spoken-word hook, heavily processed',
    instruments: ['rolling kick', 'modular arpeggio', 'metallic percussion', 'distorted sub'],
    mix: ['mono low end', 'long reverb tails', 'no vocal compression'],
    structure: [['intro', 16], ['groove', 16], ['peak', 16], ['break', 8], ['peak', 16], ['outro', 16]],
    syllables: { verse: [6, 9], chorus: [6, 9], default: [6, 12] },
    words: [20, 120],
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    aliases: ['synthwave', '合成波', 'retrowave', '80s'],
    bpm: [95, 115], bpmDefault: 108, key: 'F# minor',
    moods: ['nostalgic', 'neon', 'cinematic'],
    vocal: 'female alto, breathy, doubled and reverbed',
    instruments: ['analog polysynth', 'gated drums', 'electric bass', 'arpeggiated pads'],
    mix: ['80s gated reverb', 'tape saturation', 'wide stereo chorus'],
    structure: [['intro', 8], ['verse', 8], ['chorus', 8], ['verse', 8], ['chorus', 8], ['bridge', 8], ['solo', 8], ['chorus', 8], ['outro', 8]],
    syllables: { verse: [7, 9], chorus: [9, 11], default: [6, 11] },
    words: [150, 300],
  },
  {
    id: 'lofi',
    label: 'Lo-fi chill',
    aliases: ['lofi', 'lo-fi', 'chill', 'study beats'],
    bpm: [70, 85], bpmDefault: 78, key: 'D major',
    moods: ['soft', 'melancholic', 'hazy'],
    vocal: 'instrumental with occasional hummed vocal chops',
    instruments: ['dusty drum loop', 'Rhodes chords', 'upright bass', 'vinyl crackle'],
    mix: ['low-passed highs', 'tape wobble', 'quiet top end'],
    structure: [['intro', 4], ['verse', 8], ['hook', 8], ['verse', 8], ['hook', 8], ['outro', 4]],
    syllables: { verse: [6, 9], hook: [6, 9], default: [6, 10] },
    words: [20, 140],
  },
  {
    id: 'alt-rock',
    label: '另类摇滚 Alt rock',
    aliases: ['rock', '摇滚', 'alt rock', 'indie rock', 'punk'],
    bpm: [110, 140], bpmDefault: 124, key: 'E minor',
    moods: ['restless', 'driving', 'raw'],
    vocal: 'male tenor, gritty mid-forward, shouted hooks',
    instruments: ['distorted rhythm guitars', 'live drum kit', 'driving bass', 'lead guitar line'],
    mix: ['roomy drums', 'guitar double-tracked', 'bus compression'],
    structure: [['intro', 4], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['solo', 8], ['chorus', 8], ['outro', 4]],
    syllables: { verse: [7, 10], chorus: [8, 12], default: [6, 12] },
    words: [180, 320],
  },
  {
    id: 'rnb-soul',
    label: 'R&B / Soul',
    aliases: ['rnb', 'r&b', 'soul', 'neo soul', '节奏布鲁斯'],
    bpm: [60, 90], bpmDefault: 74, key: 'Bb major',
    moods: ['sultry', 'smooth', 'late-night'],
    vocal: 'female alto, sultry, runs and stacked harmonies',
    instruments: ['fingered electric bass', 'layered keys', 'rimshot drums', 'muted guitar'],
    mix: ['deep pocket groove', 'vocal stacks', 'soft saturation'],
    structure: [['intro', 4], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['verse', 8], ['chorus', 8], ['bridge', 8], ['chorus', 8], ['outro', 4]],
    syllables: { verse: [7, 10], chorus: [9, 12], default: [6, 12] },
    words: [160, 300],
  },
  {
    id: 'cinematic',
    label: '影视配乐 Cinematic',
    aliases: ['cinematic', '配乐', 'orchestral', 'trailer', 'epic'],
    bpm: [60, 90], bpmDefault: 72, key: 'D minor',
    moods: ['solemn', 'vast', 'triumphant'],
    vocal: 'wordless choir, no lead vocal',
    instruments: ['string ostinato', 'braams and brass', 'timpani', 'hybrid percussion'],
    mix: ['wide orchestral stage', 'long hall reverb', 'trailer loudness'],
    structure: [['intro', 8], ['theme', 16], ['build', 8], ['climax', 16], ['resolve', 8]],
    syllables: { verse: [6, 9], chorus: [6, 9], default: [6, 10] },
    words: [0, 60],
  },
  {
    id: 'k-pop',
    label: 'K-pop',
    aliases: ['kpop', 'k-pop', '韩流'],
    bpm: [110, 140], bpmDefault: 120, key: 'A minor',
    moods: ['maximalist', 'glossy', 'confident'],
    vocal: 'mixed group vocals, layered harmonies, rap verse',
    instruments: ['punchy trap-pop drums', 'brass stabs', 'glossy synths', 'vocal chops'],
    mix: ['maximalist production', 'dynamic section shifts', 'wide doubles'],
    structure: [['intro', 4], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['post-chorus', 8], ['verse', 8], ['pre-chorus', 4], ['chorus', 8], ['rap', 8], ['bridge', 8], ['dance-break', 8], ['chorus', 8], ['outro', 4]],
    syllables: { verse: [7, 10], chorus: [8, 12], rap: [9, 14], default: [6, 12] },
    words: [180, 340],
  },
]

export function findGenre(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === '') return GENRES[0]
  return GENRES.find((genre) => genre.id === key || genre.label.toLowerCase() === key || genre.aliases.some((alias) => alias === key)) || GENRES[0]
}

/** Strict lookup: returns null instead of silently falling back to the first genre. */
export function findGenreStrict(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === '') return null
  // Exact id wins: an alias on an older genre must not shadow a newer canonical id.
  const exact = GENRES.find((genre) => genre.id === key)
  if (exact !== undefined) return exact
  return GENRES.find((genre) => genre.label.toLowerCase() === key || genre.aliases.some((alias) => alias.toLowerCase() === key)) || null
}

export function findEngine(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === '') return ENGINES[0]
  return ENGINES.find((engine) => engine.id === key || engine.label.toLowerCase() === key) || ENGINES[0]
}

/** Descriptors that repeat one idea dilute an AI style prompt; keep the first, drop the rest. */
export const SYNONYM_GROUPS = [
  ['intimate', 'breathy', 'whispery', 'soft', 'quiet'],
  ['melancholic', 'sad', 'wistful', 'bittersweet'],
  ['energetic', 'upbeat', 'driving', 'punchy'],
  ['dreamy', 'ethereal', 'hazy', 'shimmering'],
  ['warm', 'analog', 'vintage', 'tape'],
  ['dark', 'brooding', 'moody', 'noir'],
  ['nostalgic', 'retro', 'throwback', '80s'],
  ['aggressive', 'hard', 'heavy', 'raw'],
  ['glossy', 'polished', 'modern'],
]

/** Words a model tends to insert regardless of your lyrics, and overused songwriting clichés. */
export const BIAS_WORDS = ['neon', 'echo', 'ghost', 'silver', 'shadow', 'whisper', 'crystal', 'velvet']
export const CLICHES = [
  'heart of gold', 'set me free', 'break the chains', 'lost in the dark', 'unstoppable',
  'fire in my soul', 'forever and ever', 'tonight we ride', 'against the tide', 'fade to black',
]
