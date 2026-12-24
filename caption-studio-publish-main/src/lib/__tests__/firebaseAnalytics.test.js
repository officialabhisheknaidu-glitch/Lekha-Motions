import { expect, it, vi } from 'vitest'
import { setAnalyticsConsent } from '../analyticsConsent'

const analytics = vi.hoisted(() => ({
  initializeAnalytics: vi.fn(() => ({ source: 'firebase' })),
  isSupported: vi.fn(async () => true),
  setAnalyticsCollectionEnabled: vi.fn(),
}))
vi.mock('firebase/analytics', () => analytics)
vi.mock('firebase/app', () => ({ initializeApp: options => ({ options }) }))
const security = vi.hoisted(() => ({
  getAuth: vi.fn(() => ({})),
  getToken: vi.fn(async () => ({ token: 'attested' })),
  initializeAppCheck: vi.fn(() => ({})),
}))
vi.mock('firebase/auth', () => ({
  getAuth: security.getAuth,
  GoogleAuthProvider: class { setCustomParameters() {} },
  signInAnonymously: vi.fn(), signInWithPopup: vi.fn(), signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(), signOut: vi.fn(), onAuthStateChanged: vi.fn(),
}))
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}), doc: vi.fn(), setDoc: vi.fn(), getDoc: vi.fn(), updateDoc: vi.fn(),
}))
vi.mock('firebase/app-check', () => ({
  getToken: security.getToken, initializeAppCheck: security.initializeAppCheck, ReCaptchaEnterpriseProvider: vi.fn(),
}))

it('allows production GA4 discovery only after adult consent and stops collection on withdrawal', async () => {
  vi.stubEnv('PROD', true)
  vi.stubEnv('VITE_FIREBASE_APP_ID', 'local-test-app')
  vi.stubEnv('VITE_FIREBASE_API_KEY', 'local-test-key')
  vi.stubEnv('VITE_FIREBASE_MEASUREMENT_ID', '')
  try {
    await import('../firebase')
    setAnalyticsConsent('denied')
    expect(analytics.isSupported).not.toHaveBeenCalled()
    setAnalyticsConsent('granted')
    setAnalyticsConsent('denied')
    await Promise.resolve()
    expect(analytics.initializeAnalytics).not.toHaveBeenCalled()
    window.dataLayer = []
    setAnalyticsConsent('granted')
    await vi.waitFor(() => expect(analytics.initializeAnalytics).toHaveBeenCalledTimes(1))
    expect(analytics.initializeAnalytics).toHaveBeenCalledWith(expect.anything(), {
      config: { allow_google_signals: false, allow_ad_personalization_signals: false },
    })
    expect(Array.from(window.dataLayer[0])).toEqual(['consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }])
    setAnalyticsConsent('denied')
    expect(analytics.setAnalyticsCollectionEnabled).toHaveBeenLastCalledWith({ source: 'firebase' }, false)
    expect(Array.from(window.dataLayer.at(-1))[2].analytics_storage).toBe('denied')
  } finally {
    vi.unstubAllEnvs()
    window.localStorage.clear()
  }
})

it('registers App Check before Auth restores a protected-route session, and reuses that instance', async () => {
  vi.resetModules()
  vi.stubEnv('VITE_FIREBASE_APP_CHECK_SITE_KEY', 'site-test-key')
  security.getAuth.mockClear()
  security.initializeAppCheck.mockClear()
  window.history.replaceState({}, '', '/login')
  try {
    const firebase = await import('../firebase')
    expect(security.initializeAppCheck).toHaveBeenCalledTimes(1)
    expect(security.initializeAppCheck.mock.invocationCallOrder[0]).toBeLessThan(security.getAuth.mock.invocationCallOrder[0])
    expect(await firebase.getFirebaseAppCheckToken()).toBe('attested')
    expect(security.initializeAppCheck).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllEnvs()
    window.history.replaceState({}, '', '/')
  }
})

it('does not initiate attestation on a signed-out public page', async () => {
  vi.resetModules()
  vi.stubEnv('VITE_FIREBASE_APP_CHECK_SITE_KEY', 'site-test-key')
  security.initializeAppCheck.mockClear()
  window.history.replaceState({}, '', '/')
  try {
    const firebase = await import('../firebase')
    expect(security.initializeAppCheck).not.toHaveBeenCalled()
    firebase.initializeFirebaseAppCheck()
    expect(security.initializeAppCheck).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllEnvs()
  }
})
