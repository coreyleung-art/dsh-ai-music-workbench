// General MIDI mapping for the six stems, plus the engine report that ships with an export.
// Keeping this table in one place means the renderer, the RPP writer and the docs cannot drift.

export const GM_PROGRAMS = {
  chords: { program: 89, name: 'Warm Pad', channel: 1 },
  bass: { program: 33, name: 'Electric Bass (finger)', channel: 2 },
  melody: { program: 73, name: 'Flute', channel: 3 },
  counter: { program: 42, name: 'Cello', channel: 4 },
  drums: { program: 0, name: 'Drum Kit', channel: 9 },
}

export const STEM_ORDER = ['chords', 'bass', 'melody', 'counter', 'drums']

/** Program for one stem, allowing per-project overrides like { melodies: 81 }. */
export function programFor(stem, overrides) {
  const table = Object.assign({}, GM_PROGRAMS, overrides || {})
  const entry = table[stem]
  if (entry === undefined) return { program: 0, name: 'Acoustic Grand Piano', channel: 1 }
  return entry
}

/** Full mapping for the stems a composition actually uses. */
export function gmPlan(composition, overrides) {
  const stems = (composition && Array.isArray(composition.sections) ? composition.sections : [])
  const used = new Set()
  for (const section of stems) {
    for (const stem of STEM_ORDER) {
      if (stem === 'chords' && (section.chords || []).length > 0) used.add('chords')
      if (stem === 'drums' && (section.drums || []).length > 0) used.add('drums')
      if ((stem === 'bass' || stem === 'melody' || stem === 'counter') && (section[stem] || []).length > 0) used.add(stem)
    }
  }
  return STEM_ORDER.filter((stem) => used.has(stem)).map((stem) => {
    const entry = programFor(stem, overrides)
    return { stem, program: entry.program, name: entry.name, channel: entry.channel, drum: stem === 'drums' }
  })
}

/** Text report written next to an export so the render path is auditable. */
export function renderEngineReport(options) {
  const input = options || {}
  const engine = String(input.engine || 'builtin')
  const lines = ['render-engine: ' + engine]
  if (engine === 'fluidsynth') {
    lines.push('fluidsynth: ' + String(input.fluidsynthVersion || 'unknown'))
    lines.push('soundfont: ' + String(input.soundfont || 'unknown'))
  } else {
    lines.push('fallback: ' + String(input.fallback || '内置合成器（草图音色）'))
  }
  lines.push('sample-rate: ' + String(input.sampleRate || 44100))
  if (Array.isArray(input.plan) && input.plan.length > 0) {
    lines.push('')
    lines.push('# stem / GM program')
    for (const entry of input.plan) lines.push(entry.stem + '\t' + String(entry.program) + '\t' + entry.name)
  }
  if (input.note) lines.push('', '# ' + String(input.note))
  return lines.join('\n') + '\n'
}
