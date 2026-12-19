import { afterEach, expect, it, vi } from 'vitest'
import { setAnalyticsConsent, PENDING_ANALYTICS_KEY } from '@/lib/analyticsConsent'
import { trackAnalytics } from '@/lib/analytics'
import { apiRequest } from '@/lib/apiClient'

vi.mock('@/lib/firebaseLoader', () => ({ getLoadedFirebase: () => ({ appCheck: {} }) }))
vi.mock('@/lib/featureFlags', () => ({ featureFlags: { analyticsDepth: true } }))
vi.mock('@/lib/apiClient', () => ({ apiRequest: vi.fn() }))

afterEach(() => {
  localStorage.clear()
  vi.resetAllMocks()
})

it('requires opt-in even after App Check and stops retries on withdrawal', async () => {
  await trackAnalytics('perf.lcp')
  expect(apiRequest).not.toHaveBeenCalled()
  setAnalyticsConsent('granted')
  apiRequest.mockImplementationOnce((path, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')))
  }))
  const pending = trackAnalytics('perf.lcp')
  await vi.waitFor(() => expect(apiRequest).toHaveBeenCalledOnce())
  setAnalyticsConsent('denied')
  await pending
  expect(apiRequest.mock.calls[0][1].signal.aborted).toBe(true)
  expect(localStorage.getItem(PENDING_ANALYTICS_KEY)).toBeNull()
  await trackAnalytics('perf.lcp')
  expect(apiRequest).toHaveBeenCalledOnce()
})
