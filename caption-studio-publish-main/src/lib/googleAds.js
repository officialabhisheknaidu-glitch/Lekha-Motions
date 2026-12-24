import { googleCommand as command, updateGoogleConsent } from './googleConsent'

export const ADS_ID = 'AW-18501179190'
const LABELS = { purchase: '-qZvCMv4y7AdELauhvZE', signup: 'uV8PCM74y7AdELauhvZE' }
const KEY = 'lekha.ads-consent.adult.v3'
const sent = new Set()
let allowed = false
let initialized = false
let storageWriteFailed = false

export function hasGlobalPrivacyControl() {
  return typeof navigator !== 'undefined' &&
    /** @type {Navigator & {globalPrivacyControl?: boolean}} */ (navigator).globalPrivacyControl === true
}

export function getAdsConsent() {
  if (hasGlobalPrivacyControl() || storageWriteFailed) return 'denied'
  try {
    const value = window.localStorage.getItem(KEY)
    return value === 'granted' || value === 'denied' ? value : ''
  } catch { return '' }
}

export function setAdsConsent(choice, persist = true) {
  allowed = choice === 'granted' && !hasGlobalPrivacyControl()
  if (persist) {
    try {
      window.localStorage.setItem(KEY, allowed ? 'granted' : 'denied')
      storageWriteFailed = false
    } catch {
      storageWriteFailed = true
      allowed = false
      try { window.localStorage.removeItem(KEY) } catch { /* Keep the page opted out. */ }
    }
    try { window.localStorage.removeItem('lekha.ads-consent.adult.v2') } catch { /* Optional storage. */ }
  }
  if (allowed) initializeGoogleAds()
  if (!allowed) {
    updateGoogleConsent({ advertising: false })
    sent.clear()
    try {
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith('lekha.ads.sent.')) window.localStorage.removeItem(key)
      }
    } catch { /* Storage may be disabled. */ }
    try {
      for (const part of document.cookie.split(';')) {
        const name = part.split('=')[0].trim()
        if (!name.startsWith('_gcl')) continue
        for (const domain of ['', window.location.hostname, '.lekhacaptions.com']) {
          document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`
        }
      }
    } catch { /* A cookie restriction must not prevent the analytics choice. */ }
  }
}

export function initializeGoogleAds() {
  if (hasGlobalPrivacyControl()) {
    setAdsConsent('denied')
    return
  }
  allowed = getAdsConsent() === 'granted'
  updateGoogleConsent({ advertising: allowed })
  if (!allowed || initialized) return
  initialized = true
  command('js', new Date())
  command('config', ADS_ID, { allow_ad_personalization_signals: false })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ADS_ID}`
  document.head.appendChild(script)
}

export function trackAdsConversion(kind, receipt = {}) {
  if (!allowed || getAdsConsent() !== 'granted' || !LABELS[kind]) return false
  const id = String(receipt.transaction_id || '')
  if (!id) return false
  if (kind === 'purchase' && (!(Number(receipt.value) > 0) || !/^(INR|USD)$/.test(receipt.currency || ''))) return false
  const key = `lekha.ads.sent.${kind}.${id}`
  try { if (window.localStorage.getItem(key)) return false } catch { /* In-memory protection remains. */ }
  if (sent.has(key)) return false
  initializeGoogleAds()
  command('event', 'conversion', {
    send_to: `${ADS_ID}/${LABELS[kind]}`,
    ...(kind === 'purchase' ? { value: Number(receipt.value), currency: receipt.currency, transaction_id: id } : {}),
  })
  sent.add(key)
  try { window.localStorage.setItem(key, '1') } catch { /* Optional storage. */ }
  return true
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === KEY || event.key === null) setAdsConsent(getAdsConsent(), false)
  })
}
