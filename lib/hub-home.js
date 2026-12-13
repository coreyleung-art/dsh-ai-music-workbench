// 产出物根目录：默认放到非系统盘，可用环境变量或配置文件改。
// 优先级：MUSIC_HUB_HOME → <用户目录>/.music-hub/home.json 里的 path → 自动挑盘 → 回退到工程目录。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

export const HOME_CONFIG = join(homedir(), '.music-hub', 'home.json')
const CANDIDATE_DRIVES = ['F:/', 'E:/', 'D:/']
export const FALLBACK_NAME = 'AI-Music-Hub'
const SUBDIRS = ['projects', 'exports', 'references', 'cache', 'logs']

function readConfiguredHome() {
  try {
    if (existsSync(HOME_CONFIG)) {
      const parsed = JSON.parse(readFileSync(HOME_CONFIG, 'utf8'))
      if (typeof parsed.path === 'string' && parsed.path.trim() !== '') return parsed.path.trim()
    }
  } catch { /* 配置坏了就忽略 */ }
  return ''
}

/** 选一个非系统盘：优先环境变量，其次用户配置，其次 F:/E:/D:，都没有才回退。 */
export function resolveHubHome() {
  const fromEnv = String(process.env.MUSIC_HUB_HOME || '').trim()
  if (fromEnv !== '') return resolve(fromEnv)
  const configured = readConfiguredHome()
  if (configured !== '') return resolve(configured)
  for (const drive of CANDIDATE_DRIVES) {
    if (existsSync(drive)) return join(drive.replace(/\/$/, ''), FALLBACK_NAME)
  }
  return join(homedir(), FALLBACK_NAME)
}

/** 建好目录结构；返回 { home, dirs, created }。 */
export function ensureHubHome(home) {
  const root = resolve(home || resolveHubHome())
  const created = []
  if (existsSync(root) === false) { mkdirSync(root, { recursive: true }); created.push(root) }
  const dirs = {}
  for (const name of SUBDIRS) {
    const dir = join(root, name)
    dirs[name] = dir
    if (existsSync(dir) === false) { mkdirSync(dir, { recursive: true }); created.push(dir) }
  }
  return { home: root, dirs, created }
}

/** 把根目录写进用户配置，下次启动就用它。 */
export function setHubHome(path) {
  const root = resolve(String(path || ''))
  ensureHubHome(root)
  mkdirSync(join(homedir(), '.music-hub'), { recursive: true })
  writeFileSync(HOME_CONFIG, JSON.stringify({ path: root, updatedAt: new Date().toISOString() }, null, 2) + '\n', 'utf8')
  return { ok: true, home: root, config: HOME_CONFIG }
}

/** 给面板看的摘要。 */
export function hubHomeReport() {
  const home = resolveHubHome()
  const ensured = ensureHubHome(home)
  const drive = home.slice(0, 2).toUpperCase()
  return {
    ok: true,
    home: ensured.home,
    isSystemDrive: /^[A-Z]:$/.test(drive) && drive === 'C:',
    config: HOME_CONFIG,
    env: String(process.env.MUSIC_HUB_HOME || ''),
    dirs: ensured.dirs,
    created: ensured.created,
    note: /^C:/i.test(home) ? '仍在 C 盘：设置 MUSIC_HUB_HOME 或调用 hub set 换盘。' : '产出物在 ' + home + '，不占系统盘。',
  }
}
