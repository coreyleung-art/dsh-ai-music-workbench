// 片段库：把每次上传的哼唱/说话记录成索引，供面板浏览与复用。
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

function indexPath(home) {
  return join(home, 'uploads', 'index.json')
}

function readIndex(home) {
  try {
    const file = indexPath(home)
    if (existsSync(file) === false) return []
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeIndex(home, entries) {
  mkdirSync(join(home, 'uploads'), { recursive: true })
  writeFileSync(indexPath(home), JSON.stringify(entries, null, 2) + '\n', 'utf8')
}

/** 记录一段新片段（同 rel 覆盖元数据，不重复追加）。 */
export function addClip(home, clip) {
  const entries = readIndex(home)
  const rel = String(clip.rel || '')
  if (rel === '') return { ok: false, error: '缺少 rel' }
  const record = {
    id: basename(rel).replace(/\.wav$/i, ''),
    rel,
    wav: String(clip.wav || ''),
    kind: String(clip.kind || 'clip'),
    bytes: Number(clip.bytes) || 0,
    seconds: Number(clip.seconds) || 0,
    createdAt: String(clip.createdAt || new Date().toISOString()),
    notes: Array.isArray(clip.notes) ? clip.notes.slice(0, 64) : undefined,
    key: clip.key === undefined ? undefined : String(clip.key),
  }
  const existing = entries.findIndex((entry) => entry.rel === rel)
  if (existing >= 0) entries[existing] = Object.assign({}, entries[existing], record)
  else entries.push(record)
  entries.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  writeIndex(home, entries.slice(0, 200))
  return { ok: true, clip: record }
}

/** 列出片段（新的在前），并标出文件是否仍在。 */
export function listClips(home, limit, kind) {
  const max = Math.max(1, Math.min(200, Number(limit) || 50))
  const wanted = typeof kind === 'string' ? kind.trim().toLowerCase() : ''
  const all = readIndex(home)
  const filtered = wanted === '' ? all : all.filter((entry) => String(entry.kind || '').toLowerCase() === wanted)
  const entries = filtered.slice(0, max).map((entry) => ({
    ...entry,
    exists: existsSync(join(home, 'uploads', basename(entry.rel))),
  }))
  return { ok: true, home, total: entries.length, kind: wanted, all: all.length, clips: entries }
}

/** 更新某段片段的识别结果，方便下次直接看到认出的音。 */
export function annotateClip(home, rel, patch) {
  const entries = readIndex(home)
  const index = entries.findIndex((entry) => entry.rel === rel)
  if (index < 0) return { ok: false, error: '没有这段片段：' + String(rel) }
  entries[index] = Object.assign({}, entries[index], patch, { annotatedAt: new Date().toISOString() })
  writeIndex(home, entries)
  return { ok: true, clip: entries[index] }
}

/** 删除一段片段：从索引移除，并删掉对应的 wav/webm 文件。 */
export function removeClip(home, rel) {
  const target = String(rel || '')
  if (target === '' || target.includes('..')) return { ok: false, error: 'rel 不合法' }
  const entries = readIndex(home)
  const index = entries.findIndex((entry) => entry.rel === target)
  const name = basename(target)
  const removed = []
  for (const candidate of [join(home, 'uploads', name), join(home, 'uploads', name.replace(/\.wav$/i, '.webm'))]) {
    try {
      if (existsSync(candidate)) { rmSync(candidate, { force: true }); removed.push(basename(candidate)) }
    } catch { /* 删不掉文件也仍然移除索引 */ }
  }
  if (index >= 0) entries.splice(index, 1)
  writeIndex(home, entries)
  return { ok: true, rel: target, removed, indexRemoved: index >= 0 }
}
