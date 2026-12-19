import { cp, lstat, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

// Vite's dev server can use local video fixtures. Production copies only site assets.
const assets = new Set([
  'apple-touch-icon.png', 'lekha-icon-192.png', 'lekha-icon-512.png',
  'lekha-icon.svg', 'lekha-logo-dark.svg', 'lekha-logo.svg', 'lucide-license.txt',
  'manifest.json', 'robots.txt', 'runtime-config.js', 'sitemap.xml', '.well-known/security.txt',
  'landing/template-showcase-1.jpg', 'landing/template-showcase-2.jpg',
  ...['experiments.js', 'handler', 'handler.js', 'iframe', 'iframe.js', 'links', 'links.js']
    .map(file => '__/auth/' + file),
  ...['studio-workflow-2026-07', 'template-library-2026-07', 'templates-2026-10', 'word-placement-2026-10']
    .flatMap(name => ['jpg', 'mp4'].map(ext => 'landing/lekha-' + name + '.' + ext)),
])
const font = /^fonts\/ui\/(?:inter|plus-jakarta-sans)-(?:OFL\.txt|(?:latin|greek|cyrillic|vietnamese)(?:-ext)?-wght-normal\.woff2)$/
const directories = new Set(['', '__', '__/auth', '.well-known', 'landing', 'fonts', 'fonts/ui', 'fonts/editor'])

export async function copyPublicAssets(source, output, env = {}) {
  await cp(source, output, {
    recursive: true,
    async filter(file) {
      const relative = path.relative(source, file).split(path.sep).join('/')
      const editorFont = /^fonts\/editor\/(?:[a-z0-9-]+\.woff2|editor\.css|LICENSES\.txt)$/.test(relative)
      if (!directories.has(relative) && !assets.has(relative) && !font.test(relative) && !editorFont) return false
      const stat = await lstat(file)
      if (directories.has(relative) ? !stat.isDirectory() : !stat.isFile()) {
        throw new Error('Unsafe public asset type at ' + relative)
      }
      return true
    },
  })

  // Self-hosted redirect helpers read this endpoint. Managed Firebase hosts serve their own.
  const authDomain = env.VITE_FIREBASE_AUTH_DOMAIN
  if (authDomain && !/\.(?:firebaseapp\.com|web\.app)$/i.test(authDomain)) {
    const apiKey = env.VITE_FIREBASE_API_KEY
    const projectId = env.VITE_FIREBASE_PROJECT_ID
    if (!apiKey || !projectId) throw new Error('Missing Firebase web config for custom sign-in domain')
    const dir = path.join(output, '__', 'firebase')
    await mkdir(dir, { recursive: true })
    await writeFile(path.join(dir, 'init.json'), JSON.stringify({ apiKey, authDomain, projectId }))
  }
}
