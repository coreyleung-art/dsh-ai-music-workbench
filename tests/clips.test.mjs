import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addClip, annotateClip, listClips, removeClip } from '../lib/clips.js'

function makeHome() {
  const home = mkdtempSync(join(tmpdir(), 'clips-'))
  mkdirSync(join(home, 'uploads'), { recursive: true })
  writeFileSync(join(home, 'uploads', 'a.wav'), 'RIFF')
  writeFileSync(join(home, 'uploads', 'b.wav'), 'RIFF')
  return home
}

test('clips are indexed, listed newest first and deduplicated by rel', () => {
  const home = makeHome()
  try {
    addClip(home, { rel: 'uploads/a.wav', kind: 'hum', seconds: 6, createdAt: '2026-12-13T10:00:00Z' })
    addClip(home, { rel: 'uploads/b.wav', kind: 'voice', seconds: 8, createdAt: '2026-12-13T11:00:00Z' })
    addClip(home, { rel: 'uploads/a.wav', kind: 'hum', seconds: 9, createdAt: '2026-12-13T10:00:00Z' })
    const listed = listClips(home, 10)
    assert.equal(listed.ok, true)
    assert.equal(listed.total, 2, '同 rel 不重复追加')
    assert.equal(listed.clips[0].rel, 'uploads/b.wav', '按 createdAt 倒序')
    const a = listed.clips.find((clip) => clip.rel === 'uploads/a.wav')
    assert.equal(a.seconds, 9, '重复记录应覆盖元数据')
    assert.equal(a.exists, true)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('missing files are flagged instead of pretending to exist', () => {
  const home = makeHome()
  try {
    addClip(home, { rel: 'uploads/gone.wav', kind: 'hum', seconds: 3 })
    const listed = listClips(home, 5)
    const gone = listed.clips.find((clip) => clip.rel === 'uploads/gone.wav')
    assert.equal(gone.exists, false)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('annotation attaches recognition results to a clip', () => {
  const home = makeHome()
  try {
    addClip(home, { rel: 'uploads/a.wav', kind: 'hum', seconds: 6 })
    const result = annotateClip(home, 'uploads/a.wav', { notes: [60, 62, 64], key: 'C major' })
    assert.equal(result.ok, true)
    const listed = listClips(home, 5)
    const clip = listed.clips.find((entry) => entry.rel === 'uploads/a.wav')
    assert.deepEqual(clip.notes, [60, 62, 64])
    assert.equal(clip.key, 'C major')
    assert.equal(annotateClip(home, 'uploads/none.wav', {}).ok, false)
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('kind 过滤：只要 hum，且给出过滤前后的总数', () => {
  const home = makeHome()
  try {
    addClip(home, { rel: 'uploads/a.wav', kind: 'hum', seconds: 6, createdAt: '2026-12-13T10:00:00Z' })
    addClip(home, { rel: 'uploads/b.wav', kind: 'voice', seconds: 8, createdAt: '2026-12-13T11:00:00Z' })
    addClip(home, { rel: 'uploads/c.wav', kind: 'hum', seconds: 4, createdAt: '2026-12-13T12:00:00Z' })

    const hums = listClips(home, 10, 'hum')
    assert.equal(hums.ok, true)
    assert.equal(hums.kind, 'hum')
    assert.equal(hums.total, 2)
    assert.equal(hums.all, 3, '过滤前总数仍可查')
    assert.deepEqual(hums.clips.map((clip) => clip.rel), ['uploads/c.wav', 'uploads/a.wav'])

    const voices = listClips(home, 10, 'voice')
    assert.equal(voices.total, 1)
    assert.equal(voices.clips[0].rel, 'uploads/b.wav')

    assert.equal(listClips(home, 10, '').total, 3, '空 kind 不过滤')
    assert.equal(listClips(home, 10, 'drums').total, 0, '没有该类型就是 0')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('删除片段：索引与 wav/webm 一起消失，且拒绝跳出 uploads', () => {
  const home = makeHome()
  try {
    writeFileSync(join(home, 'uploads', 'c.wav'), 'RIFF')
    writeFileSync(join(home, 'uploads', 'c.webm'), 'RIFF')
    addClip(home, { rel: 'uploads/c.wav', kind: 'hum', seconds: 5 })

    const result = removeClip(home, 'uploads/c.wav')
    assert.equal(result.ok, true)
    assert.equal(result.indexRemoved, true)
    assert.deepEqual(result.removed.sort(), ['c.wav', 'c.webm'])
    assert.equal(existsSync(join(home, 'uploads', 'c.wav')), false)
    assert.equal(existsSync(join(home, 'uploads', 'c.webm')), false)
    assert.equal(listClips(home, 10, 'hum').total, 0)

    assert.equal(removeClip(home, '').ok, false)
    assert.equal(removeClip(home, '../../etc/passwd').ok, false)
    assert.equal(existsSync(join(home, 'uploads', 'a.wav')), true, '别的片段不受影响')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})
