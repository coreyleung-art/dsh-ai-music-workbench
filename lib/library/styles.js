// 曲风格库（composition styles）：决定"这首歌听起来是什么味道"。
// 特质是 0–1 向量，音色由特质推导（与 lib/persona.js 同一套打分方式），所以风格不是死表。
// 每个风格都必须落在真实可渲染的能力上：patch 必须存在于 lib/patches.js。

export const STYLE_TRAITS = ['energy', 'density', 'brightness', 'warmth', 'space', 'swing']

const style = (input) => ({
  articulation: 'none',
  groove: null,
  chordTendency: '',
  arrangement: { layers: 4, fillRate: 0.3, dynamicCurve: 'wave' },
  promptTags: [],
  avoid: [],
  ...input,
})

export const STYLES = {
  'piano-ballad': style({
    id: 'piano-ballad', label: '钢琴叙事', family: 'acoustic',
    traits: { energy: 0.25, density: 0.3, brightness: 0.45, warmth: 0.8, space: 0.5, swing: 0.1 },
    bpm: [60, 84], patches: { chords: 'pad-warm', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'grace', groove: 'straight', chordTendency: 'I–V–vi–IV、副歌前加 ii–V',
    arrangement: { layers: 3, fillRate: 0.15, dynamicCurve: 'crescendo' },
    promptTags: ['solo piano', 'intimate vocal', 'close mic', 'slow crescendo'],
    avoid: ['drop', 'four-on-the-floor', 'trap hats'],
  }),
  'bedroom-pop': style({
    id: 'bedroom-pop', label: '卧室流行', family: 'pop',
    traits: { energy: 0.35, density: 0.4, brightness: 0.5, warmth: 0.7, space: 0.35, swing: 0.15 },
    bpm: [72, 100], patches: { chords: 'pad-warm', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-tight' },
    articulation: 'none', groove: 'lofi', chordTendency: 'vi–IV–I–V、加九音与挂留',
    arrangement: { layers: 4, fillRate: 0.2, dynamicCurve: 'flat' },
    promptTags: ['bedroom pop', 'soft clipping', 'tape hiss', 'double-tracked vocal'],
    avoid: ['polished EDM', 'orchestral swell'],
  }),
  'city-night-synth': style({
    id: 'city-night-synth', label: '城市夜景合成器', family: 'electronic',
    traits: { energy: 0.55, density: 0.55, brightness: 0.75, warmth: 0.35, space: 0.6, swing: 0.1 },
    bpm: [92, 118], patches: { chords: 'pad-glass', melody: 'lead-flute', bass: 'bass-picked', counter: 'pluck-koto', drums: 'kit-tight' },
    articulation: 'grace', groove: 'pop', chordTendency: '大七和弦铺底、IV–V–iii–vi',
    arrangement: { layers: 5, fillRate: 0.35, dynamicCurve: 'rise' },
    promptTags: ['city pop', 'chorus guitar', 'gated reverb snare', 'analog polysynth'],
    avoid: ['acoustic only', 'trap 808'],
  }),
  'lofi-study': style({
    id: 'lofi-study', label: 'Lo-fi 自习室', family: 'electronic',
    traits: { energy: 0.2, density: 0.3, brightness: 0.3, warmth: 0.85, space: 0.45, swing: 0.55 },
    bpm: [68, 88], patches: { chords: 'pad-dark', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'none', groove: 'lofi', chordTendency: 'ii–V–I 循环加七九音',
    arrangement: { layers: 3, fillRate: 0.1, dynamicCurve: 'flat' },
    promptTags: ['lofi hip hop', 'vinyl noise', 'swung drums', 'mellow keys'],
    avoid: ['bright lead', 'festival drop'],
  }),
  'cinematic-score': style({
    id: 'cinematic-score', label: '电影配乐', family: 'orchestral',
    traits: { energy: 0.6, density: 0.6, brightness: 0.55, warmth: 0.6, space: 0.95, swing: 0.05 },
    bpm: [60, 96], patches: { chords: 'pad-glass', melody: 'lead-shakuhachi', bass: 'bass-sine', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'tremolo', groove: 'straight', chordTendency: 'pedal 低音 + 副属和弦推进',
    arrangement: { layers: 6, fillRate: 0.4, dynamicCurve: 'crescendo' },
    promptTags: ['cinematic', 'string ostinato', 'timpani', 'huge hall'],
    avoid: ['trap hats', 'chip lead'],
  }),
  'guzheng-electronic': style({
    id: 'guzheng-electronic', label: '国风电子', family: 'fusion',
    traits: { energy: 0.6, density: 0.6, brightness: 0.65, warmth: 0.5, space: 0.55, swing: 0.1 },
    bpm: [88, 120], patches: { chords: 'pad-warm', melody: 'lead-dizi', bass: 'bass-sine', counter: 'pluck-guzheng', drums: 'kit-tight' },
    articulation: 'strum', groove: 'tresillo', chordTendency: '五声骨架 + 电子低音下行',
    arrangement: { layers: 5, fillRate: 0.35, dynamicCurve: 'rise' },
    promptTags: ['guzheng', 'dizi', 'electronic beat', 'pentatonic hook'],
    avoid: ['western power chords', 'orchestral strings cliché'],
  }),
  'industrial-rock': style({
    id: 'industrial-rock', label: '工业摇滚', family: 'rock',
    traits: { energy: 0.9, density: 0.75, brightness: 0.45, warmth: 0.25, space: 0.7, swing: 0.05 },
    bpm: [100, 140], patches: { chords: 'pad-dark', melody: 'lead-shakuhachi', bass: 'bass-picked', counter: 'pluck-guzheng', drums: 'kit-tight' },
    articulation: 'bend', groove: 'straight', chordTendency: '小调 i–bVI–bIII–bVII',
    arrangement: { layers: 6, fillRate: 0.45, dynamicCurve: 'wave' },
    promptTags: ['industrial', 'distorted bass', 'metal percussion', 'gritty vocal'],
    avoid: ['acoustic guitar', 'bright pad'],
  }),
  'jazz-lounge': style({
    id: 'jazz-lounge', label: '爵士酒廊', family: 'jazz',
    traits: { energy: 0.4, density: 0.5, brightness: 0.4, warmth: 0.75, space: 0.4, swing: 0.7 },
    bpm: [76, 120], patches: { chords: 'pad-warm', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'grace', groove: 'swing8', chordTendency: 'ii–V–I、三全音替代、经过减和弦',
    arrangement: { layers: 4, fillRate: 0.5, dynamicCurve: 'wave' },
    promptTags: ['jazz trio', 'upright bass', 'brushed drums', 'smoky room'],
    avoid: ['four-on-the-floor', 'sidechain pump'],
  }),
  'funk-groove': style({
    id: 'funk-groove', label: '放克律动', family: 'funk',
    traits: { energy: 0.8, density: 0.8, brightness: 0.6, warmth: 0.55, space: 0.3, swing: 0.35 },
    bpm: [96, 118], patches: { chords: 'pluck-wood', melody: 'lead-flute', bass: 'bass-picked', counter: 'pluck-guzheng', drums: 'kit-tight' },
    articulation: 'strum', groove: 'funk16', chordTendency: 'I7–IV7 循环、单和弦 vamp',
    arrangement: { layers: 5, fillRate: 0.6, dynamicCurve: 'flat' },
    promptTags: ['funk', 'slap bass', 'clavinet', 'tight hi-hat'],
    avoid: ['pad wash', 'slow ballad'],
  }),
  'trap-dark': style({
    id: 'trap-dark', label: '暗黑 Trap', family: 'hip-hop',
    traits: { energy: 0.7, density: 0.55, brightness: 0.35, warmth: 0.3, space: 0.65, swing: 0.2 },
    bpm: [130, 150], patches: { chords: 'pad-dark', melody: 'lead-shakuhachi', bass: 'bass-sine', counter: 'pluck-koto', drums: 'kit-tight' },
    articulation: 'bend', groove: 'trap', chordTendency: '单和弦 + 变化低音',
    arrangement: { layers: 4, fillRate: 0.3, dynamicCurve: 'wave' },
    promptTags: ['trap', '808', 'dark pad', 'rolling hats'],
    avoid: ['acoustic strum', 'jazz chords'],
  }),
  'folk-story': style({
    id: 'folk-story', label: '民谣叙事', family: 'acoustic',
    traits: { energy: 0.35, density: 0.35, brightness: 0.55, warmth: 0.8, space: 0.35, swing: 0.1 },
    bpm: [76, 100], patches: { chords: 'pluck-wood', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'strum', groove: 'folk', chordTendency: 'I–IV–V–vi、副歌加高把位',
    arrangement: { layers: 3, fillRate: 0.15, dynamicCurve: 'crescendo' },
    promptTags: ['acoustic guitar', 'fingerpicking', 'close vocal', 'foot stomp'],
    avoid: ['synth pad', 'drum machine'],
  }),
  'gospel-choir': style({
    id: 'gospel-choir', label: '福音合唱', family: 'soul',
    traits: { energy: 0.75, density: 0.7, brightness: 0.6, warmth: 0.85, space: 0.8, swing: 0.3 },
    bpm: [66, 96], patches: { chords: 'pad-warm', melody: 'lead-flute', bass: 'bass-finger', counter: 'pad-glass', drums: 'kit-roomy' },
    articulation: 'grace', groove: 'motown', chordTendency: 'vi–IV–I、副歌升调',
    arrangement: { layers: 6, fillRate: 0.4, dynamicCurve: 'crescendo' },
    promptTags: ['gospel choir', 'organ', 'hand claps', 'big room'],
    avoid: ['lo-fi', 'trap'],
  }),
  'city-rap': style({
    id: 'city-rap', label: '都市说唱', family: 'hip-hop',
    traits: { energy: 0.7, density: 0.65, brightness: 0.5, warmth: 0.45, space: 0.4, swing: 0.25 },
    bpm: [84, 96], patches: { chords: 'pad-warm', melody: 'pluck-guzheng', bass: 'bass-sine', counter: 'pluck-wood', drums: 'kit-tight' },
    articulation: 'none', groove: 'boomBap', chordTendency: '小调 loop + 采样感切分',
    arrangement: { layers: 4, fillRate: 0.3, dynamicCurve: 'flat' },
    promptTags: ['boom bap', 'vinyl sample', 'dusty drums', 'spoken flow'],
    avoid: ['sing-along chorus overload', 'orchestral'],
  }),
  'shoegaze-wall': style({
    id: 'shoegaze-wall', label: '噪响墙', family: 'rock',
    traits: { energy: 0.75, density: 0.85, brightness: 0.5, warmth: 0.5, space: 0.95, swing: 0.05 },
    bpm: [88, 120], patches: { chords: 'pad-glass', melody: 'lead-shakuhachi', bass: 'bass-picked', counter: 'pluck-guzheng', drums: 'kit-roomy' },
    articulation: 'tremolo', groove: 'straight', chordTendency: 'add9 与 sus4 长音堆叠',
    arrangement: { layers: 6, fillRate: 0.2, dynamicCurve: 'crescendo' },
    promptTags: ['shoegaze', 'wall of guitar', 'reverse reverb', 'whispered vocal'],
    avoid: ['clean funk', 'dry drums'],
  }),
  'children-song': style({
    id: 'children-song', label: '儿童歌谣', family: 'acoustic',
    traits: { energy: 0.5, density: 0.35, brightness: 0.75, warmth: 0.85, space: 0.25, swing: 0.2 },
    bpm: [96, 124], patches: { chords: 'pluck-wood', melody: 'pluck-koto', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-tight' },
    articulation: 'none', groove: 'straight', chordTendency: 'I–IV–V 三和弦循环',
    arrangement: { layers: 3, fillRate: 0.1, dynamicCurve: 'flat' },
    promptTags: ['children song', 'ukulele', 'glockenspiel', 'simple melody'],
    avoid: ['minor key sadness', 'distortion'],
  }),
  'minimal-ambient': style({
    id: 'minimal-ambient', label: '极简氛围', family: 'ambient',
    traits: { energy: 0.1, density: 0.15, brightness: 0.35, warmth: 0.7, space: 1, swing: 0 },
    bpm: [50, 72], patches: { chords: 'pad-dark', melody: 'air-breath', bass: 'bass-sine', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'none', groove: 'straight', chordTendency: '单和弦长音、漂移的低音',
    arrangement: { layers: 2, fillRate: 0.05, dynamicCurve: 'flat' },
    promptTags: ['ambient', 'drone', 'field recording', 'no drums'],
    avoid: ['drum beat', 'vocal hook'],
  }),
  'orchestral-pop': style({
    id: 'orchestral-pop', label: '管弦流行', family: 'orchestral',
    traits: { energy: 0.65, density: 0.7, brightness: 0.6, warmth: 0.7, space: 0.85, swing: 0.05 },
    bpm: [72, 104], patches: { chords: 'pad-glass', melody: 'lead-dizi', bass: 'bass-finger', counter: 'pluck-koto', drums: 'kit-roomy' },
    articulation: 'grace', groove: 'straight', chordTendency: 'I–V–vi–IV 加弦乐对位',
    arrangement: { layers: 6, fillRate: 0.35, dynamicCurve: 'rise' },
    promptTags: ['orchestral pop', 'string section', 'timpani', 'big chorus'],
    avoid: ['808', 'lo-fi hiss'],
  }),
  'retro-soul': style({
    id: 'retro-soul', label: '复古灵魂', family: 'soul',
    traits: { energy: 0.6, density: 0.55, brightness: 0.5, warmth: 0.9, space: 0.5, swing: 0.35 },
    bpm: [84, 112], patches: { chords: 'pad-warm', melody: 'lead-flute', bass: 'bass-finger', counter: 'pluck-wood', drums: 'kit-roomy' },
    articulation: 'grace', groove: 'motown', chordTendency: 'I–vi–ii–V、副歌加铜管式切分',
    arrangement: { layers: 5, fillRate: 0.4, dynamicCurve: 'wave' },
    promptTags: ['retro soul', 'vintage tape', 'hammond organ', 'live drums'],
    avoid: ['digital synths', 'trap hats'],
  }),
}

export const STYLE_IDS = Object.keys(STYLES)

/** 8 维→6 维的兼容投影（people 的面板要用）。 */
export function styleSummary() {
  return STYLE_IDS.map((id) => {
    const entry = STYLES[id]
    return {
      id, label: entry.label, family: entry.family,
      bpm: entry.bpm, traits: entry.traits,
      patches: entry.patches, articulation: entry.articulation, groove: entry.groove,
    }
  })
}

/** 按文本找风格：先精确 id，再关键词/标签/别名。 */
export function findStyle(value) {
  const key = String(value || '').trim().toLowerCase()
  if (key === '') return null
  if (STYLES[key] !== undefined) return STYLES[key]
  for (const entry of Object.values(STYLES)) {
    if (entry.label === value) return entry
    if (entry.label.toLowerCase().includes(key) || key.includes(entry.label.toLowerCase())) return entry
    if (entry.promptTags.some((tag) => tag.toLowerCase().includes(key))) return entry
    if (entry.family === key) return entry
  }
  return null
}

/** 特质距离：用来判断两个风格有多像。 */
export function styleDistance(left, right) {
  let total = 0
  for (const trait of STYLE_TRAITS) {
    total += Math.abs((left.traits[trait] || 0) - (right.traits[trait] || 0))
  }
  return Math.round(total * 100) / 100
}
