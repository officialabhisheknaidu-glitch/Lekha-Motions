import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  document.head.innerHTML = ''
  window.dataLayer = []
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'globalPrivacyControl')
})

describe('Google Ads acquisition measurement', () => {
  it('loads nothing and reports nothing without advertising consent', async () => {
    const ads = await import('../googleAds')
    ads.initializeGoogleAds()
    expect(document.querySelector('script')).toBeNull()
    expect(ads.trackAdsConversion('signup', { transaction_id: 'new-account' })).toBe(false)
    expect(window.dataLayer).toHaveLength(0)
  })

  it('uses the actual purchase value and prevents repeated payment reporting', async () => {
    const ads = await import('../googleAds')
    ads.setAdsConsent('granted')
    expect(Array.from(window.dataLayer[0])).toEqual(['consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied',
    }])
    const receipt = { transaction_id: 'payment-123', value: 299, currency: 'INR' }
    expect(ads.trackAdsConversion('purchase', receipt)).toBe(true)
    expect(ads.trackAdsConversion('purchase', receipt)).toBe(false)
    expect(Array.from(window.dataLayer.at(-1))).toEqual(['event', 'conversion', {
      send_to: 'AW-18501179190/-qZvCMv4y7AdELauhvZE', ...receipt,
    }])
  })

  it('keeps analytics separate when advertising is withdrawn and storage writes fail', async () => {
    const ads = await import('../googleAds')
    const { updateGoogleConsent } = await import('../googleConsent')
    updateGoogleConsent({ analytics: true })
    ads.setAdsConsent('granted')
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    try {
      ads.setAdsConsent('denied')
      expect(ads.getAdsConsent()).toBe('denied')
      expect(Array.from(window.dataLayer.at(-1))).toEqual(['consent', 'update', {
        analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      }])
      expect(ads.trackAdsConversion('signup', { transaction_id: 'withdrawn' })).toBe(false)
    } finally {
      write.mockRestore()
    }
  })

  it('clears only advertising references when another tab withdraws consent', async () => {
    const ads = await import('../googleAds')
    ads.setAdsConsent('granted')
    ads.trackAdsConversion('signup', { transaction_id: 'test-user' })
    localStorage.setItem('lekha.billingCurrency', 'INR')
    const key = 'lekha.ads-consent.adult.v3'
    localStorage.setItem(key, 'denied')
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: 'denied' }))
    expect(localStorage.getItem('lekha.ads.sent.signup.test-user')).toBeNull()
    expect(localStorage.getItem('lekha.billingCurrency')).toBe('INR')
    expect(Array.from(window.dataLayer.at(-1))[2].ad_storage).toBe('denied')
  })

  it('applies both withdrawals even if the browser blocks cookie access', async () => {
    const ads = await import('../googleAds')
    const analytics = await import('../analyticsConsent')
    ads.setAdsConsent('granted')
    analytics.setAnalyticsConsent('granted')
    const cookies = vi.spyOn(document, 'cookie', 'get').mockImplementation(() => { throw new Error('blocked') })
    try {
      ads.setAdsConsent('denied')
      analytics.setAnalyticsConsent('denied')
      expect(ads.getAdsConsent()).toBe('denied')
      expect(analytics.getAnalyticsConsent()).toBe('denied')
    } finally {
      cookies.mockRestore()
    }
  })

  it('honors Global Privacy Control even with an existing grant', async () => {
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true })
    localStorage.setItem('lekha.ads-consent.adult.v3', 'granted')
    document.cookie = '_gcl_au=older; path=/'
    const ads = await import('../googleAds')
    ads.initializeGoogleAds()
    ads.setAdsConsent('granted')
    expect(ads.getAdsConsent()).toBe('denied')
    expect(ads.trackAdsConversion('signup', { transaction_id: 'no-send' })).toBe(false)
    expect(document.querySelector('script')).toBeNull()
    expect(document.cookie).not.toContain('_gcl_au')
  })

  it('rejects incomplete purchase data and stops reporting after withdrawal', async () => {
    const ads = await import('../googleAds')
    ads.setAdsConsent('granted')
    expect(ads.trackAdsConversion('purchase', { transaction_id: 'missing-amount' })).toBe(false)
    ads.setAdsConsent('denied')
    expect(ads.trackAdsConversion('signup', { transaction_id: 'new-account' })).toBe(false)
  })
})
