import { canonicalPublicPath } from '@/lib/publicRoutes'

const frontendSentryDsn = String(
  globalThis.__LEKHA_RUNTIME_CONFIG__?.sentryDsn || import.meta.env.VITE_SENTRY_DSN || '',
).trim()
const sentrySdkUrl = 'https://browser.sentry-cdn.com/10.74.0/bundle.min.js'
const sentrySdkIntegrity = 'sha384-ekhFYbUiD5vrs1pT5Kty50wAgPsq9eoEDo+hUVl7VahsXkikMcPAq0W0HCoTjGTY'

let sentryClientPromise = null
let sentryInitialized = false
// The account uid only (no email): lets a support request be matched to its errors.
let monitoringUserId = ''
const knownErrorTypes = new Set(['Error', 'TypeError', 'RangeError', 'SyntaxError', 'ReferenceError', 'URIError', 'AggregateError'])
const privateRoutes = new Set(['/dashboard', '/useraccount', '/adminops'])
const appRelease = String(import.meta.env.VITE_APP_RELEASE || '').trim()

function errorType(name) {
  return knownErrorTypes.has(name) ? name : 'Error'
}

function crashReference(value) {
  return typeof value === 'string' && /^(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|crash-\d{10,17})$/i.test(value) ? value : ''
}

function assetUrl(value) {
  if (typeof value !== 'string' || !value) return undefined
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin === window.location.origin && /^\/assets\/[A-Za-z0-9_.-]+\.js$/.test(url.pathname)) {
      return url.origin + url.pathname
    }
  } catch {
    // Unrecognized frame URL.
  }
}

function scrubSentryEvent(event, hint) {
  if (hint) hint.attachments = []
  const exceptions = (event.exception?.values || []).map(value => {
    const frames = (value.stacktrace?.frames || []).flatMap(frame => {
      const filename = assetUrl(frame.filename)
      return filename ? [{
        filename,
        lineno: Number.isInteger(frame.lineno) ? frame.lineno : undefined,
        colno: Number.isInteger(frame.colno) ? frame.colno : undefined,
        in_app: true,
      }] : []
    })
    return { type: errorType(value.type), value: 'Frontend exception', stacktrace: { frames } }
  })
  const images = (event.debug_meta?.images || []).flatMap(image => {
    const file = assetUrl(image.code_file)
    const debugId = crashReference(image.debug_id)
    return file && debugId ? [{ type: 'sourcemap', code_file: file, debug_id: debugId }] : []
  })
  const uid = event.user?.id
  const reference = crashReference(event.tags?.crash_reference)
  return {
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: 'javascript',
    level: 'error',
    environment: import.meta.env.MODE,
    release: appRelease || undefined,
    exception: { values: exceptions.length ? exceptions : [{ type: 'Error', value: 'Frontend exception' }] },
    debug_meta: images.length ? { images } : undefined,
    tags: reference ? { crash_reference: reference } : undefined,
    user: uid && uid === monitoringUserId ? { id: uid } : undefined,
  }
}

function reportFirstParty(error, reference) {
  const apiBase = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
  const pathname = String(globalThis.location?.pathname || '').toLowerCase()
  const payload = JSON.stringify({
    event: 'frontend.exception',
    payload: {
      name: errorType(error?.name),
      crashReference: reference,
      release: appRelease.slice(0, 40),
      path: canonicalPublicPath(pathname) || (privateRoutes.has(pathname) ? pathname : ''),
    },
  })
  fetch(`${apiBase}/api/analytics/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {})
}

function initializeSentryClient() {
  const Sentry = window.Sentry
  if (!Sentry?.init || !Sentry?.captureException) return null
  if (!sentryInitialized) {
    Sentry.init({
      dsn: frontendSentryDsn,
      environment: import.meta.env.MODE,
      release: appRelease || undefined,
      sendDefaultPii: false,
      tracesSampleRate: 0,
      maxBreadcrumbs: 0,
      beforeSend: scrubSentryEvent,
    })
    Sentry.setUser?.(monitoringUserId ? { id: monitoringUserId } : null)
    sentryInitialized = true
  }
  return Sentry
}

function loadSentryClient() {
  if (!frontendSentryDsn) return Promise.resolve(null)
  if (!sentryClientPromise) {
    sentryClientPromise = new Promise((resolve) => {
      const readyClient = initializeSentryClient()
      if (readyClient) {
        resolve(readyClient)
        return
      }
      const script = document.createElement('script')
      script.src = sentrySdkUrl
      script.integrity = sentrySdkIntegrity
      script.crossOrigin = 'anonymous'
      script.async = true
      script.addEventListener('load', () => resolve(initializeSentryClient()), { once: true })
      script.addEventListener('error', () => {
        console.warn('Frontend error monitoring could not start.')
        resolve(null)
      }, { once: true })
      document.head.appendChild(script)
    })
  }
  return sentryClientPromise
}

export function initializeFrontendMonitoring() {
  void loadSentryClient()
}

export function setMonitoringUser(uid) {
  monitoringUserId = String(uid || '').slice(0, 128)
  if (sentryInitialized) window.Sentry?.setUser?.(monitoringUserId ? { id: monitoringUserId } : null)
}

export function captureFrontendException(error, { reference = '' } = {}) {
  const safeReference = crashReference(reference)
  reportFirstParty(error, safeReference)
  void loadSentryClient().then((Sentry) => {
    Sentry?.captureException(error, {
      tags: { crash_reference: safeReference },
    })
  })
}
