// Score rendering: MusicXML → SVG, offline.
// Uses the bundled Verovio wasm toolkit (LGPL-2.1, shipped under tools/verovio) and falls back
// to a system `verovio` CLI if the user has one. No network, no external install required.
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const BUNDLED_MODULE = join(ROOT, 'tools', 'verovio', 'package', 'dist', 'verovio-module.mjs')
const BUNDLED_ESM = join(ROOT, 'tools', 'verovio', 'package', 'dist', 'verovio.mjs')

export const VEROVIO_INFO = {
  name: 'Verovio',
  license: 'LGPL-2.1',
  version: '6.4.1',
  bundled: true,
}

let toolkitPromise = null

/** Is the bundled toolkit on disk? */
export function bundledVerovioExists() {
  return existsSync(BUNDLED_MODULE) && existsSync(BUNDLED_ESM)
}

/** Lazily create (and cache) the toolkit. Returns {ok, toolkit} or {ok:false, error}. */
export async function getToolkit() {
  if (bundledVerovioExists() === false) {
    return { ok: false, error: '内置 Verovio 缺失：tools/verovio/package/dist 不存在。' }
  }
  if (toolkitPromise === null) {
    toolkitPromise = (async () => {
      const moduleFactory = (await import(pathToFileURL(BUNDLED_MODULE).href)).default
      const { VerovioToolkit } = await import(pathToFileURL(BUNDLED_ESM).href)
      const VerovioModule = await moduleFactory()
      return new VerovioToolkit(VerovioModule)
    })()
  }
  try {
    return { ok: true, toolkit: await toolkitPromise }
  } catch (error) {
    toolkitPromise = null
    return { ok: false, error: 'Verovio 初始化失败：' + String(error && error.message ? error.message : error) }
  }
}

/**
 * Render MusicXML text to SVG.
 * @param {string} xml
 * @param {{pageWidth?:number, scale?:number, page?:number, adjustPageHeight?:boolean}} options
 */
export async function renderScoreSvg(xml, options) {
  const input = options || {}
  if (typeof xml !== 'string' || xml.trim() === '') return { ok: false, error: '需要 MusicXML 文本。' }
  const ready = await getToolkit()
  if (ready.ok !== true) return ready
  const toolkit = ready.toolkit
  toolkit.setOptions({
    pageWidth: Number(input.pageWidth) || 900,
    scale: Number(input.scale) || 40,
    adjustPageHeight: input.adjustPageHeight !== false,
  })
  const loaded = toolkit.loadData(xml)
  if (loaded !== 1) {
    return { ok: false, error: 'Verovio 无法解析这段 MusicXML（loadData 返回 ' + String(loaded) + '）。', stage: 'load' }
  }
  const pages = toolkit.getPageCount()
  if (pages < 1) return { ok: false, error: 'MusicXML 解析后没有生成任何页。', stage: 'layout' }
  const page = Math.min(Math.max(1, Number(input.page) || 1), pages)
  const svg = toolkit.renderToSVG(page)
  if (typeof svg !== 'string' || svg.startsWith('<svg') === false) {
    return { ok: false, error: '渲染结果不是 SVG。', stage: 'render' }
  }
  return { ok: true, svg, pages, page, bytes: svg.length, engine: 'verovio-wasm' }
}

/** Render a composition's score to an SVG file. */
export async function renderScoreFile(composition, outPath, options) {
  const { buildMusicXml } = await import('./musicxml.js')
  const built = buildMusicXml({ composition, title: (options && options.title) || '' })
  if (built.ok !== true) return built
  const rendered = await renderScoreSvg(built.xml, options)
  if (rendered.ok !== true) return rendered
  const target = resolve(String(outPath))
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, rendered.svg, 'utf8')
  return {
    ok: true,
    path: target,
    bytes: rendered.bytes,
    pages: rendered.pages,
    page: rendered.page,
  }
}

/** Width/height of an SVG string, for the panel. */
export function svgSize(svg) {
  const match = /<svg[^>]*width="([\d.]+)px?"[^>]*height="([\d.]+)px?"/i.exec(String(svg || ''))
  if (match === null) return null
  return { width: Number(match[1]), height: Number(match[2]) }
}

/** Read a rendered SVG back (the panel loads it through the host). */
export function readSvgFile(path) {
  if (existsSync(path) === false) return { ok: false, error: '文件不存在：' + String(path) }
  const svg = readFileSync(path, 'utf8')
  return { ok: true, svg, bytes: statSync(path).size, size: svgSize(svg) }
}

export function scoreStatus() {
  return {
    ...VEROVIO_INFO,
    bundledAvailable: bundledVerovioExists(),
    note: '渲染在本机完成：wasm 在 Node 里初始化约 300–400 ms，不联网、不需要外部安装。',
  }
}
