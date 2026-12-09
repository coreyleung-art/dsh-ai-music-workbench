// Articulation: turn a technique name into concrete note changes the renderer can play.
// Grace notes, slides (as a pitch bend pair), tremolo (repeated notes) and strum (staggered onsets).
export const TECHNIQUES = ['grace', 'slide', 'tremolo', 'strum', 'bend', 'none']

/** Map a dialect ornament name onto an articulation technique. */
export function techniqueFor(ornament) {
  const map = {
    grace: 'grace', meend: 'slide', slide: 'slide', bend: 'bend',
    tremolo: 'tremolo', strum: 'strum', none: 'none',
  }
  return map[String(ornament || 'none')] || 'none'
}

function clone(notes) {
  return (Array.isArray(notes) ? notes : []).map((note) => Object.assign({}, note))
}

/**
 * Apply one technique to a line.
 * @returns {{notes:Array, changes:number, technique:string}}
 */
export function articulate(notes, technique, options) {
  const input = options || {}
  const list = clone(notes).sort((left, right) => left.tick - right.tick)
  const ppq = Number(input.ppq) || 480
  const name = TECHNIQUES.includes(technique) ? technique : 'none'
  if (name === 'none' || list.length === 0) return { notes: list, changes: 0, technique: 'none' }

  if (name === 'grace') {
    // A short approach note a step below/above, before the main note.
    const out = []
    let changes = 0
    for (const note of list) {
      const graceTick = note.tick - Math.round(ppq / 8)
      if (graceTick >= 0) {
        const approach = note.midi - 2
        out.push({ tick: graceTick, midi: approach, dur: Math.round(ppq / 8) - 5, velocity: Math.max(30, (note.velocity || 70) - 18), grace: true })
        changes += 1
      }
      out.push(note)
    }
    return { notes: out.sort((left, right) => left.tick - right.tick), changes, technique: name }
  }

  if (name === 'slide') {
    // Approach the note from a semitone below, split into two short notes.
    const out = []
    let changes = 0
    for (const note of list) {
      const lead = Math.min(Math.round(ppq / 8), Math.round(note.dur / 3))
      if (lead > 10) {
        out.push({ tick: note.tick, midi: note.midi - 1, dur: lead - 5, velocity: Math.max(30, (note.velocity || 70) - 12), slide: true })
        out.push(Object.assign({}, note, { tick: note.tick + lead, dur: Math.max(20, note.dur - lead) }))
        changes += 1
      } else {
        out.push(note)
      }
    }
    return { notes: out.sort((left, right) => left.tick - right.tick), changes, technique: name }
  }

  if (name === 'tremolo') {
    // Repeat the note in eighths inside its own duration.
    const out = []
    let changes = 0
    for (const note of list) {
      const step = Math.round(ppq / 2)
      if (note.dur >= step * 2) {
        const repeats = Math.floor(note.dur / step)
        for (let index = 0; index < repeats; index += 1) {
          out.push(Object.assign({}, note, { tick: note.tick + index * step, dur: step - 10, velocity: (note.velocity || 70) + (index % 2 === 0 ? 0 : -10) }))
        }
        changes += repeats - 1
      } else {
        out.push(note)
      }
    }
    return { notes: out.sort((left, right) => left.tick - right.tick), changes, technique: name }
  }

  if (name === 'strum') {
    // Chords split into small staggered onsets, like a plectrum across the strings.
    const byTick = new Map()
    for (const note of list) byTick.set(note.tick, (byTick.get(note.tick) || []).concat([note]))
    const out = []
    let changes = 0
    for (const [, group] of byTick) {
      if (group.length <= 1) { out.push(group[0]); continue }
      group.sort((left, right) => left.midi - right.midi)
      group.forEach((note, index) => {
        out.push(Object.assign({}, note, { tick: note.tick + index * Math.round(ppq / 32), velocity: Math.max(30, (note.velocity || 70) - index * 4) }))
        if (index > 0) changes += 1
      })
    }
    return { notes: out.sort((left, right) => left.tick - right.tick), changes, technique: name }
  }

  if (name === 'bend') {
    // Mark notes for a small downward bend at the end of the note (renderer/pitch-bend hint).
    const out = list.map((note) => Object.assign({}, note, { bend: -1 }))
    return { notes: out, changes: out.length, technique: name }
  }

  return { notes: list, changes: 0, technique: 'none' }
}

/** Apply a technique to every stem that carries melody-like material. */
export function articulateComposition(composition, options) {
  const input = options || {}
  const sections = Array.isArray(composition && composition.sections) ? composition.sections : null
  if (sections === null) return { ok: false, error: '需要 composition。' }
  const dialectTechnique = input.technique || 'none'
  const stats = { technique: dialectTechnique, changes: 0, bySection: [] }
  const next = sections.map((section) => {
    const ornament = input.bySection !== undefined ? input.bySection : (section.ornament || 'none')
    const technique = techniqueFor(ornament)
    const melody = articulate(section.melody || [], technique, { ppq: input.ppq })
    const counter = section.counter !== undefined && (section.counter || []).length > 0
      ? articulate(section.counter, technique === 'strum' ? 'none' : technique, { ppq: input.ppq })
      : section.counter
    stats.changes += melody.changes + (counter !== undefined && Array.isArray(counter) ? 0 : 0)
    stats.bySection.push({ label: section.label, ornament, technique: melody.technique, changes: melody.changes })
    return Object.assign({}, section, { melody: melody.notes, counter })
  })
  return { ok: true, composition: Object.assign({}, composition, { sections: next, articulation: stats }), stats }
}

export function renderArticulation(stats) {
  if (stats === null || stats === undefined) return '—'
  const lines = ['# 演奏法', '']
  for (const entry of stats.bySection || []) {
    lines.push('- ' + entry.label + '：' + entry.ornament + ' → ' + entry.technique + (entry.changes > 0 ? '（' + String(entry.changes) + ' 处）' : ''))
  }
  return lines.join('\n')
}
