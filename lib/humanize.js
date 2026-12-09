// Humanisation: timing/velocity curves, phrase dynamics, per-slot swing and shuffle offsets.
// Everything is seeded, so a project always renders the same performance.
export const DEFAULT_PROFILES = {
  drums: { timingMs: 3, velocity: 9, ahead: -3, phrase: 5, ghostChance: 0.18 },
  bass: { timingMs: 6, velocity: 7, ahead: 4, phrase: 4, ghostChance: 0 },
  chords: { timingMs: 8, velocity: 6, ahead: 8, phrase: 5, ghostChance: 0 },
  melody: { timingMs: 9, velocity: 11, ahead: 0, phrase: 9, ghostChance: 0 },
  counter: { timingMs: 9, velocity: 9, ahead: 0, phrase: 7, ghostChance: 0 },
  fx: { timingMs: 12, velocity: 5, ahead: 0, phrase: 3, ghostChance: 0 },
}

/** Groove-flavoured micro-timing. `swing8` is the off-beat eighth position, `shuffle` scales 16th nudges. */
export const TEMPLATES = {
  tight: { swing8: 0.5, shuffle: 0, timingScale: 0.3, feel: 'tight' },
  straight: { swing8: 0.5, shuffle: 0, timingScale: 1, feel: 'straight' },
  mpc54: { swing8: 0.54, shuffle: 0.25, timingScale: 1, feel: 'light swing' },
  mpc58: { swing8: 0.58, shuffle: 0.4, timingScale: 1, feel: 'medium swing' },
  mpc62: { swing8: 0.62, shuffle: 0.55, timingScale: 1, feel: 'hard swing' },
  triplet: { swing8: 0.667, shuffle: 0.6, timingScale: 0.8, feel: 'triplet swing' },
  shuffle: { swing8: 0.667, shuffle: 0.75, timingScale: 0.7, feel: 'shuffle' },
  lazy: { swing8: 0.56, shuffle: 0.5, timingScale: 1.4, feel: 'laid back' },
  pushed: { swing8: 0.5, shuffle: 0.1, timingScale: 0.8, feel: 'on top' },
}

const GROOVE_TEMPLATE = {
  straight: 'straight', fourOnFloor: 'tight', boomBap: 'mpc58', trap: 'mpc62', halfTime: 'lazy',
  swing8: 'mpc58', shuffle12: 'shuffle', bossa: 'mpc54', clave32: 'tight', clave23: 'tight',
  tresillo: 'tight', motown: 'mpc54', jig: 'tight', bell68: 'straight',
}

export function templateFor(grooveId, explicit) {
  if (explicit !== undefined && explicit !== null && TEMPLATES[explicit] !== undefined) return Object.assign({ id: explicit }, TEMPLATES[explicit])
  const id = GROOVE_TEMPLATE[String(grooveId || '')] || 'straight'
  return Object.assign({ id }, TEMPLATES[id])
}

export function listTemplates() {
  return Object.entries(TEMPLATES).map(([id, entry]) => ({ id, feel: entry.feel, swing8: entry.swing8, shuffle: entry.shuffle }))
}

function hashString(text) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function rng(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 16th-slot position inside the beat: 0..3. */
function slotOf(tick, beatTicks) {
  const within = ((tick % beatTicks) + beatTicks) % beatTicks
  return Math.round((within / beatTicks) * 4) % 4
}

/** Timing offset (in ticks) contributed by swing/shuffle for a given slot. */
export function swingOffset(slot, beatTicks, swing8, shuffle) {
  const sixteenth = beatTicks / 4
  if (slot === 2) return (swing8 - 0.5) * beatTicks
  if (slot === 1) return -shuffle * sixteenth * 0.5
  if (slot === 3) return shuffle * sixteenth * 0.9
  return 0
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

/**
 * Humanise one stem inside one section.
 * Chords move as a block (same offset for all notes sharing a tick) so voicings never smear.
 */
export function humanizeNotes(notes, options) {
  const input = options || {}
  const profile = Object.assign({}, DEFAULT_PROFILES[input.stem] || DEFAULT_PROFILES.melody, input.profile || {})
  const bpm = Number(input.bpm) > 0 ? Number(input.bpm) : 120
  const ppq = Number(input.ppq) > 0 ? Number(input.ppq) : 480
  const beatTicks = ppq
  const template = input.template || templateFor(input.groove)
  const seed = typeof input.seed === 'number' ? input.seed : hashString(String(input.key || 'music'))
  const random = rng(seed)
  const msToTicks = (ms) => (Number(ms) / 60000) * bpm * ppq
  const jitterTicks = msToTicks(profile.timingMs) * (Number(template.timingScale) || 1)
  const aheadTicks = msToTicks(profile.ahead)
  const sectionStart = Number(input.sectionStart) > 0 ? Number(input.sectionStart) : 0
  const sectionTicks = Number(input.sectionTicks) > 0 ? Number(input.sectionTicks) : 1
  const barTicks = Number(input.barTicks) > 0 ? Number(input.barTicks) : ppq * 4
  const energy = Number(input.energy) > 0 ? Number(input.energy) : 60
  const blockMode = input.stem === 'chords' || profile.block === true
  const out = []
  const offsetsByTick = new Map()
  let maxShift = 0
  let velocitySum = 0
  let ghosts = 0

  for (let index = 0; index < (Array.isArray(notes) ? notes.length : 0); index += 1) {
    const note = notes[index]
    const baseTick = Math.round(num(note.tick))
    let shift
    if (blockMode) {
      if (!offsetsByTick.has(baseTick)) {
        const slot = slotOf(baseTick, beatTicks)
        const jitter = (random() * 2 - 1) * jitterTicks
        offsetsByTick.set(baseTick, aheadTicks + jitter + swingOffset(slot, beatTicks, template.swing8, template.shuffle))
      }
      shift = offsetsByTick.get(baseTick)
    } else {
      const slot = slotOf(baseTick, beatTicks)
      const jitter = (random() * 2 - 1) * jitterTicks
      shift = aheadTicks + jitter + swingOffset(slot, beatTicks, template.swing8, template.shuffle)
    }
    const progress = clamp((baseTick - sectionStart) / Math.max(1, sectionTicks), 0, 1)
    const phrase = 1 + (profile.phrase / 100) * Math.sin(Math.PI * progress) * (energy / 80)
    const velocityNoise = (random() * 2 - 1) * profile.velocity
    let velocity = Math.round((Number(note.velocity) || 84) * phrase + velocityNoise)
    // Ghost notes: quiet hi-hats are what make a drum programme breathe.
    const isHat = Number(note.midi) === 42 || Number(note.midi) === 46
    if (profile.ghostChance > 0 && isHat && index % 7 === 3) {
      velocity = Math.round(velocity * 0.55)
      ghosts += 1
    }
    const tick = Math.max(0, Math.round(baseTick + shift))
    const dur = Math.max(20, Math.round(Number(note.dur) || 240))
    maxShift = Math.max(maxShift, Math.abs(shift))
    velocity = clamp(velocity, 1, 127)
    velocitySum += velocity
    out.push(Object.assign({}, note, { tick, dur, velocity }))
  }

  // Keep notes from overrunning their neighbour after the shifts.
  if (!blockMode) {
    out.sort((a, b) => a.tick - b.tick)
    for (let index = 0; index < out.length - 1; index += 1) {
      const gap = out[index + 1].tick - out[index].tick
      if (gap > 0 && out[index].dur > gap) out[index].dur = Math.max(20, gap - 5)
    }
  }

  return {
    notes: out,
    stats: {
      notes: out.length,
      maxShiftTicks: Math.round(maxShift),
      maxShiftMs: Math.round((maxShift / ppq) * (60000 / bpm) * 10) / 10,
      averageVelocity: out.length === 0 ? 0 : Math.round(velocitySum / out.length),
      ghosts,
      template: template.id,
      swing8: template.swing8,
      shuffle: template.shuffle,
    },
  }
}

function num(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

/**
 * Humanise a whole composition in place (returns a new one).
 * Each stem and section gets its own seed so the feel differs but stays reproducible.
 */
export function humanizeComposition(composition, options) {
  const input = options || {}
  if (composition === null || composition === undefined || Array.isArray(composition.sections) !== true) return { ok: false, error: '需要 composition。' }
  const bpm = Number(composition.bpm) || 120
  const ppq = Number(input.ppq) || 480
  const template = templateFor(input.groove, input.template)
  const baseSeed = Number(input.seed) || 0
  const barTicks = Number(composition.meter && composition.meter.barTicks) || ppq * 4
  const stems = ['chords', 'bass', 'melody', 'counter', 'drums']
  const stats = { template: template.id, swing8: template.swing8, shuffle: template.shuffle, stems: {} }
  const sections = composition.sections.map((section, sectionIndex) => {
    const next = Object.assign({}, section)
    for (const stem of stems) {
      const notes = section[stem]
      if (!Array.isArray(notes) || notes.length === 0) continue
      const result = humanizeNotes(notes, {
        stem,
        bpm,
        ppq,
        template,
        // The counter line shares the melody's timing so the intervals written by the
        // counterpoint rules survive humanisation (two players breathing together).
        seed: baseSeed + sectionIndex * 131 + hashString(stem === 'counter' ? 'melody' : stem),
        barTicks,
        sectionStart: (section.startBar || 0) * barTicks,
        sectionTicks: (section.bars || 1) * barTicks,
        energy: section.energy,
        groove: input.groove,
      })
      next[stem] = result.notes
      const bucket = stats.stems[stem] || { notes: 0, maxShiftTicks: 0, averageVelocity: 0, ghosts: 0 }
      bucket.notes += result.stats.notes
      bucket.maxShiftTicks = Math.max(bucket.maxShiftTicks, result.stats.maxShiftTicks)
      bucket.averageVelocity = Math.round((bucket.averageVelocity * (bucket.notes - result.stats.notes) + result.stats.averageVelocity * result.stats.notes) / Math.max(1, bucket.notes))
      bucket.ghosts += result.stats.ghosts
      stats.stems[stem] = bucket
    }
    return next
  })
  return { ok: true, composition: Object.assign({}, composition, { sections, humanize: stats }), stats }
}

export function renderHumanize(stats) {
  if (stats === null || stats === undefined) return '—'
  const lines = ['# 人性化 · ' + String(stats.template) + '（swing ' + String(stats.swing8) + ' · shuffle ' + String(stats.shuffle) + '）']
  for (const [stem, bucket] of Object.entries(stats.stems || {})) {
    lines.push('- ' + stem + '：' + String(bucket.notes) + ' 音 · 最大偏移 ' + String(bucket.maxShiftTicks) + ' ticks · 平均力度 ' + String(bucket.averageVelocity) + (bucket.ghosts > 0 ? ' · ghost ' + String(bucket.ghosts) : ''))
  }
  return lines.join('\n')
}
