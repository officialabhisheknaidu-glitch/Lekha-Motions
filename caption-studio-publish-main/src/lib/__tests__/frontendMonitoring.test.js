import { afterEach, expect, it, vi } from 'vitest'

const reference = '3497464d-ef3e-4d88-9c37-e5d428c72b81'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
  window.history.replaceState({}, '', '/')
})

it('reports crash references and application frames without sending raw error or browser context', async () => {
  const init = vi.fn()
  const captureException = vi.fn()
  const fetch = vi.fn().mockResolvedValue({})
  vi.stubGlobal('__LEKHA_RUNTIME_CONFIG__', { sentryDsn: 'configured-for-test' })
  vi.stubGlobal('Sentry', { init, captureException, setUser: vi.fn() })
  vi.stubGlobal('fetch', fetch)
  window.history.replaceState({}, '', '/unrecognized/private-caption?data=private-query')
  const { captureFrontendException, setMonitoringUser } = await import('../frontendMonitoring')
  setMonitoringUser('example-account')
  captureFrontendException(new TypeError('private-caption'), { reference })
  await vi.waitFor(() => expect(captureException).toHaveBeenCalledOnce())

  const payload = JSON.parse(fetch.mock.calls[0][1].body)
  expect(payload.payload).toMatchObject({ name: 'TypeError', crashReference: reference, path: '' })
  expect(JSON.stringify(payload)).not.toMatch(/private-caption|private-query|componentStack/)

  const { beforeSend, maxBreadcrumbs } = init.mock.calls[0][0]
  expect(maxBreadcrumbs).toBe(0)
  const file = `${window.location.origin}/assets/editor-A1.js`
  const hint = { attachments: [{ filename: 'private-attachment' }] }
  const event = beforeSend({
    event_id: 'event',
    message: 'private-message',
    extra: { description: 'private-text' },
    request: { url: 'https://example.net/private-request' },
    breadcrumbs: [{ message: 'private-breadcrumb' }],
    user: { id: 'example-account', email: 'private-email' },
    tags: { crash_reference: reference, email: 'private-tag' },
    exception: { values: [{
      type: 'TypeError', value: 'private-caption',
      stacktrace: { frames: [
        { filename: `${file}?token=private-query`, lineno: 8, colno: 3, function: 'private-function' },
        { filename: 'https://example.net/private.js', lineno: 1 },
      ] },
    }] },
    debug_meta: { images: [{ code_file: file, debug_id: reference, data: 'private-debug-field' }] },
  }, hint)

  expect(event.user).toEqual({ id: 'example-account' })
  expect(event.tags).toEqual({ crash_reference: reference })
  expect(event.exception.values[0].stacktrace.frames).toEqual([{ filename: file, lineno: 8, colno: 3, in_app: true }])
  expect(event.debug_meta.images[0]).toEqual({ code_file: file, debug_id: reference, type: 'sourcemap' })
  expect(JSON.stringify(event)).not.toContain('private')
  expect(hint.attachments).toEqual([])
})
