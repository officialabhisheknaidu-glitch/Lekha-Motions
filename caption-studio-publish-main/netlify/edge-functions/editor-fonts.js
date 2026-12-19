// Only the server contacts the distributor. Never forward client headers or text.
import catalog from '../../shared/editorFontCatalog.json' with { type: 'json' }

const source = 'https://cdn.jsdelivr.net/fontsource'
const root = '/fonts/catalog/'
const allowed = new Set(Object.values(catalog).map(([slug, variable]) => slug + (variable ? ':vf' : '')))
const asset = /^([a-z0-9-]+(?::vf)?)@5\.\d{1,3}\.\d{1,3}\/[a-z0-9-]{1,64}\.woff2$/

function reply(body, type) {
  return new Response(body, { headers: {
    'content-type': type,
    'cache-control': 'public, max-age=86400',
    'netlify-cdn-cache-control': 'public, s-maxage=604800',
    'x-content-type-options': 'nosniff',
  } })
}

async function upstream(path) {
  const response = await fetch(source + path, { redirect: 'error', signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error('Unavailable font')
  return response
}

async function stylesheet(name, id, variant) {
  const response = await upstream('/css/' + id + '@5/' + variant + '.css')
  const css = await response.text()
  // Rebuild only known descriptors. No upstream HTML, imports or arbitrary URLs.
  const faces = []
  for (const [block] of css.matchAll(/@font-face\s*\{[^}]+\}/g)) {
    const file = block.match(/https:\/\/cdn\.jsdelivr\.net\/fontsource\/fonts\/([^)'"\s]+\.woff2)/)?.[1]
    const weight = block.match(/font-weight:\s*([0-9 ]+);/)?.[1]
    const range = block.match(/unicode-range:\s*([U+0-9A-Fa-f?,\s-]+);/)?.[1]
    if (!file || asset.exec(file)?.[1] !== id || !weight) continue
    faces.push('@font-face{font-family:' + JSON.stringify(name) + ';font-style:normal;font-display:swap;font-weight:' +
      weight + ';src:url(' + root + file + ') format("woff2");' + (range ? 'unicode-range:' + range + ';' : '') + '}')
  }
  if (!faces.length) throw new Error('Invalid font')
  return faces.join('\n')
}

export default async function editorFonts(request) {
  const url = new URL(request.url)
  const path = url.pathname.slice(root.length)
  const missing = () => new Response(null, { status: 404 })
  if (request.method !== 'GET' || !url.pathname.startsWith(root)) return missing()
  try {
    if (path === 'family.css') {
      const match = /^([^:]{1,100}):wght@([1-9]00(?:;[1-9]00){0,8})$/.exec(url.searchParams.get('family') || '')
      if (!match || !Object.hasOwn(catalog, match[1])) return missing()
      const [slug, variable, weights] = catalog[match[1]]
      const id = slug + (variable ? ':vf' : '')
      const selected = weights.filter(weight => match[2].split(';').includes(String(weight)))
      const variants = variable ? ['wght'] : selected.length ? selected : [weights[0]]
      const rules = await Promise.all(variants.map(variant => stylesheet(match[1], id, variant)))
      return reply(rules.join('\n'), 'text/css; charset=utf-8')
    }
    if (!allowed.has(asset.exec(path)?.[1])) return missing()
    const response = await upstream('/fonts/' + path)
    const bytes = new Uint8Array(await response.arrayBuffer())
    if (bytes.length > 24 * 1024 * 1024 || String.fromCharCode(...bytes.slice(0, 4)) !== 'wOF2') return missing()
    return reply(bytes, 'font/woff2')
  } catch {
    return new Response(null, { status: 502 })
  }
}

export const config = { path: '/fonts/catalog/*', cache: 'manual' }
