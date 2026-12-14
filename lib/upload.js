// 录音/文件上传落盘：把浏览器录到的音频写进 hub uploads/，返回可被引擎读取的绝对路径。
import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const ALLOWED = /^[A-Za-z0-9._-]+$/

/**
 * @param {string} home hub 根目录
 * @param {string} name 原始文件名（会被清洗）
 * @param {Buffer} buffer 音频字节
 */
export function saveUpload(home, name, buffer) {
  if (typeof home !== 'string' || home.trim() === '') return { ok: false, error: '缺少 hub 目录' }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return { ok: false, error: '音频是空的' }
  if (buffer.length > 64 * 1024 * 1024) return { ok: false, error: '录音超过 64MB' }
  const raw = String(name || 'recording.webm').trim()
  if (raw === '' || raw.includes('..') || raw.includes('/') || raw.includes('\\')) {
    return { ok: false, error: '文件名不合法' }
  }
  const cleaned = raw.replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 64)
  if (ALLOWED.test(cleaned) === false || cleaned === '' || cleaned.startsWith('.')) {
    return { ok: false, error: '文件名不合法' }
  }
  const dir = join(home, 'uploads')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, cleaned)
  writeFileSync(file, buffer)
  return { ok: true, path: file, rel: 'uploads/' + basename(file), bytes: buffer.length, name: cleaned }
}
