import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import puppeteer from 'puppeteer'
import { execFileSync } from 'node:child_process'

// Real Dashboard and upload window with isolated auth and API doubles: the
// upload starts on file pick, the storage link is never downloaded for
// playback, refusals stop before any bytes move, and an abandoned upload is
// deleted. No credentials, provider requests, charges or production writes.
const port = 4188
const origin = `http://127.0.0.1:${port}`
const server = await createServer({
  configFile: false, envDir: false,
  plugins: [react()],
  resolve: { alias: [
    { find: '@/lib/AuthContext', replacement: resolve('e2e/fixtures/editorAuth.jsx') },
    { find: '@/context/AuthContext', replacement: resolve('e2e/fixtures/editorAuth.jsx') },
    { find: '@/lib/firebase', replacement: resolve('e2e/fixtures/editorFirebase.js') },
    { find: '@', replacement: resolve('src') },
  ] },
  define: { 'import.meta.env.VITE_API_BASE_URL': '""', 'import.meta.env.VITE_LOCAL_API_RETRY_MS': '"0"' },
  server: { host: '127.0.0.1', port, strictPort: true,
    watch: { ignored: ['**/test-artifacts/**', '**/marketing/**', '**/landing-next/**'] } },
})
await server.listen()
const browser = await puppeteer.launch({ headless: true, args: process.env.CI ? ['--no-sandbox'] : [] })
const workDir = await mkdtemp(join(tmpdir(), 'lekha-upload-journey-'))
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1100, hasTouch: true })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))

let fileId = '123e4567-e89b-12d3-a456-426614174111'
let calls = []
let refuseInit = false
let holdProcessing = false
let failProcessing = false
let pendingProcess = null
const savedProjects = new Map()
let lastSaveAt = 0
const caption = { text: 'hello bright world', start_time: 0, end_time: 1, words: [{ word: 'hello', start: 0, end: 0.3 }, { word: 'bright', start: 0.3, end: 0.6 }, { word: 'world', start: 0.6, end: 1 }] }

await page.setRequestInterception(true)
page.on('request', async (request) => {
  const url = new URL(request.url())
  if (url.hostname !== '127.0.0.1' && !['data:', 'blob:'].includes(url.protocol)) return request.abort()
  const body = request.postData()
  calls.push({ method: request.method(), path: url.pathname, body: body && body.startsWith('{') ? JSON.parse(body) : null })
  if (url.pathname === '/test-storage-session') return request.respond({ status: 200, contentType: 'application/json', body: '{}' })
  if (!url.pathname.startsWith('/api/')) return request.continue()
  let payload = { success: true }
  let status = 200
  if (url.pathname === '/api/uploads/init') {
    if (refuseInit) { status = 403; payload = { detail: 'Your plan allows videos up to 120s. This video is 170s long.' } }
    else payload = { success: true, direct_upload_available: true, file_id: fileId, upload_url: `${origin}/test-storage-session`, expires_at: 'later' }
  } else if (url.pathname === '/api/uploads/complete') payload = { success: true, file_id: fileId, upload_state: 'pending_scan', raw_url: `/api/media/upload/${fileId}?token=t` }
  else if (url.pathname === '/api/uploads/discard') payload = { success: true, file_id: fileId }
  else if (url.pathname === '/api/process') {
    if (holdProcessing) { pendingProcess = request; return }
    if (failProcessing) { status = 422; payload = { detail: 'Fixture transcription refused' } }
    else payload = { success: true, captions: [caption], detected_language: 'english' }
  }
  else if (url.pathname === '/api/caption-emotions') payload.lines = []
  else if (url.pathname === '/api/editor-preferences/load') payload.preferences = { revision: 0, brand_kits: [], glossary_terms: [] }
  else if (url.pathname === '/api/editor-preferences/save') payload.preferences = { revision: 1, brand_kits: [], glossary_terms: [] }
  else if (url.pathname === '/api/draft/load') payload = { revision: 0, draft: null }
  else if (url.pathname === '/api/draft/save' || url.pathname === '/api/projects/save') {
    const submitted = JSON.parse(body)
    const projectId = submitted.project_id || 'current'
    savedProjects.set(projectId, submitted.draft)
    lastSaveAt = Date.now()
    payload = { success: true, revision: 1, project_id: projectId, draft: submitted.draft }
  }
  else if (url.pathname === '/api/projects/list') payload.projects = []
  else if (url.pathname === '/api/workspaces') payload.workspaces = []
  else if (url.pathname === '/api/fonts') payload = { fonts: [] }
  else if (url.pathname === '/api/audio-analysis') payload.audio_analysis = { samples: Array(1200).fill(0) }
  else if (url.pathname.includes('analytics')) payload = { success: true }
  else { status = 404; payload = { detail: `Unexpected local test API: ${url.pathname}` } }
  return request.respond({ status, contentType: 'application/json', body: JSON.stringify(payload) })
})

const called = (path) => calls.filter((call) => call.path === path)
const textClick = async (text) => {
  await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((el) => el.textContent.trim() === label), {}, text)
  await page.evaluate((label) => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === label).click(), text)
}
const openUploadWindow = async () => {
  await page.goto(`${origin}/e2e/fixtures/editor.html`)
  await page.evaluate(() => localStorage.clear())
  await page.goto(`${origin}/e2e/fixtures/editor.html`)
  await textClick('Upload Video')
  await page.waitForSelector('[role=dialog] input[type=file]')
}
const pickFile = async (path) => {
  const input = await page.$('[role=dialog] input[type=file]')
  await input.uploadFile(path)
}

try {
  // A short, genuinely playable clip so the browser can read its length and play it.
  await page.goto(`${origin}/e2e/fixtures/editor.html`)
  // MediaRecorder's streaming WebM can report Infinity duration. A finalized
  // MP4 gives this upload test deterministic metadata and genuine playback.
  const clipPath = join(workDir, 'fixture.mp4')
  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'testsrc2=s=64x112:r=10:d=1.2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', clipPath], { stdio: 'pipe', windowsHide: true })

  // 1. The upload starts on file pick and finishes before Generate is pressed.
  await openUploadWindow()
  calls = []
  await pickFile(clipPath)
  await page.waitForFunction(() => document.body.textContent.includes('Generate Captions'))
  for (let wait = 0; wait < 100 && !called('/api/uploads/complete').length; wait += 1) await new Promise((done) => setTimeout(done, 100))
  assert.equal(called('/api/uploads/complete').length, 1, 'the upload finishes while settings are chosen')
  const declared = called('/api/uploads/init')[0].body.duration_seconds
  assert.ok(declared > 0 && declared < 5, `the browser declares the clip length to the server (got ${declared})`)
  assert.ok(called('/test-storage-session').some((call) => call.method === 'PUT'), 'bytes go straight to storage')
  assert.equal(called('/api/process').length, 0, 'nothing is transcribed before Generate')
  assert.equal(await page.$eval('[aria-label="Speech focus"]', select => select.value), 'main')

  await textClick('Generate Captions')
  await page.waitForFunction((text) => document.body.textContent.includes(text), { timeout: 60000 }, caption.text)
  assert.equal(called('/api/uploads/init').length, 1, 'Generate reuses the upload instead of starting another')
  assert.equal(called('/api/process')[0].body.language, 'auto')
  assert.equal(called('/api/process')[0].body.speech_focus, 'main')
  await page.waitForSelector('video', { timeout: 60000 })
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 1, { timeout: 30000 })
  assert.match(await page.$eval('video', (video) => video.currentSrc || video.src), /^blob:/, 'the editor plays the file from the device')
  assert.equal(calls.filter((call) => call.path.startsWith('/api/media/upload/')).length, 0, 'playback never downloads the storage copy')
  assert.equal(called('/api/uploads/discard').length, 0, 'a used upload is never discarded')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('captionEditorState') || '{}').videoUrl || ''), `/api/media/upload/${fileId}?token=t`, 'saved drafts keep the storage link, not the device-only link')

  // Exercise the actual uploaded video and real editor panels at phone size.
  await page.setViewport({ width: 390, height: 844, hasTouch: true })
  await page.waitForSelector('[data-mobile-dock]')
  await page.evaluate(() => document.querySelector('button[aria-label="Skip guide"]')?.click())
  const frameBox = () => page.$eval('.lekha-video-frame', el => {
    const { x, y, width, height } = el.getBoundingClientRect()
    return { x, y, width, height }
  })
  const settled = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const openTab = async (label) => {
    const button = await page.evaluateHandle(name => [...document.querySelectorAll('[data-mobile-dock] nav button')]
      .find(node => node.textContent.trim() === name), label)
    await button.asElement().click()
    await button.dispose()
    await page.waitForSelector(`section[aria-label="${label} tools"]`, { visible: true })
    await settled()
  }
  const checkPreview = async (label) => {
    await page.waitForFunction(() => {
      const panel = document.querySelector('#mobile-tool-panel')
      return panel && getComputedStyle(panel).opacity === '1'
    })
    const layout = await page.evaluate(() => {
      const frame = document.querySelector('.lekha-video-frame')
      const panel = document.querySelector('#mobile-tool-panel')
      const play = document.querySelector('[data-mobile-dock] button[aria-label="Play"]')
      const rect = frame.getBoundingClientRect()
      const tools = panel.getBoundingClientRect()
      const hit = (el, y) => {
        const box = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height * y))
      }
      return {
        visible: rect.width > 70 && rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight,
        separate: rect.bottom <= tools.top || rect.right <= tools.left,
        unobstructed: [0.05, 0.75, 0.95].every(y => hit(frame, y)),
        playable: !!play && hit(play, 0.5),
        reachable: hit(panel.querySelector('[aria-label="Close panel"]'), 0.5) && tools.bottom <= innerHeight,
      }
    })
    for (const [name, ok] of Object.entries(layout)) assert.ok(ok, label + ' should be ' + name)
  }
  await settled()
  const before = await frameBox()
  let editingFrame
  for (const label of ['Captions', 'Style', 'Text', 'Animate', 'Layers', 'Timeline', 'Templates']) {
    await openTab(label)
    await checkPreview(label)
    editingFrame ??= await frameBox()
    assert.deepEqual(await frameBox(), editingFrame, label + ' keeps the preview stable when switching tools')
    if (label === 'Captions') {
      const seek = '[data-mobile-dock] [aria-label="Seek"]'
      await page.waitForFunction(selector => Number(document.querySelector(selector)?.getAttribute('aria-valuemax')) > 1, {}, seek)
      await page.click('[data-mobile-dock] [aria-label="Play"]')
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0.1)
      await page.waitForFunction(() => document.querySelector('video').ended)
      await page.focus(seek)
      await page.keyboard.press('Home')
      await page.waitForFunction(() => document.querySelector('video').currentTime === 0)
      await checkPreview('Playback and seeking')
    }
  }
  const card = '[data-mobile-dock] [data-template-card-id]'
  await page.waitForSelector(card, { visible: true })
  const picked = await page.$eval(card, node => node.dataset.templateCardId)
  await page.click(card)
  await page.waitForSelector('[data-mobile-dock] section', { hidden: true, timeout: 5000 })
  await page.waitForFunction(id => JSON.parse(localStorage.getItem('captionEditorState')).captionStyle.template_20_id === id, {}, picked)
  await settled()
  assert.deepEqual(await frameBox(), before, 'template selection returns to the same frame')
  await openTab('Templates')
  await page.click('[data-mobile-dock] [title="Reset primary"]')
  await checkPreview('Template color adjustment')
  await textClick('None')
  await page.waitForSelector('#mobile-tool-panel', { hidden: true })

  await openTab('Style')
  await page.waitForSelector('[data-style-panel] button')
  await page.evaluate(() => [...document.querySelectorAll('[data-style-panel] button')]
    .find(button => button.textContent.trim() === 'Templates').click())
  const advanced = '[data-mobile-dock] [data-template-kind="advanced"]'
  await page.waitForSelector(advanced)
  const styleId = await page.$eval(advanced, node => node.dataset.templateCardId)
  await page.click(advanced)
  await page.waitForSelector('#mobile-tool-panel', { hidden: true, timeout: 5000 })
  await page.waitForFunction(id => JSON.parse(localStorage.getItem('captionEditorState')).captionStyle.template_id === id, {}, styleId)
  await settled()
  assert.deepEqual(await frameBox(), before, 'Style gallery also restores the preview')

  const savedLook = () => page.evaluate(() => {
    const draft = JSON.parse(localStorage.getItem('captionEditorState'))
    return { captions: draft.captions, style: draft.captionStyle }
  })
  const appliedId = () => page.evaluate(() => document.querySelector('.lekha-video-frame [data-applied-template-id]')?.dataset.appliedTemplateId || '')
  for (const [width, height] of [[390, 844], [320, 568], [667, 375]]) {
    await page.setViewport({ width, height, hasTouch: true })
    for (const gallery of ['Templates', 'Style']) {
      await openTab(gallery)
      if (gallery === 'Style') await textClick('Templates')
      await page.waitForSelector(card)
      const baseline = await savedLook()
      const baselineCanvas = await appliedId()
      const requestsBefore = called('/api/caption-emotions').length
      await textClick('Preview more')
      const selector = gallery === 'Style' ? advanced : card
      const choices = await page.evaluate(selector => [...document.querySelectorAll(selector)].slice(0, 2).map(node => node.dataset.templateCardId), selector)
      let chosen
      for (const id of choices) {
        chosen = id
        const target = selector + '[data-template-card-id="' + id + '"]'
        await page.tap(target)
        await page.waitForFunction(selector => document.querySelector(selector)?.getAttribute('aria-pressed') === 'true', {}, target)
        await checkPreview(width + ' ' + gallery + ' comparison')
        assert.deepEqual(await savedLook(), baseline, 'Trying a look never changes the draft')
        if (gallery === 'Templates') assert.equal(await appliedId(), id, 'Video paints the selected trial')
      }
      await textClick('Original')
      assert.equal(await appliedId(), baselineCanvas, 'Original shows the unchanged project')
      await page.waitForFunction(() => [...document.querySelectorAll('header button')].find(button => button.textContent === 'Apply')?.disabled)
      await textClick('Preview')
      if (gallery === 'Templates') assert.equal(await appliedId(), chosen)
      await new Promise(done => setTimeout(done, 2800))
      assert.deepEqual(await savedLook(), baseline, 'Trial remains outside autosave')
      assert.equal(called('/api/caption-emotions').length, requestsBefore, 'Comparisons do not request analysis')
      await textClick('Cancel')
      assert.deepEqual(await savedLook(), baseline, 'Cancel restores all words and styles')
      assert.equal(await appliedId(), baselineCanvas)
      await textClick('Preview more')
      await page.tap(selector + '[data-template-card-id="' + chosen + '"]')
      await textClick('Apply')
      await page.waitForSelector('#mobile-tool-panel', { hidden: true })
      const field = gallery === 'Style' ? 'template_id' : 'template_20_id'
      await page.waitForFunction((field, id) => JSON.parse(localStorage.getItem('captionEditorState')).captionStyle[field] === id, {}, field, chosen)
      await page.tap('button[aria-label="Undo"]')
      await page.waitForFunction(style => {
        const current = JSON.parse(localStorage.getItem('captionEditorState')).captionStyle
        return current.template_id === style.template_id && current.template_20_id === style.template_20_id
      }, {}, baseline.style)
      assert.deepEqual(await savedLook(), baseline, 'A single undo reverses the chosen look')
    }
  }

  await page.setViewport({ width: 320, height: 568, hasTouch: true })
  await openTab('Templates')
  await checkPreview('Small phone')
  await page.setViewport({ width: 667, height: 375, hasTouch: true })
  await settled()
  await checkPreview('Rotated phone')
  await page.click('[aria-label="Close panel"]')
  await page.waitForSelector('#mobile-tool-panel', { hidden: true })
  await page.setViewport({ width: 1440, height: 1100, hasTouch: true })
  await page.waitForSelector('[data-mobile-dock]', { hidden: true })

  // A replacement must not attach its media to the previous account project
  // while the provider is still processing. Wait beyond the autosave debounce.
  for (let wait = 0; wait < 100 && !savedProjects.size; wait += 1) await new Promise((done) => setTimeout(done, 100))
  // The editor saves the original project again once the video's length is
  // known (2.5 s autosave debounce). Snapshot only after that save has landed
  // and saving has gone quiet, or the late save looks like a replacement leak.
  const originalSettled = () => [...savedProjects.values()][0]?.duration > 0 && Date.now() - lastSaveAt > 3000
  for (let wait = 0; wait < 200 && !originalSettled(); wait += 1) await new Promise((done) => setTimeout(done, 100))
  assert.equal(savedProjects.size, 1, 'the original project has an account copy')
  assert.ok(originalSettled(), `the original project saves its video length before Upload New: ${JSON.stringify({ drafts: [...savedProjects.values()].map(({ duration, fileId, projectId }) => ({ duration, fileId, projectId })), quietMs: Date.now() - lastSaveAt, browser: await page.evaluate(() => ({ duration: document.querySelector('video')?.duration, storedDuration: JSON.parse(localStorage.getItem('captionEditorState') || '{}').duration })) })}`)
  const [previousId, previousDraft] = [...savedProjects][0]
  const previousJson = JSON.stringify(previousDraft)
  fileId = '123e4567-e89b-12d3-a456-426614174222'
  holdProcessing = true
  await textClick('Upload New')
  await page.waitForSelector('[role=dialog] input[type=file]')
  await pickFile(clipPath)
  await page.waitForFunction(() => document.body.textContent.includes('Generate Captions'))
  await page.select('[aria-label="Speech focus"]', 'all')
  calls = []
  await textClick('Generate Captions')
  for (let wait = 0; wait < 100 && !pendingProcess; wait += 1) await new Promise((done) => setTimeout(done, 100))
  assert.ok(pendingProcess, 'replacement transcription is held open')
  assert.equal(called('/api/process')[0].body.speech_focus, 'all', 'all-voices choice reaches the transcription job')
  await new Promise((done) => setTimeout(done, 3500))
  assert.equal(JSON.stringify(savedProjects.get(previousId)), previousJson, 'pending replacement preserves the previous cloud project')
  assert.equal(called('/api/draft/save').filter((call) => call.body.project_id === previousId).length, 0, 'no replacement request writes under the old project ID')
  holdProcessing = false
  await pendingProcess.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, captions: [caption], detected_language: 'english' }) })
  pendingProcess = null
  for (let wait = 0; wait < 200 && savedProjects.size < 2; wait += 1) await new Promise((done) => setTimeout(done, 100))
  assert.equal(savedProjects.size, 2, 'replacement saves as a separate account project')
  assert.equal(JSON.stringify(savedProjects.get(previousId)), previousJson)
  assert.equal([...savedProjects.values()].find((draft) => draft.fileId === fileId)?.captions.length, 1)

  const completedProjects = [...savedProjects].map(([id, draft]) => [id, JSON.stringify(draft)])
  const completedMedia = fileId
  // Refusing a replacement before acceptance leaves the open project intact.
  await textClick('Upload New')
  await page.waitForSelector('[role=dialog] input[type=file]')
  calls = []
  refuseInit = true
  await pickFile(clipPath)
  await page.waitForFunction(() => document.body.textContent.includes('Your plan allows videos up to 120s'))
  assert.equal(called('/test-storage-session').length, 0, 'no bytes move after a plan refusal')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('captionEditorState')).fileId), completedMedia)
  await page.keyboard.press('Escape')
  refuseInit = false

  // A provider failure after acceptance keeps a separate, retryable project;
  // neither of the completed cloud projects may acquire the failed media.
  fileId = '123e4567-e89b-12d3-a456-426614174333'
  failProcessing = true
  await textClick('Upload New')
  await page.waitForSelector('[role=dialog] input[type=file]')
  await pickFile(clipPath)
  await page.waitForFunction(() => document.body.textContent.includes('Generate Captions'))
  const failedGenerateAt = Date.now()
  await textClick('Generate Captions')
  await page.waitForFunction(() => document.body.textContent.includes('Fixture transcription refused'), { timeout: 60000 })
  await page.waitForFunction(() => !document.querySelector('[data-target-percent]'), { timeout: 15000 })
  const failedScreenMs = Date.now() - failedGenerateAt
  assert.ok(failedScreenMs < 6000, `a failed transcription closes the generating screen at once (took ${failedScreenMs} ms)`)
  for (let wait = 0; wait < 200 && ![...savedProjects.values()].some((draft) => draft.fileId === fileId); wait += 1) await new Promise((done) => setTimeout(done, 100))
  for (const [id, json] of completedProjects) assert.equal(JSON.stringify(savedProjects.get(id)), json, 'failed/refused replacement preserves each completed account project')
  const failedDraft = [...savedProjects.values()].find((draft) => draft.fileId === fileId)
  assert.ok(failedDraft, 'accepted video remains saved for transcription retry')
  assert.deepEqual(failedDraft.captions, [], 'failed replacement never inherits the preceding captions')
  failProcessing = false

  // Closing the window before Generate deletes the finished upload.
  await openUploadWindow()
  calls = []
  await pickFile(clipPath)
  for (let wait = 0; wait < 100 && !called('/api/uploads/complete').length; wait += 1) await new Promise((done) => setTimeout(done, 100))
  await page.keyboard.press('Escape')
  for (let wait = 0; wait < 50 && !called('/api/uploads/discard').length; wait += 1) await new Promise((done) => setTimeout(done, 100))
  assert.deepEqual(called('/api/uploads/discard').map((call) => call.body.file_id), [fileId], 'an abandoned upload is deleted')
  assert.equal(called('/api/process').length, 0)

  // A plan refusal stops before any bytes move and explains why.
  await openUploadWindow()
  calls = []
  refuseInit = true
  await pickFile(clipPath)
  await page.waitForFunction(() => document.body.textContent.includes('Your plan allows videos up to 120s'))
  assert.equal(called('/test-storage-session').length, 0, 'no bytes are uploaded after a refusal')
  assert.equal(called('/api/uploads/complete').length, 0)
  refuseInit = false

  assert.deepEqual(errors, [])
  console.log('Local upload journey passed: upload reuse, mobile preview, playback, seeking, both template galleries, temporary comparisons, original/cancel/apply and undo, project isolation, abandoned-upload deletion and early plan refusal.')
} catch (error) {
  console.error('Upload journey diagnostics:', errors, calls.map((call) => `${call.method} ${call.path}`).slice(-30), await page.evaluate(() => document.body.innerText.slice(0, 2500)))
  throw error
} finally {
  await browser.close()
  await server.close()
  await rm(workDir, { recursive: true, force: true })
}
