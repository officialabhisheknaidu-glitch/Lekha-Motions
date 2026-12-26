import { statSync } from 'node:fs'
import { expect, test } from '@playwright/test'


const authStorage = process.env.PLAYWRIGHT_AUTH_STORAGE || ''
const mediaFixture = process.env.PLAYWRIGHT_LARGE_UPLOAD_MEDIA || ''
const enabled = process.env.PLAYWRIGHT_LARGE_UPLOAD_JOURNEY === '1'
const interruptPercent = Math.min(
  90,
  Math.max(10, Number(process.env.PLAYWRIGHT_LARGE_UPLOAD_INTERRUPT_PERCENT || 10)),
)
const MIB = 1024 * 1024


test.describe('real near-500 MiB browser upload recovery', () => {
  test.use({ storageState: authStorage || { cookies: [], origins: [] } })
  test.skip(!enabled, 'Set PLAYWRIGHT_LARGE_UPLOAD_JOURNEY=1 only against isolated staging.')
  test.skip(!authStorage, 'Set PLAYWRIGHT_AUTH_STORAGE to an authenticated staging account.')
  test.skip(!mediaFixture, 'Set PLAYWRIGHT_LARGE_UPLOAD_MEDIA to a valid 480-500 MiB video.')

  test('page refresh resumes the same storage upload and completes', async ({ page }) => {
    test.setTimeout(30 * 60 * 1000)
    const fixtureBytes = statSync(mediaFixture).size
    expect(fixtureBytes).toBeGreaterThanOrEqual(480 * MIB)
    expect(fixtureBytes).toBeLessThanOrEqual(500 * MIB)

    await page.goto('/Dashboard?entry=editor', { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Upload Video/i }).click()
    const initResponsePromise = page.waitForResponse(response => (
      response.request().method() === 'POST' && response.url().includes('/api/uploads/init')
    ))
    await page.locator('input[type="file"]').setInputFiles(mediaFixture)
    const initResponse = await initResponsePromise
    expect(initResponse.ok()).toBeTruthy()
    const originalFileId = (await initResponse.json()).file_id
    expect(originalFileId).toBeTruthy()
    await expect(page.getByRole('heading', { name: 'Caption Settings' })).toBeVisible()
    await page.getByRole('button', { name: /Generate Captions/i }).click()
    const progress = page.getByRole('progressbar', { name: 'Caption progress' })
    await expect(progress).toBeVisible({ timeout: 30_000 })
    await expect.poll(
      async () => Number(await progress.getAttribute('data-upload-percent') || 0),
      { timeout: 15 * 60 * 1000, intervals: [1000] },
    ).toBeGreaterThanOrEqual(interruptPercent)

    // Reload aborts the browser request while preserving the upload receipt in
    // localStorage. Reselecting the same file must resume the original storage
    // session rather than create a duplicate upload.
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Upload Video/i }).click()
    const resumeResponsePromise = page.waitForResponse((response) => (
      response.request().method() === 'POST'
      && response.url().includes('/api/uploads/resume')
    ))
    // Selecting the file starts its transfer before Generate is clicked.
    await page.locator('input[type="file"]').setInputFiles(mediaFixture)
    await expect(page.getByRole('heading', { name: 'Caption Settings' })).toBeVisible()
    await page.getByRole('button', { name: /Generate Captions/i }).click()
    const resumeResponse = await resumeResponsePromise
    expect(resumeResponse.ok()).toBeTruthy()
    const resumePayload = await resumeResponse.json()
    expect(resumePayload.resumed).toBe(true)
    expect(resumePayload.file_id).toBe(originalFileId)

    await expect(page.locator('[data-caption-editor="true"]')).toBeVisible({
      timeout: 20 * 60 * 1000,
    })
  })
})
