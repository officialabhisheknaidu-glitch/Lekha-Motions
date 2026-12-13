import { trackAnalytics, getClientContext } from '@/lib/analytics'
import { getAnalyticsConsent, onAnalyticsConsentChange } from '@/lib/analyticsConsent'
import { featureFlags } from '@/lib/featureFlags'

// Use page-level measurements. A single layout shift is not CLS and a single
// event duration is not INP. Never forward raw entries, DOM nodes or URLs.
export function initWebVitalsTracking() {
  if (typeof window === 'undefined' || !featureFlags.analyticsDepth) return
  let started = false
  const start = async (choice) => {
    if (choice !== 'granted' || started) return
    started = true
    try {
      const { onCLS, onINP, onLCP } = await import('web-vitals')
      if (getAnalyticsConsent() !== 'granted') {
        started = false
        return
      }
      // trackAnalytics rechecks consent and requires an existing App Check
      // session. Measuring a public page must never trigger attestation.
      onCLS(({ value }) => trackAnalytics('perf.cls', getClientContext({ value })))
      onINP(({ value }) => trackAnalytics('perf.inp', getClientContext({ value: Math.round(value) })))
      onLCP(({ value }) => trackAnalytics('perf.lcp', getClientContext({ value: Math.round(value) })))
    } catch {
      // Keep optional measurement failures out of the editor's startup path.
    }
  }
  start(getAnalyticsConsent())
  return onAnalyticsConsentChange(start)
}
