import { expect, it, vi } from 'vitest'
import { setAnalyticsConsent } from '../analyticsConsent'

const analytics = vi.hoisted(() => ({
  getAnalytics: vi.fn(() => ({ source: 'firebase' })),
  isSupported: vi.fn(async () => true),
  setAnalyticsCollectionEnabled: vi.fn(),
}))
vi.mock('firebase/analytics', () => analytics)
vi.mock('firebase/app', () => ({ initializeApp: options => ({ options }) }))
vi.mock('firebase/auth', () => ({
  getAuth: () => ({}),
  GoogleAuthProvider: class { setCustomParameters() {} },
  signInAnonymously: vi.fn(), signInWithPopup: vi.fn(), signInWithRedirect: vi.fn(),
  getRedirectResult: vi.fn(), signOut: vi.fn(), onAuthStateChanged: vi.fn(),
}))
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}), doc: vi.fn(), setDoc: vi.fn(), getDoc: vi.fn(), updateDoc: vi.fn(),
}))
vi.mock('firebase/app-check', () => ({
  getToken: vi.fn(), initializeAppCheck: vi.fn(), ReCaptchaEnterpriseProvider: vi.fn(),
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
    expect(analytics.getAnalytics).not.toHaveBeenCalled()
    setAnalyticsConsent('granted')
    await vi.waitFor(() => expect(analytics.getAnalytics).toHaveBeenCalledTimes(1))
    setAnalyticsConsent('denied')
    expect(analytics.setAnalyticsCollectionEnabled).toHaveBeenLastCalledWith({ source: 'firebase' }, false)
  } finally {
    vi.unstubAllEnvs()
    window.localStorage.clear()
  }
})
