// 验证 projectRootOf 把工程目录还原成根目录（产物接口要的是根目录）
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const reactDir = process.env.SEMANTIC_REACT_DIR || 'C:/Users/YOUR_USERNAME/Documents/deepseek-harness/default-workspace/connector-hub'
const probe = createRequire(reactDir + '/noop.js')
const React = probe('react')
const code = readFileSync('client.js', 'utf8')
let captured = null
const loader = { load: (spec) => { captured = spec } }
const fakeRequire = (name) => { if (name === 'react') return React; throw new Error('unexpected ' + name) }
new Function('window', 'require', code)({ __ModuleLoader__: loader, setTimeout, localStorage: undefined }, fakeRequire)
const internals = captured.factory(fakeRequire).__internals

const cases = [
  { current: { file: 'C:/Users/YOUR_USERNAME/.dsh/profiles/desktop/.music-hub/demo/project.json' }, want: 'C:/Users/YOUR_USERNAME/.dsh/profiles/desktop' },
  { current: { file: 'C:\\ws\\.music-hub\\demo\\project.json' }, want: 'C:/ws' },
  { current: null, fallback: 'F:/AI-Music-Hub/projects', want: 'F:/AI-Music-Hub/projects' },
  { current: { projectDir: 'D:/roots/here', file: 'x' }, want: 'D:/roots/here' },
]

let failed = 0
for (const item of cases) {
  const got = internals.projectRootOf(item.current, item.fallback)
  const ok = got === item.want
  if (ok === false) failed += 1
  console.log((ok ? 'PASS ' : 'FAIL ') + JSON.stringify(got) + (ok ? '' : ' 期望 ' + JSON.stringify(item.want)))
}
console.log('artifacts url:', internals.buildArtifactsUrl('demo', 'C:/Users/YOUR_USERNAME/.dsh/profiles/desktop'))
process.exit(failed === 0 ? 0 : 1)
