// SoundFont advice: which GM program each stem should use for a given dialect,
// and whether this machine can actually play them.
import { GM_PROGRAMS } from './gm.js'
import { getPatch } from './patches.js'
import { existsSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const BUNDLED_SF2 = join(HERE, '..', 'data', 'soundfonts', 'GeneralUser-GS.sf2')

/** The soundfont we ship (GeneralUser GS, free for any use), if it is present. */
export function bundledSoundfont() {
  if (existsSync(BUNDLED_SF2) === false) return null
  return { path: BUNDLED_SF2, bytes: statSync(BUNDLED_SF2).size, name: 'GeneralUser-GS.sf2' }
}

export function bundledSoundfontExists() {
  return existsSync(BUNDLED_SF2)
}

/** Per-dialect program overrides on top of the stem defaults. */
export const DIALECT_PROGRAMS = {
  'chinese-pentatonic': { melody: 72, counter: 107, chords: 46 },
  'japanese-hirajoshi': { melody: 77, counter: 107, chords: 46 },
  'japanese-ryukyu': { melody: 107, counter: 105, chords: 46 },
  'arabic-hijaz': { melody: 71, counter: 105, chords: 46 },
  'maqam-rast': { melody: 71, counter: 105, chords: 46 },
  'maqam-bayati': { melody: 71, counter: 105, chords: 46 },
  'maqam-saba': { melody: 71, counter: 105, chords: 46 },
  'indian-bhairav': { melody: 71, counter: 104, chords: 104 },
  'indian-kafi': { melody: 71, counter: 104, chords: 104 },
  'indonesian-slendro': { melody: 108, counter: 14, chords: 14 },
  'indonesian-pelog': { melody: 108, counter: 14, chords: 14 },
  'west-african-kora': { melody: 108, counter: 14, chords: 14 },
  flamenco: { melody: 24, counter: 25, chords: 25 },
  'latin-clave': { melody: 73, counter: 25, chords: 25 },
}

const GM_NAMES = {
  14: 'Marimba', 24: 'Acoustic Guitar (nylon)', 25: 'Acoustic Guitar (steel)', 46: 'Orchestral Harp',
  71: 'Bassoon', 72: 'Piccolo', 73: 'Flute', 77: 'Shakuhachi', 104: 'Sitar', 105: 'Banjo',
  107: 'Koto', 108: 'Kalimba',
}

/**
 * Recommended program per stem for a dialect.
 * @returns {Array<{stem:string, program:number, name:string, patch:string}>}
 */
export function recommendPrograms(dialectId, options) {
  const input = options || {}
  const overrides = DIALECT_PROGRAMS[String(dialectId || '')] || {}
  const patchMap = input.patches || {}
  const stems = ['chords', 'bass', 'melody', 'counter', 'drums']
  return stems.map((stem) => {
    const program = overrides[stem] !== undefined ? overrides[stem] : (GM_PROGRAMS[stem] || { program: 0 }).program
    const name = GM_NAMES[program] || (GM_PROGRAMS[stem] || { name: 'Acoustic Grand Piano' }).name
    return { stem, program, name, patch: patchMap[stem] || null, hasPatch: getPatch(patchMap[stem]) !== null }
  })
}

/**
 * Advice text: what to load, and what this machine already has.
 * @param {{dialectId?:string, probe?:object, patches?:object}} options
 */
export function soundfontAdvice(options) {
  const input = options || {}
  const recommendations = recommendPrograms(input.dialectId, { patches: input.patches })
  const probe = input.probe || {}
  const ready = probe.fluidsynthReady === true
  const lines = ['# SoundFont 建议 · ' + String(input.dialectId || '通用'), '']
  lines.push('| 轨 | GM program | 乐器 | 当前 patch |')
  lines.push('| --- | --- | --- | --- |')
  for (const entry of recommendations) {
    lines.push('| ' + entry.stem + ' | ' + String(entry.program) + ' | ' + entry.name + ' | ' + String(entry.patch || '—') + ' |')
  }
  lines.push('')
  const bundled = bundledSoundfont()
  if (bundled !== null) {
    lines.push('- 📦 已随包附带：`' + bundled.name + '`（' + Math.round(bundled.bytes / 1024 / 1024) + ' MB，GeneralUser GS，免费使用）')
  }
  if (ready) {
    lines.push('- ✅ 本机已就绪：`' + String(probe.soundfont) + '`，可以直接 `mix render engine: fluidsynth`。')
  } else {
    const synthMissing = probe.fluidsynthReady !== true
    lines.push('- ⚠️ 还不能出真实音频：' + (synthMissing ? '缺少 FluidSynth 可执行文件' : '缺少可用音源'))
    if (bundled !== null) lines.push('- 音源已经就位（' + bundled.name + '），只差 FluidSynth；装好后用 mix render engine: fluidsynth 即可')
    lines.push('- 现在会回退到内置合成器；上面的 program 表是装上之后该用的映射。')
  }
  lines.push('')
  lines.push('> ' + (bundled !== null
    ? '音源已随包附带（GeneralUser GS，免费使用）；这里给的是"该用哪个乐器"的建议，不保证某个 sf2 的乐器名与 GM 完全一致。'
    : 'SoundFont 未随包：需要用户自行提供 .sf2；这里只给"该用哪个乐器"的建议。'))
  return lines.join('\n')
}
