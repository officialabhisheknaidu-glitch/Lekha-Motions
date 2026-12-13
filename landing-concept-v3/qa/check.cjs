// Run from the preview root with Playwright and axe-core available on NODE_PATH.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  assert = require('node:assert/strict')
const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4174/'
const catalog = require('./catalog.json')
const results = { widths: [], errors: [], checks: [], axe: {}, inputs: [] }
const pass = (s) => {
  console.log(s)
  results.checks.push(s)
}
const report = () => fs.writeFileSync('validation-report.json', JSON.stringify(results, null, 2))
async function inspect(p, w) {
  const failed = await p.evaluate(() => {
    const issues = []
    const width = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth > width) issues.push('body')
    for (const e of document.querySelectorAll(
      'a,button:not(.reel),h1,h2,select,table,td,th,summary,input,article,p,.line,#caption',
    )) {
      const r = e.getBoundingClientRect()
      if (!r.width || e.closest('.reel') || e.matches('.skip')) continue
      if (
        r.left < -0.5 ||
        r.right > width + 0.5 ||
        (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && e.tagName !== 'SELECT')
      )
        issues.push(e.id || e.className || e.tagName)
    }
    const rects = [
      ...document.querySelectorAll(
        'header a,header button,.actions .btn,.toggle button,.presets button,.fields select',
      ),
    ]
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.width)
    if (
      rects.some((a, i) =>
        rects
          .slice(i + 1)
          .some(
            (b) =>
              a.right > b.left + 0.5 &&
              a.left < b.right - 0.5 &&
              a.top < b.bottom - 0.5 &&
              a.bottom > b.top + 0.5,
          ),
      )
    )
      issues.push('intersection')
    return issues
  })
  results.widths.push({ w, layout: failed })
  if (failed.length) console.log(w, failed)
}
async function audit(p, w) {
  await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const a = await p.evaluate(async () => {
    const a = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return {
      version: axe.version,
      passes: a.passes.length,
      manual: a.incomplete.map((v) => v.id),
      violations: a.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    }
  })
  results.axe[w] = a
  console.log(w, JSON.stringify(a).slice(0, 700))
}
function watch(p) {
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => results.errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') results.errors.push(e.text().slice(0, 210))
  })
  p.on('response', (r) => {
    if (r.status() >= 400) results.errors.push(r.url() + ':' + r.status())
  })
  p.on('request', (r) => {
    if (!r.url().startsWith(url) && !r.url().startsWith('file:'))
      results.errors.push('external ' + r.url())
  })
}
async function load(p, addr = url) {
  watch(p)
  await p.addInitScript(() => {
    window.events = []
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.interactionId) window.events.push(e.duration)
    }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
  })
  await p.goto(addr)
  for(const selector of ['#clip','.movies']){
    await p.locator(selector).scrollIntoViewIfNeeded()
    await p.waitForFunction(s=>!!document.querySelector(s),selector==='#clip'?'#clip[poster]':'.movies img[src]')
  }
  await p.evaluate(()=>scrollTo(0,0))
  await p.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto'
    await document.fonts.ready
    await Promise.all(
      [...document.images].filter(img=>img.hasAttribute('src')).map((img) => {
        img.loading = 'eager'
        return img.decode()
      }),
    )
  })
}
async function checkControls(p, w) {
  const el = (s) => p.locator(s),
    click = (s) => el(s).click(),
    val = (s, a) => el(s).getAttribute(a)
  await p.keyboard.press('Tab')
  assert(await el('.skip').evaluate((e) => e === document.activeElement))
  if (w < 800) {
    await click('#menu')
    assert(await el('nav').isVisible())
    await p.keyboard.press('Escape')
    assert(!(await el('nav').isVisible()))
    await click('#menu')
  }
  await click('nav a[href="#playground"]')
  assert(p.url().endsWith('#playground'))
  assert(
    await p.evaluate(() =>
      Array.from(document.querySelectorAll('a[href^="#"]')).every((e) => document.querySelector(e.hash)),
    ),
  )
  await p.evaluate(() => scrollTo(0, 0))
  await click('.next')
  assert.equal(await el('#scene').textContent(), 'Personal brands')
  await click('.prev')
  await el('.studio').focus()
  await p.keyboard.press('ArrowLeft')
  assert.equal(await el('#scene').textContent(), 'Travel vlogs')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Space')
  assert.match(await el('.studio .purpose').textContent(), /^Play/)
  pass(w + ' skip focus, navigation, reel, keyboard')
  await click('#playClip')
  await p.waitForFunction(() => document.querySelector('#clip').currentTime > 0.26)
  await click('#playClip')
  assert(await el('#clip').evaluate((v) => v.paused))
  await el('#seek').focus()
  await p.keyboard.press('End')
  console.log(
    'end',
    await p.evaluate(() => [
      document.querySelector('#caption').textContent,
      document.querySelector('#seek').value,
      document.querySelector('#clip').currentTime,
    ]),
  )
  assert.match(await el('#caption').textContent(), /breath/)
  for (let i = 0; i < 4; i++) {
    await el('.presets button').nth(i).click()
    assert.equal(await val('#caption', 'data-look'), String(i))
  }
  await el('#font').selectOption('SerifFace')
  await el('#motion').selectOption('rise')
  await el('#position').selectOption('32')
  await el('#size').focus()
  await p.keyboard.press('End')
  await p.evaluate(() => {
    for (const [id, color] of [
      ['color', '#ffeecc'],
      ['accent', '#ff3344'],
    ]) {
      const e = document.getElementById(id)
      e.value = color
      e.dispatchEvent(new Event('input'))
    }
  })
  await click('#emphasis')
  assert(
    await el('#caption').evaluate(
      (e) =>
        e.classList.contains('plain') &&
        e.style.top === '32%' &&
        e.style.fontSize === '12cqw' &&
        e.style.color === 'rgb(255, 238, 204)' &&
        e.style.getPropertyValue('--accent') === '#ff3344' &&
        e.dataset.motion === 'rise',
    ),
  )
  await click('#compare')
  assert(!(await el('#caption').isVisible()))
  await click('#compare')
  const problems = await p.evaluate(() => {
    const issues = []
    const lang = document.querySelector('#language'),
      cap = document.querySelector('#caption')
    const seek = document.querySelector('#seek'),
      box = document.querySelector('.phone').getBoundingClientRect()
    for (const position of ['32', '50', '67'])
      for (const option of lang.options) {
        document.querySelector('#position').value = position
        lang.value = option.value
        lang.dispatchEvent(new Event('input'))
        for (const t of [1, 5, 9]) {
          seek.value = t
          seek.dispatchEvent(new Event('input'))
          const r = cap.getBoundingClientRect()
          if (
            r.top < box.top + 61 ||
            r.bottom > box.bottom - 65 ||
            r.width < 1 ||
            cap.scrollWidth > cap.clientWidth + 1
          )
            issues.push([lang.value, t, r.height])
        }
      }
    return issues
  })
  results['captionBounds' + w] = problems
  if (w === 390) {
    await el('#language').selectOption('ar')
    await el('.phone').screenshot({ path: 'screenshots/arabic.jpg', quality: 93 })
  }
  await el('#language').selectOption('ar')
  assert.equal(await val('#caption', 'dir'), 'rtl')
  await click('#reset')
  await click('#playClip')
  await p.waitForTimeout(200)
  await el('#languages').scrollIntoViewIfNeeded()
  await p.waitForFunction(() => document.querySelector('#clip').paused)
  for (let i = 0; i < 8; i++) await el('.langs button').nth(i).click()
  assert.equal(await val('#phrase', 'lang'), 'bn')
  pass(
    w +
      ' sample playback, seek, presets, formatting, compare, reset, offscreen pause, language buttons, RTL',
  )
  for (let i = 0; i < 4; i++) {
    await el('#steps button').nth(i).click()
    await click('#showStep')
    await p.waitForFunction(() => {
      const v = document.querySelector('#cinema video')
      return !v.paused && v.readyState >= 2 && v.currentTime > 1
    })
    assert((await el('#cinema video').evaluate((v) => v.currentTime)) >= [1.4, 1.7, 7.7, 15.1][i])
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => !document.querySelector('#cinema video').hasAttribute('src'))
  }
  await click('.hero [data-film]')
  await p.waitForFunction(() => document.querySelector('#cinema video').currentTime > 0.2)
  await click('#cinema button')
  pass(w + ' both films, four chapters, playback, Escape and close')
  await click('#comparePlans summary')
  if (w === 390)
    await el('#comparePlans').screenshot({ path: 'screenshots/comparison.jpg', quality: 92 })
  assert.equal(await val('#period button:last-child', 'aria-pressed'), 'true')
  for (const annual of [1, 0])
    for (const usd of [0, 1]) {
      await el('#period button').nth(annual).click()
      await el('#currency button').nth(usd).click()
      for (const [i, n] of ['starter', 'creator', 'pro'].entries()) {
        const a = el('article').nth(i)
        const plan = catalog[n + (annual ? '_yearly' : '')],
          key = usd ? 'usd_cents' : 'inr_paise'
        const price =
          (usd ? '$' : '₹') +
          (plan[key] / 100).toLocaleString('en-US', { minimumFractionDigits: usd ? 2 : 0 })
        assert((await a.innerText()).includes(price))
        assert((await a.innerText()).includes(plan.credits.toLocaleString('en-US') + ' video credits'))
        if (annual)
          assert(
            (await a.innerText()).includes(
              Math.round((1 - plan[key] / (12 * catalog[n][key])) * 100) + '%',
            ),
          )
        assert.equal(
          await el('tbody tr:first-child td')
            .nth(i + 1)
            .innerText(),
          price,
        )
        assert.equal(
          await el('tbody tr:nth-child(3) td')
            .nth(i + 1)
            .innerText(),
          String(plan.daily_limit ?? 'No cap'),
        )
      }
    }
  pass(w + ' all 12 paid price/credit combinations, annual calculations, comparison rows')
  for (const s of await el('.questions summary').all()) {
    await s.focus()
    await p.keyboard.press('Enter')
    assert(await s.evaluate((e) => e.parentElement.open))
    await p.keyboard.press('Space')
  }
  const urls = await el('a[href^="https://"]').evaluateAll((els) => els.map((a) => a.href))
  assert(
    urls.every((h) =>
      /^https:\/\/lekhacaptions\.com\/(Dashboard\?entry=editor|(help|terms|status|privacy|refund)\/)$/.test(
        h,
      ),
    ),
  )
  await el('article a').first().click()
  assert.equal(await val('#leave a', 'href'), 'https://lekhacaptions.com/Dashboard?entry=editor')
  await p.keyboard.press('Escape')
  assert(
    await el('article a')
      .first()
      .evaluate((e) => document.activeElement === e),
  )
  pass(w + ' six keyboard FAQs, CTA destinations, disclosure and focus return')
  results.inputs.push({
    width: w,
    ...(await p.evaluate(() => ({
      eventsAtLeast16ms: window.events.length,
      slowestMs: Math.max(...window.events, 0),
    }))),
  })
}
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] })
  results.browser = b.version()
  for (const w of [1440, 390, 320, 360, 430, 768, 1024, 1920]) {
    const p = await b.newPage({ viewport: { width: w, height: w > 900 ? 960 : 844 }, hasTouch: w < 800 })
    await load(p)
    await p.waitForTimeout(850)
    if (w === 1440 || w === 390) {
      await p.screenshot({
        path: 'screenshots/' + (w === 1440 ? 'desktop' : 'mobile') + '.jpg',
        quality: 91,
        fullPage: true,
      })
      for (const s of ['playground', 'workflow', 'languages', 'pricing', 'faq']) {
        if (w === 1440)
          await p.locator('#' + s).screenshot({ path: 'screenshots/' + s + '.jpg', quality: 90 })
      }
      await p.evaluate(() => scrollTo(0, 0))
      await audit(p, w)
    }
    await p.evaluate(() => {
      document.querySelector('#comparePlans').open = true
    })
    await inspect(p, w)
    await p.evaluate(() => {
      document.querySelector('#comparePlans').open = false
    })
    if ([390, 1440, 320].includes(w)) await checkControls(p, w)
    await p.close()
    report()
  }
  const p = await b.newPage({ reducedMotion: 'reduce' })
  await load(p, require('url').pathToFileURL(path.resolve('index.html')).href)
  assert(
    await p.evaluate(
      () =>
        document.querySelector('.studio .purpose').textContent.startsWith('Play') &&
        getComputedStyle(document.documentElement).scrollBehavior === 'auto' &&
        getComputedStyle(document.querySelector('.hot')).animationName === 'none',
    ),
  )
  assert(
    await p.evaluate(() => [...document.fonts].find((f) => f.family === 'Display').status === 'loaded'),
  )
  await p.click('#playClip')
  await p.waitForFunction(() => document.querySelector('#clip').currentTime > 0.15)
  pass('file URL, reduced motion and local video')
  report()
  console.log(JSON.stringify(results.errors), results.captionBounds320)
  await b.close()
})().catch((e) => {
  console.error(e)
  results.failure = String(e)
  report()
  process.exit(1)
})
