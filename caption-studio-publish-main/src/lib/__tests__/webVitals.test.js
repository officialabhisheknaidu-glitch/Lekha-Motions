import { afterEach, expect, it, vi } from 'vitest'
import { setAnalyticsConsent } from '../analyticsConsent'
import { initWebVitalsTracking } from '../webVitals'

const mocks = vi.hoisted(() => ({
  onCLS: vi.fn(), onINP: vi.fn(), onLCP: vi.fn(),
  request: vi.fn(), loaded: vi.fn(),
}))
vi.mock('web-vitals', () => mocks)
vi.mock('../firebaseLoader', () => ({ getLoadedFirebase: mocks.loaded }))
vi.mock('../apiClient', () => ({ apiRequest: mocks.request }))

let stop
afterEach(() => {
  stop?.()
  vi.clearAllMocks()
  localStorage.clear()
})

it('loads metrics on opt-in and only sends numeric measurements with an existing protected session', async () => {
  stop = initWebVitalsTracking()
  setAnalyticsConsent('denied')
  expect(mocks.onINP).not.toHaveBeenCalled()
  setAnalyticsConsent('granted')
  await vi.waitFor(() => expect(mocks.onINP).toHaveBeenCalledOnce())
  const report = fn => fn.mock.calls[0][0]
  mocks.loaded.mockReturnValue(null)
  await report(mocks.onLCP)({ value: 400 })
  expect(mocks.request).not.toHaveBeenCalled()
  mocks.loaded.mockReturnValue({ appCheck: {} })
  await report(mocks.onCLS)({ value: 0.035, entries: [{ target: 'private text' }] })
  await report(mocks.onINP)({ value: 81.6 })
  await report(mocks.onLCP)({ value: 1099.6 })
  const events = mocks.request.mock.calls.map(([, options]) => JSON.parse(options.body))
  expect(events.map(item => [item.event, item.payload.value])).toEqual([
    ['perf.cls', 0.035], ['perf.inp', 82], ['perf.lcp', 1100],
  ])
  expect(JSON.stringify(events)).not.toContain('private text')
  setAnalyticsConsent('denied')
  await report(mocks.onINP)({ value: 300 })
  expect(mocks.request).toHaveBeenCalledTimes(3)
  setAnalyticsConsent('granted')
  expect(mocks.onINP).toHaveBeenCalledOnce()
})
