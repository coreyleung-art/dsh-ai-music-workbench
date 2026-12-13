import { readFileSync, writeFileSync } from 'node:fs'

const path = 'index.js'
let text = readFileSync(path, 'utf8')
if (!text.includes('export { toJsonSafe }')) {
  // 追加到文件末尾，便于测试与外部复用
  text = text.trimEnd() + "\n\nexport { toJsonSafe }\n"
  writeFileSync(path, text, 'utf8')
  console.log('exported toJsonSafe')
} else {
  console.log('already exported')
}
