import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Writes a small service worker listing every built file, so the app opens offline. */
function offline(): Plugin {
  return {
    name: 'offline', apply: 'build',
    closeBundle() {
      const dir = 'dist'
      const files = (readdirSync(dir, { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => join(f.parentPath, f.name).slice(dir.length + 1).replace(/\\/g, '/')).sort()
      const hash = createHash('sha256')
      for (const f of files) hash.update(f).update(readFileSync(join(dir, f)))
      const list = ['./', ...files.filter((f) => f !== 'index.html').map((f) => `./${f}`)]
      const sw = readFileSync('sw-template.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(list))
      writeFileSync(join(dir, 'sw.js'), sw)
    },
  }
}

export default defineConfig({
  // Relative paths work on GitHub Pages, Vercel or any folder
  base: './',
  plugins: [react(), offline()],
  build: { target: ['es2020', 'safari15'], cssTarget: 'safari15' },
})
