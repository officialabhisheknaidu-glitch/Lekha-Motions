// Firebase Analytics and Google Ads share the page's Google tag queue.
// Set both purposes before the first tag loads, even if only one is enabled.
let analytics = false
let advertising = false
let configured = false

export function googleCommand() {
  const target = /** @type {Window & {dataLayer?: unknown[]}} */ (window)
  target.dataLayer = target.dataLayer || []
  target.dataLayer.push(arguments)
}

export function updateGoogleConsent({ analytics: nextAnalytics = analytics, advertising: nextAds = advertising }) {
  if (analytics === nextAnalytics && advertising === nextAds) return
  analytics = nextAnalytics
  advertising = nextAds
  googleCommand('consent', configured ? 'update' : 'default', {
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: advertising ? 'granted' : 'denied',
    ad_user_data: advertising ? 'granted' : 'denied',
    ad_personalization: 'denied',
  })
  configured = true
}
