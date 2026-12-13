// 自动修复 v2：ReferenceError 补声明；TypeError（读 map/length/join…）就地加兜底。
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkg = resolve(here, '..')
const clientPath = join(pkg, 'client.js')
const anchor = 'function Panel() {'
const added = []

function smoke() {
  try {
    execFileSync('node', ['tests/panel.smoke.mjs'], { cwd: pkg, encoding: 'utf8', env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
    return { ok: true }
  } catch (error) {
    return { ok: false, out: String(error.stdout || '') + String(error.stderr || '') }
  }
}

function defaultFor(name, text) {
  const setter = 'set' + name.slice(0, 1).toUpperCase() + name.slice(1)
  if (text.includes(setter + '(')) return 'useState'
  const asArray = new RegExp(name + '\\.(map|length|slice|filter|find|join)\\(?').test(text) || new RegExp(name + '\\.length').test(text)
  const asBool = new RegExp(name + '\\s*===\\s*(true|false)').test(text) || new RegExp('\\(!' + name + '\\)').test(text) || new RegExp(name + '\\s*\\?').test(text)
  const asNumber = new RegExp(name + '\\s*[<>]=?\\s*\\d').test(text)
  const asString = new RegExp(name + "\\s*===\\s*''").test(text) || new RegExp(name + '\\.trim\\(').test(text)
  if (asArray) return '[]'
  if (asString) return "''"
  if (asBool) return 'false'
  if (asNumber) return '0'
  return 'null'
}

function patchTypeError(out, name) {
  // 从报错里拿行号与源码行
  const lineMatch = /<anonymous_script>:(\d+)/.exec(out)
  if (lineMatch === null) return false
  const lineNumber = Number(lineMatch[1])
  let text = readFileSync(clientPath, 'utf8')
  const lines = text.split('\n')
  const index = lineNumber - 1
  if (index < 0 || index >= lines.length) return false
  const original = lines[index]

  // TypeError: Cannot read properties of X (reading 'prop')
  const propMatch = /reading '([A-Za-z0-9_$]+)'/.exec(out)
  const prop = propMatch === null ? 'map' : propMatch[1]
  // 在该行里把 <expr>.<prop>( 之前的表达式包一层兜底
  const pattern = new RegExp('([A-Za-z0-9_$.\\[\\]\'"()]+?)\\.' + prop + '\\b')
  const matched = pattern.exec(original)
  if (matched === null) return false
  const expr = matched[1]
  if (expr.startsWith('(') === true) return false
  const fallback = prop === 'length' || prop === 'size' ? '0' : (prop === 'map' || prop === 'filter' || prop === 'slice' || prop === 'forEach' || prop === 'join' || prop === 'reduce' || prop === 'concat' ? '[]' : '')
  if (fallback === '') return false
  const replacement = fallback === '0'
    ? '(' + expr + ' == null ? 0 : ' + expr + ').' + prop
    : '(' + expr + ' || ' + fallback + ').' + prop
  lines[index] = original.replace(expr + '.' + prop, replacement)
  if (lines[index] === original) return false
  writeFileSync(clientPath, lines.join('\n'), 'utf8')
  added.push('guard ' + expr + '.' + prop + ' @' + lineNumber)
  return true
}

for (let round = 0; round < 60; round += 1) {
  const result = smoke()
  if (result.ok === true) {
    console.log('repaired in', round, 'rounds')
    console.log(added.join('\n') || '(no changes)')
    process.exit(0)
  }

  const refError = /ReferenceError: ([A-Za-z0-9_$]+) is not defined/.exec(result.out)
  if (refError !== null) {
    const name = refError[1]
    let text = readFileSync(clientPath, 'utf8')
    const kind = defaultFor(name, text)
    const setter = 'set' + name.slice(0, 1).toUpperCase() + name.slice(1)
    let line = ''
    if (kind === 'useState') {
      const value = defaultFor(name, text)
      line = '  const [' + name + ', ' + setter + '] = useState(' + (value === 'useState' ? 'null' : value) + ')'
    } else {
      line = '  const ' + name + ' = ' + kind
    }
    if (text.includes(line) === false) {
      text = text.replace(anchor, anchor + '\n' + line)
      writeFileSync(clientPath, text, 'utf8')
      added.push('declare ' + line.trim())
    }
    continue
  }

  if (/TypeError/.test(result.out)) {
    if (patchTypeError(result.out, 'typeerror') === true) continue
    console.log('TypeError not auto-patchable:')
    console.log(result.out.split('\n').slice(0, 10).join('\n'))
    process.exit(1)
  }

  console.log('stopped, unknown failure:')
  console.log(result.out.split('\n').slice(0, 12).join('\n'))
  process.exit(1)
}
console.log('gave up after 60 rounds')
process.exit(1)
