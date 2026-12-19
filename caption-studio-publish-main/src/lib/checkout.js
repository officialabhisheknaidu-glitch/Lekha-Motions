import { useEffect, useRef } from 'react'

let scriptPromise

const checkoutLoaded = () => typeof Reflect.get(window, 'Razorpay') === 'function'

export function loadRazorpayScript() {
  if (checkoutLoaded()) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const finish = error => {
      window.clearTimeout(timer)
      script.onload = script.onerror = null
      if (!error) return resolve()
      script.remove()
      scriptPromise = undefined
      reject(new Error(error))
    }
    const timer = window.setTimeout(() => finish('Payment checkout took too long to load. Check your connection and try again.'), 10000)
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpayCheckout = 'true'
    script.onload = () => finish(checkoutLoaded() ? null : 'Payment checkout did not initialize. Please try again.')
    script.onerror = () => finish('Payment checkout could not load. Check your connection and try again.')
    document.head.appendChild(script)
  })
  return scriptPromise
}

export function createIdempotencyKey(scope, planId) {
  const random = globalThis.crypto
  if (random?.randomUUID) return `${scope}:${planId}:${random.randomUUID()}`
  if (!random?.getRandomValues) throw new Error('Secure payment initialization unavailable.')
  const bytes = random.getRandomValues(new Uint8Array(16))
  return `${scope}:${planId}:${Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')}`
}

// Closing pricing invalidates pending orders. Once checkout opens it owns the
// callback, so it must still be able to verify after the pricing UI unmounts.
export function useCheckoutSession(user, open = true) {
  const generation = useRef(0)
  useEffect(() => () => { generation.current += 1 }, [user, open])
  return (auth, owner) => {
    const started = ++generation.current
    const sameAccount = () => !!owner && auth?.currentUser === owner
    let unsubscribe
    const release = () => {
      unsubscribe?.()
      unsubscribe = undefined
    }
    return {
      sameAccount,
      canOpen: () => open && started === generation.current && sameAccount(),
      release,
      show(checkout) {
        if (!sameAccount()) return
        // The provider overlay can outlive the React dialog that opened it.
        unsubscribe = auth.onAuthStateChanged?.(() => {
          if (sameAccount()) return
          release()
          checkout.close?.()
        })
        try {
          checkout.open()
        } catch (error) {
          release()
          throw error
        }
      },
    }
  }
}
