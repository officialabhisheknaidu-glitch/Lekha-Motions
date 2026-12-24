import { afterEach, describe, expect, it, vi } from 'vitest'
import { getAnalyticsConsent, MEASUREMENT_SETTINGS_EVENT, onAnalyticsConsentChange, reopenAnalyticsConsent, setAnalyticsConsent } from '@/lib/analyticsConsent'

describe('analytics consent', () => {
  afterEach(() => {
    window.localStorage.clear()
    document.cookie.split(';').forEach((cookie) => {
      document.cookie = `${cookie.split('=')[0].trim()}=; Max-Age=0; path=/`
    })
  })

  it('has no choice until the visitor picks one', () => {
    expect(getAnalyticsConsent()).toBe('')
  })

  it('remembers acceptance and tells listeners', () => {
    const listener = vi.fn()
    const stop = onAnalyticsConsentChange(listener)
    setAnalyticsConsent('granted')
    stop()
    expect(getAnalyticsConsent()).toBe('granted')
    expect(listener).toHaveBeenCalledWith('granted')
  })

  it('rejection removes Google Analytics cookies but keeps others', () => {
    document.cookie = '_ga=GA1.1.123; path=/'
    document.cookie = '_ga_ABC=GS1.1.456; path=/'
    document.cookie = 'keep=1; path=/'
    setAnalyticsConsent('denied')
    expect(getAnalyticsConsent()).toBe('denied')
    expect(document.cookie).not.toContain('_ga')
    expect(document.cookie).toContain('keep=1')
  })

  it('opens settings without changing the saved preference', () => {
    const listener = vi.fn()
    window.addEventListener(MEASUREMENT_SETTINGS_EVENT, listener, { once: true })
    setAnalyticsConsent('granted')
    reopenAnalyticsConsent()
    expect(listener).toHaveBeenCalledOnce()
    expect(getAnalyticsConsent()).toBe('granted')
  })

  it('responds to withdrawal from other tabs and unsubscribes on cleanup', () => {
    const listener = vi.fn()
    const stop = onAnalyticsConsentChange(listener)
    const key = 'lekha.analytics-consent.adult.v3'
    localStorage.setItem(key, 'denied')
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: 'denied' }))
    expect(listener).toHaveBeenCalledWith('denied')
    stop()
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('ignores unknown values', () => {
    setAnalyticsConsent('maybe')
    expect(getAnalyticsConsent()).toBe('')
  })

  it('honors withdrawal even when a previous grant stays readable and storage rejects changes', () => {
    setAnalyticsConsent('granted')
    const fail = () => { throw new Error('storage blocked') }
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail)
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(fail)
    try {
      setAnalyticsConsent('denied')
      expect(getAnalyticsConsent()).toBe('denied')
    } finally {
      write.mockRestore()
      remove.mockRestore()
      setAnalyticsConsent('')
    }
  })
})
