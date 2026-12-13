import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { appPages, origin, publicPages, updateDocumentHead } from '../src/lib/seo.js'

// Compile only the public routes with the same Vite mode, aliases and asset
// hashing as the browser build. Never publish the Node renderer in dist.
async function loadRenderer(root, mode) {
  const parent = resolve(root, 'node_modules/.vite')
  await mkdir(parent, { recursive: true })
  const outDir = await mkdtemp(join(parent, 'public-render-'))
  try {
    await build({
      root, configFile: false, mode, publicDir: false, logLevel: 'error', plugins: [react()],
      resolve: { alias: { '@': resolve(root, 'src') } },
      build: {
        ssr: resolve(root, 'scripts/render-public.jsx'), outDir, emptyOutDir: false,
        rollupOptions: { output: { entryFileNames: 'render.mjs' } },
      },
    })
    return (await import(pathToFileURL(join(outDir, 'render.mjs')).href)).renderPage
  } finally {
    await rm(outDir, { recursive: true, force: true })
  }
}

export function verificationTags(env) {
  const tags = []
  for (const [key, name] of [
    ['GOOGLE_SITE_VERIFICATION', 'google-site-verification'],
    ['BING_SITE_VERIFICATION', 'msvalidate.01'],
  ]) {
    const content = String(env[key] || '').trim()
    if (!content) continue
    if (!/^[a-zA-Z0-9_-]{8,256}$/.test(content)) throw new Error(key + ' must contain just the public verification token')
    tags.push({ name, content })
  }
  return tags
}

function attachRouteCss(doc, manifest, route) {
  const seen = new Set()
  function visit(key) {
    if (seen.has(key)) return
    seen.add(key)
    const chunk = manifest[key]
    if (!chunk) throw new Error('Missing client manifest entry ' + key)
    for (const dependency of chunk.imports || []) visit(dependency)
    for (const css of chunk.css || []) {
      if (doc.head.querySelector('link[href="/' + css + '"]')) continue
      const link = doc.createElement('link')
      link.rel = 'stylesheet'
      link.href = '/' + css
      link.crossOrigin = 'anonymous'
      doc.head.appendChild(link)
    }
  }
  const page = route === '/' ? 'home' : route.slice(1)
  const key = Object.keys(manifest).find(k => k.toLowerCase() === 'src/pages/' + page + '.jsx')
  if (key) visit(key)
}

export async function prerender({ root, dir, mode, env }) {
  const [render, shell, sitemap, manifestText] = await Promise.all([
    loadRenderer(root, mode), readFile(join(dir, 'index.html'), 'utf8'),
    readFile(join(dir, 'sitemap.xml'), 'utf8'), readFile(join(dir, '.vite/manifest.json'), 'utf8'),
  ])
  const manifest = JSON.parse(manifestText)
  const listed = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1])
  const paths = Object.keys(publicPages)
  if (JSON.stringify(listed.sort()) !== JSON.stringify(paths.map(path => origin + path).sort())) {
    throw new Error('Public route metadata must match public/sitemap.xml exactly')
  }
  const verification = verificationTags(env)
  for (const pathname of [...paths, ...Object.keys(appPages), '/404']) {
    const dom = new JSDOM(shell, { url: origin + pathname })
    const doc = dom.window.document
    updateDocumentHead(doc, pathname)
    if (pathname === '/') {
      for (const { name, content } of verification) {
        doc.head.appendChild(Object.assign(doc.createElement('meta'), { name, content }))
      }
    }
    if (publicPages[pathname] || pathname === '/404') {
      attachRouteCss(doc, manifest, pathname)
      const initial = doc.createElement('div')
      initial.id = 'initial-content'
      initial.innerHTML = render(pathname)
      // Static controls have no handlers. Keep links and FAQ disclosures usable,
      // but do not accept a click or input that the React mount would discard.
      for (const control of initial.querySelectorAll('button, input, select, textarea')) {
        control.disabled = true
      }
      // Motion's server output contains the start frame. Show the actual
      // text without JS and leave the interactive animations to React.
      for (const el of initial.querySelectorAll('[style]')) {
        if (el.style.opacity === '0') {
          for (const key of ['opacity', 'transform', 'filter']) el.style.removeProperty(key)
        }
      }
      for (const a of initial.querySelectorAll('a[href]')) {
        const url = new URL(a.href, origin)
        if (url.origin === origin && publicPages[url.pathname.toLowerCase()]) {
          a.setAttribute('href', url.pathname.toLowerCase() + url.search + url.hash)
        }
      }
      if (initial.querySelectorAll('h1').length !== 1 || !initial.querySelector('h1')?.textContent.trim()) {
        throw new Error('Expected one public H1 at ' + pathname)
      }
      doc.getElementById('root').before(initial)
    }
    const fileName = pathname === '/' ? 'index.html' : pathname.slice(1) + '.html'
    await writeFile(join(dir, fileName), dom.serialize())
    dom.window.close()
  }
  console.log('[seo] Rendered ' + paths.length + ' public pages, private noindex shells and 404.html')
}
