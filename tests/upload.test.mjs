// saveUpload：录音落盘（不写外部服务）
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { saveUpload } from '../lib/upload.js'

const home = mkdtempSync(join(tmpdir(), 'mwb-upload-'))
process.on('exit', () => { try { rmSync(home, { recursive: true, force: true }) } catch { /* 忽略 */ } })

test('写入 uploads/ 并返回绝对路径', () => {
  const buffer = Buffer.from([1, 2, 3, 4, 5])
  const out = saveUpload(home, 'hum-1.webm', buffer)
  assert.equal(out.ok, true)
  assert.equal(out.rel, 'uploads/hum-1.webm')
  assert.equal(out.bytes, 5)
  assert.equal(existsSync(out.path), true)
  assert.deepEqual([...readFileSync(out.path)], [1, 2, 3, 4, 5])
})

test('清洗文件名：中文/空格/奇怪字符变成短横线', () => {
  const out = saveUpload(home, '我的 哼唱 take 2.webm', Buffer.from([9]))
  assert.equal(out.ok, true)
  assert.match(out.name, /^[A-Za-z0-9._-]+$/)
})

test('拒绝空音频、空目录、目录穿越', () => {
  assert.match(saveUpload(home, 'a.webm', Buffer.alloc(0)).error, /空的/)
  assert.match(saveUpload('', 'a.webm', Buffer.from([1])).error, /hub 目录/)
  assert.match(saveUpload(home, '../evil.webm', Buffer.from([1])).error, /不合法/)
  assert.match(saveUpload(home, '.hidden', Buffer.from([1])).error, /不合法/)
})

test('超过 64MB 被拒绝', () => {
  const huge = Buffer.alloc(64 * 1024 * 1024 + 1)
  const out = saveUpload(home, 'big.webm', huge)
  assert.equal(out.ok, false)
  assert.match(out.error, /64MB/)
})
