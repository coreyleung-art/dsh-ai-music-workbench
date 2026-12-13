// 客户端交互日志：把面板里的点击、请求、报错落到磁盘，供排查"点了没反应"。
// 只追加、按天滚动、单文件上限 4MB；读取按 tail。
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const MAX_BYTES = 4 * 1024 * 1024
const memory = []
const MEMORY_LIMIT = 500

function logDir(projectDir) {
  return join(projectDir, '.music-hub', 'logs')
}

function currentFile(projectDir) {
  const day = new Date().toISOString().slice(0, 10)
  return join(logDir(projectDir), 'client-' + day + '.jsonl')
}

/** 追加一条客户端日志（自动补时间戳与序号）。 */
export function appendClientLog(projectDir, entry) {
  const record = {
    at: new Date().toISOString(),
    seq: memory.length + 1,
    kind: String((entry && entry.kind) || 'event').slice(0, 40),
    op: entry && entry.op === undefined ? undefined : String(entry.op).slice(0, 40),
    ok: entry && entry.ok === undefined ? undefined : entry.ok === true,
    ms: entry && Number.isFinite(Number(entry.ms)) ? Math.round(Number(entry.ms)) : undefined,
    target: entry && entry.target === undefined ? undefined : String(entry.target).slice(0, 80),
    label: entry && entry.label === undefined ? undefined : String(entry.label).slice(0, 120),
    detail: entry && entry.detail === undefined ? undefined : String(entry.detail).slice(0, 400),
    disabled: entry && entry.disabled === true ? true : undefined,
  }
  memory.push(record)
  if (memory.length > MEMORY_LIMIT) memory.shift()
  try {
    const dir = logDir(projectDir)
    mkdirSync(dir, { recursive: true })
    const file = currentFile(projectDir)
    if (existsSync(file) && statSync(file).size > MAX_BYTES) {
      appendFileSync(file + '.1', '', 'utf8')
    }
    appendFileSync(file, JSON.stringify(record) + '\n', 'utf8')
  } catch {
    // 落盘失败不影响请求；内存里仍然有
  }
  return record
}

/** 读取最近 N 条（优先磁盘，回退内存）。 */
export function readClientLogs(projectDir, tail) {
  const limit = Math.max(1, Math.min(500, Number(tail) || 50))
  try {
    const file = currentFile(projectDir)
    if (existsSync(file)) {
      const lines = readFileSync(file, 'utf8').trim().split('\n').filter(Boolean)
      const entries = []
      for (const line of lines.slice(-limit)) {
        try { entries.push(JSON.parse(line)) } catch { /* 跳过坏行 */ }
      }
      return { ok: true, source: 'file', file, entries, total: lines.length }
    }
  } catch { /* 回退内存 */ }
  return { ok: true, source: 'memory', entries: memory.slice(-limit), total: memory.length }
}

/** 诊断摘要：按 kind/op 聚合，快速看出哪一步在失败。 */
export function summarizeClientLogs(projectDir, tail) {
  const report = readClientLogs(projectDir, tail)
  const byKind = {}
  const failures = []
  for (const entry of report.entries) {
    byKind[entry.kind] = (byKind[entry.kind] || 0) + 1
    if (entry.ok === false) failures.push({ at: entry.at, kind: entry.kind, op: entry.op, label: entry.label, detail: entry.detail })
  }
  return { ok: true, total: report.total, byKind, failures: failures.slice(-20), source: report.source }
}

export function clearClientLogs() {
  memory.length = 0
  return { ok: true }
}
