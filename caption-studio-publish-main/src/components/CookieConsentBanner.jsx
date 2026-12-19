import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdsConsent, hasGlobalPrivacyControl, setAdsConsent } from '@/lib/googleAds'
import { getAnalyticsConsent, MEASUREMENT_SETTINGS_EVENT, onAnalyticsConsentChange, setAnalyticsConsent } from '@/lib/analyticsConsent'

export default function CookieConsentBanner() {
  const [choice, setChoice] = useState(() => getAnalyticsConsent())
  const [showSettings, setShowSettings] = useState(false)
  const [analyticsSelected, setAnalyticsSelected] = useState(false)
  const [adsSelected, setAdsSelected] = useState(false)
  const [adultConfirmed, setAdultConfirmed] = useState(false)
  const globalPrivacyControl = hasGlobalPrivacyControl()
  const hasOptIn = analyticsSelected || adsSelected

  useEffect(() => onAnalyticsConsentChange(setChoice), [])
  useEffect(() => {
    window.addEventListener(MEASUREMENT_SETTINGS_EVENT, openSettings)
    return () => window.removeEventListener(MEASUREMENT_SETTINGS_EVENT, openSettings)
  }, [])

  function openSettings() {
    setAnalyticsSelected(getAnalyticsConsent() === 'granted')
    setAdsSelected(getAdsConsent() === 'granted')
    setAdultConfirmed(false)
    setShowSettings(true)
  }

  function saveChoices(analytics, ads) {
    setAdsConsent(ads ? 'granted' : 'denied')
    setAnalyticsConsent(analytics ? 'granted' : 'denied')
    setShowSettings(false)
  }

  if (!showSettings && choice) return null

  return (
    <section
      aria-live="polite"
      aria-labelledby="cookie-consent-title"
      className="fixed inset-x-4 bottom-4 z-[1000] mx-auto max-w-md rounded-2xl border border-white/10 bg-[#161616]/95 p-5 text-white shadow-2xl backdrop-blur sm:left-6 sm:right-auto sm:mx-0"
    >
      <h2 id="cookie-consent-title" className="text-sm font-semibold">Optional measurement cookies</h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-300">
        With your permission, Lekha and Google Analytics measure site use. Google Ads measures sign-ups and purchases from ads. Only adults may opt in. Personalized ads stay off.
        {' '}<Link to="/PrivacyPolicy" className="text-[#F5A623] underline underline-offset-2">Privacy Policy</Link>
      </p>
      {globalPrivacyControl && (
        <p className="mt-2 text-sm text-gray-300">Global Privacy Control has turned off advertising measurement.</p>
      )}
      {showSettings && (
        <fieldset className="mt-3 grid gap-2 text-sm text-gray-200">
          <legend className="mb-2 font-semibold">Choose what to allow</legend>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={analyticsSelected} onChange={event => setAnalyticsSelected(event.target.checked)} className="mt-1" />
            Site analytics
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={adsSelected} disabled={globalPrivacyControl} onChange={event => setAdsSelected(event.target.checked)} className="mt-1" />
            Advertising measurement
          </label>
          {hasOptIn && (
            <label className="flex items-start gap-2">
              <input type="checkbox" checked={adultConfirmed} onChange={event => setAdultConfirmed(event.target.checked)} className="mt-1" />
              I’m 18 or older
            </label>
          )}
        </fieldset>
      )}
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => saveChoices(false, false)}
          className="flex-1 rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => showSettings ? saveChoices(analyticsSelected, adsSelected) : saveChoices(true, !globalPrivacyControl)}
          disabled={showSettings && hasOptIn && !adultConfirmed}
          className="flex-1 rounded-lg border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
        >
          {showSettings ? 'Save choices' : 'I’m 18+ and accept'}
        </button>
      </div>
      {!showSettings && (
        <button type="button" onClick={openSettings} className="mt-3 text-sm text-gray-300 underline underline-offset-2">Choose settings</button>
      )}
    </section>
  )
}
