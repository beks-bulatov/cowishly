// Генерирует PNG-иконки PWA из design/icon.svg. Запуск: npm run icons
// Результат коммитится в public/ — в CI скрипт не запускается.
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const root = new URL('../', import.meta.url)
const src = readFileSync(new URL('design/icon.svg', root), 'utf8')
const ACCENT = '#D95F43' // --color-accent: заливка под иконкой, чтобы не было прозрачности

// Maskable: фон на весь квадрат, содержимое ужато до 80% (safe zone).
const defs = src.match(/<defs>[\s\S]*?<\/defs>/)?.[0] ?? ''
const content = src
  .replace(/^[\s\S]*?<\/defs>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect width="1024" height="1024"[^>]*\/>/g, '')
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${defs}
<rect width="1024" height="1024" fill="${ACCENT}"/><rect width="1024" height="1024" fill="url(#bg)"/>
<g transform="translate(102.4 102.4) scale(0.8)">${content}</g></svg>`

const targets = [
  { file: 'apple-touch-icon.png', size: 180, svg: src },
  { file: 'pwa-192.png', size: 192, svg: src },
  { file: 'pwa-512.png', size: 512, svg: src },
  { file: 'maskable-512.png', size: 512, svg: maskable },
]

for (const t of targets) {
  const png = await sharp(Buffer.from(t.svg), { density: 300 })
    .resize(t.size, t.size)
    .flatten({ background: ACCENT })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer()
  writeFileSync(new URL(`public/${t.file}`, root), png)
  console.log(`public/${t.file} ${t.size}×${t.size}`)
}
