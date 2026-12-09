// 流派库补充：在原有 12 个 presets 之上扩到 18 个，并加「流派 × 年代」兼容提示。
// 新流派以已有流派为模板克隆（保持结构/混音字段自洽），只覆盖身份与风格化字段。
import { GENRES } from '../presets.js'

const EXTRA = [
  {
    id: 'disco-funk', label: '迪斯科放克 Disco Funk', base: 'house',
    aliases: ['disco', 'funk', '放克', '迪斯科'],
    bpm: [108, 124], bpmDefault: 116, key: 'A minor',
    moods: ['groovy', 'bright', 'dance'],
    vocal: 'soulful group vocal, call and response, tight harmonies',
    instruments: ['slap bass', 'clavinet', 'string stabs', 'live drums'],
    mix: ['wide stereo strings', 'punchy kick', '70s plate reverb'],
    style: 'funk-groove', era: ['1970s', '1980s'],
  },
  {
    id: 'shoegaze', label: '噪响 Shoegaze', base: 'alt-rock',
    aliases: ['shoegaze', 'shoe gaze', '瞪鞋', '噪响'],
    bpm: [88, 118], bpmDefault: 100, key: 'E major',
    moods: ['hazy', 'melancholic', 'loud'],
    vocal: 'whispered ethereal vocal, buried in reverb',
    instruments: ['layered tremolo guitar', 'wide fuzz', 'soft drums'],
    mix: ['wall of sound', 'reverse reverb', 'washed cymbals'],
    style: 'shoegaze-wall', era: ['1990s'],
  },
  {
    id: 'ambient', label: '氛围 Ambient', base: 'cinematic',
    aliases: ['ambient', '氛围', 'drone', '环境音乐'],
    bpm: [48, 70], bpmDefault: 60, key: 'D major',
    moods: ['calm', 'spacious', 'slow'],
    vocal: 'wordless vocal texture, no lead singing',
    instruments: ['sustained pad', 'field recording', 'soft bell'],
    mix: ['endless reverb', 'no transients', 'slow dynamics'],
    style: 'minimal-ambient', era: ['1970s', '2020s'],
  },
  {
    id: 'orchestral', label: '管弦 Orchestral', base: 'cinematic',
    aliases: ['orchestral', '管弦', 'symphonic', '交响'],
    bpm: [64, 104], bpmDefault: 84, key: 'C minor',
    moods: ['epic', 'emotional', 'grand'],
    vocal: 'soaring male tenor, wide vibrato',
    instruments: ['string section', 'brass', 'timpani', 'harp'],
    mix: ['huge hall', 'section mics', 'wide dynamic range'],
    style: 'orchestral-pop', eras: ['2000s'],
  },
  {
    id: 'gospel', label: '福音 Gospel', base: 'rnb-soul',
    aliases: ['gospel', '福音', 'choir', '合唱'],
    bpm: [66, 96], bpmDefault: 78, key: 'Bb major',
    moods: ['uplifting', 'warm', 'powerful'],
    vocal: 'choir plus lead, melisma, big modulations',
    instruments: ['hammond organ', 'piano', 'claps', 'live drums'],
    mix: ['church reverb', 'hand claps', 'wide choir'],
    style: 'gospel-choir', era: ['1960s', '1990s'],
  },
  {
    id: 'children', label: '儿歌 Children', base: 'pop',
    aliases: ['children', 'kids', '儿歌', '童谣'],
    bpm: [96, 124], bpmDefault: 110, key: 'C major',
    moods: ['playful', 'bright', 'simple'],
    vocal: 'childlike clear vocal, simple melody',
    instruments: ['ukulele', 'glockenspiel', 'soft drums'],
    mix: ['dry close mix', 'minimal low end', 'no distortion'],
    style: 'children-song', era: ['2020s'],
  },
]

let added = 0
for (const spec of EXTRA) {
  if (GENRES.some((genre) => genre.id === spec.id)) continue
  const base = GENRES.find((genre) => genre.id === spec.base)
  if (base === undefined) continue
  GENRES.push(Object.assign({}, base, {
    id: spec.id,
    label: spec.label,
    aliases: spec.aliases,
    bpm: spec.bpm,
    bpmDefault: spec.bpmDefault,
    key: spec.key,
    moods: spec.moods,
    vocal: spec.vocal,
    instruments: spec.instruments,
    mix: spec.mix,
    style: spec.style,
    eras: spec.era || spec.eras || [],
    derivedFrom: spec.base,
  }))
  added += 1
}

export const GENRE_EXTRA_COUNT = added
export const GENRE_TOTAL = GENRES.length

/** 流派 × 年代 提示：给出某流派常见的年代组合。 */
export function genreEraHints(genreId) {
  const genre = GENRES.find((entry) => entry.id === String(genreId))
  if (genre === undefined) return { ok: false, error: '未知流派：' + String(genreId) }
  return { ok: true, genre: genre.id, eras: genre.eras || [], style: genre.style || null }
}

export { GENRES }
