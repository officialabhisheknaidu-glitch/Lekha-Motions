import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { loadEnv, preview } from 'vite'
import { appPages, origin, publicPages } from '../src/lib/seo.js'
import { verificationTags } from './prerender.mjs'

const outDir = resolve(process.argv[2] || 'dist')
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 4178, strictPort: false, open: false },
})
const base = server.resolvedUrls.local[0]

async function request(path, status = 200) {
  const response = await fetch(new URL(path, base), { redirect: 'manual' })
  assert.equal(response.status, status, path + ' returned HTTP ' + response.status)
  return response.text()
}

try {
  for (const file of ['dev-sample.mov', 'launch-video.mp4']) {
    assert.ok(!existsSync(resolve(outDir, file)), 'Editor fixture exposed in build: ' + file)
  }
  for (const file of ['__/auth/handler', 'manifest.json', 'runtime-config.js', 'lucide-license.txt']) {
    assert.ok(existsSync(resolve(outDir, file)), 'Missing public file: ' + file)
  }
  const sitemap = await request('/sitemap.xml')
  const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1])
  assert.deepEqual(urls.sort(), Object.keys(publicPages).map(p => origin + p).sort())
  assert.ok((await request('/robots.txt')).includes('Sitemap: ' + origin + '/sitemap.xml'))
  const env = { ...loadEnv('production', process.cwd(), ''), ...process.env }
  const tokens = verificationTags(env)
  function checkContact(container, email, phone, label) {
    assert.ok(container, label + ' is missing')
    const links = [...container.querySelectorAll('a[href]')]
    assert.ok(links.some(a => a.getAttribute('href') === 'mailto:' + email && a.textContent.trim() === email),
      label + ' email link does not match the configured address')
    if (!phone) return
    const number = phone.replace(/[^+0-9]/g, '')
    assert.ok(links.some(a => a.getAttribute('href') === 'tel:' + number && a.textContent.trim() === phone),
      label + ' telephone link does not match the configured number')
  }
  const supportEmail = env.VITE_SUPPORT_EMAIL?.trim() || 'support@lekhacaptions.com'
  const titles = new Set()
  const descriptions = new Set()
  for (const url of urls) {
    const path = new URL(url).pathname
    const dom = new JSDOM(await request(path), { url })
    const doc = dom.window.document
    const one = selector => {
      const nodes = doc.querySelectorAll(selector)
      assert.equal(nodes.length, 1, path + ' must have one ' + selector)
      return nodes[0]
    }
    const title = one('title').textContent
    const description = one('meta[name="description"]').content
    assert.ok(title.length > 0 && title.length <= 60 && !titles.has(title), path + ' title')
    assert.ok(description.length > 0 && description.length <= 160 && !descriptions.has(description), path + ' description')
    titles.add(title)
    descriptions.add(description)
    assert.equal(one('meta[name="robots"]').content, 'index,follow')
    assert.equal(one('link[rel="canonical"]').href, url)
    assert.equal(one('meta[property="og:url"]').content, url)
    for (const [key, prefix] of [['property', 'og:'], ['name', 'twitter:']]) {
      const read = name => one('meta[' + key + '="' + prefix + name + '"]').content
      assert.equal(read('title'), title)
      assert.equal(read('description'), description)
      assert.ok(existsSync(resolve(outDir, '.' + new URL(read('image')).pathname)))
    }
    assert.ok(one('h1').textContent.trim())
    assert.ok(one('#initial-content').textContent.trim().length > 150, path + ' needs useful initial content')
    assert.equal(doc.querySelectorAll('#initial-content :is(button, input, select, textarea):enabled').length, 0,
      path + ' has interactive form controls before React is ready')
    for (const img of doc.images) assert.ok(img.hasAttribute('alt'), path + ' image lacks alt text')
    const graph = JSON.parse(one('script[type="application/ld+json"]').textContent)['@graph']
    const node = type => graph.find(n => n['@type'] === type)
    assert.equal(node(path === '/faq' ? 'FAQPage' : 'WebPage').url, url)
    assert.ok(node('WebSite') && node('Organization'))
    if (path === '/') {
      assert.ok(node('WebApplication'))
      for (const link of urls) assert.ok([...doc.links].some(a => a.href === link), 'Missing link to ' + link)
      assert.equal(doc.querySelectorAll('meta[name="google-site-verification"], meta[name="msvalidate.01"]').length, tokens.length)
      for (const tag of tokens) assert.equal(one('meta[name="' + tag.name + '"]').content, tag.content)
    } else {
      assert.equal(node('BreadcrumbList').itemListElement.at(-1).item, url)
      one('nav[aria-label="Breadcrumb"]')
    }
    if (['/', '/pricing', '/contact', '/about'].includes(path)) {
      assert.doesNotMatch(doc.body.textContent, /most popular|every language|in any language/i)
      for (const route of ['/contact', '/pricing', '/privacypolicy', '/refundpolicy', '/termsandconditions']) {
        assert.ok([...doc.links].some(a => a.pathname === route), path + ' missing ' + route)
      }
    }
    if (path === '/contact' || path === '/refundpolicy') {
      one('a[href="/helpandsupport?topic=refund"]')
    }
    const seller = doc.querySelector('footer address')
    checkContact(seller, supportEmail, env.VITE_SUPPORT_PHONE?.trim(), path + ' customer care')
    for (const field of ['VITE_LEGAL_BUSINESS_NAME', 'VITE_LEGAL_BUSINESS_ADDRESS']) {
      if (env[field]?.trim()) assert.ok(seller.textContent.includes(env[field].trim()), path + ' missing ' + field)
    }
    if (path === '/contact') {
      const officer = [...doc.querySelectorAll('main strong')].find(el => el.textContent.startsWith('Grievance Officer'))
      checkContact(officer?.parentElement, env.VITE_GRIEVANCE_EMAIL?.trim() || supportEmail,
        env.VITE_GRIEVANCE_PHONE?.trim(), 'Grievance officer')
      if (env.VITE_GRIEVANCE_OFFICER_NAME?.trim()) {
        assert.ok(officer.textContent.includes(env.VITE_GRIEVANCE_OFFICER_NAME.trim()), 'Missing officer name')
      }
      one('a[href="/helpandsupport?topic=complaint"]')
      one('a[href="/helpandsupport?privacy=grievance"]')
      assert.ok(doc.body.textContent.includes('Grievance Officer'))
    }
    if (path === '/') {
      const demos = doc.querySelectorAll('#templates video')
      assert.equal(demos.length, 2)
      for (const video of demos) {
        assert.equal(video.preload, 'none')
        assert.ok(!video.hasAttribute('poster') && !video.hasAttribute('src') && !video.querySelector('source[src]'),
          'below-fold demo media must wait until the visitor scrolls to it')
      }
    }
    if (path === '/pricing') {
      one('#pricing')
      assert.ok(doc.body.textContent.includes('do not auto-renew'))
      assert.ok(doc.body.textContent.includes('365 days'))
    }
    if (['/termsandconditions', '/refundpolicy', '/privacypolicy'].includes(path)) {
      assert.ok(doc.body.textContent.includes('no automatic expiry'))
      assert.doesNotMatch(doc.body.textContent, /permanently removes your data/i)
    }
    if (path === '/faq') {
      const answers = [...doc.querySelectorAll('details')]
      const questions = node('FAQPage').mainEntity
      assert.equal(questions.length, answers.length)
      assert.ok(questions.length)
      questions.forEach((q, i) => {
        assert.ok(answers[i].querySelector('summary').textContent.includes(q.name))
        assert.equal(answers[i].querySelector('p').textContent, q.acceptedAnswer.text)
      })
    }
    for (const el of doc.querySelectorAll('script[src],img[src],link[rel="stylesheet"],video[poster]')) {
      const asset = new URL(el.src || el.href || el.poster, url)
      if (asset.origin === origin) assert.ok(existsSync(resolve(outDir, '.' + asset.pathname)), asset.pathname)
    }
    dom.window.close()
  }

  for (const path of [...Object.keys(appPages), '/Dashboard?entry=editor', '/UserAccount', '/AdminOps', '/missing/seo-probe']) {
    const missing = path.startsWith('/missing/')
    const dom = new JSDOM(await request(path, missing ? 404 : 200))
    const doc = dom.window.document
    assert.equal(doc.querySelector('meta[name="robots"]')?.content, 'noindex,nofollow', path)
    assert.equal(doc.querySelector('link[rel="canonical"], script[type="application/ld+json"]'), null)
    if (missing) assert.equal(doc.querySelector('h1')?.textContent, '404')
    else assert.ok(doc.querySelector('#root') && doc.querySelector('script[type="module"]'), path)
    dom.window.close()
  }
  await request('/assets/nonexistent-seo-probe.js', 404)
  await request('/runtime-config.js')
  console.log('SEO passed for ' + urls.length + ' public pages, app deep links, robots, sitemap and 404s.')
} finally {
  await server.close()
}
