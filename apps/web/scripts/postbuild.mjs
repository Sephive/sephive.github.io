import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve(import.meta.dirname, '../dist')
const indexHtml = resolve(dist, 'index.html')
if (!existsSync(indexHtml)) {
  throw new Error('dist/index.html not found')
}
copyFileSync(indexHtml, resolve(dist, '404.html'))
writeFileSync(resolve(dist, '.nojekyll'), '')
console.log('Wrote dist/404.html and dist/.nojekyll')
