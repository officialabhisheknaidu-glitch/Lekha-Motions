import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { loadFirebase } from '../lib/firebaseLoader'
import { apiRequest } from '../lib/apiClient'
import { toast } from '@/components/ui/use-toast'
import { setMonitoringUser } from '@/lib/frontendMonitoring'

const AuthContext = createContext(undefined)
const PENDING_CONSENT_KEY = 'lekha.pendingConsent.v2'
const RAZORPAY_REVIEW_MODE = import.meta.env.VITE_RAZORPAY_REVIEW_MODE === '1'
// The API refuses to create accounts for temporary/disposable inboxes.
const SIGNUP_REJECTED_CODE = 'signup_email_rejected'
// Marketing and legal pages paint first and restore the session once the
// browser is idle; login, editor and account routes need Firebase at once.
const DEFERRED_AUTH_PATHS = new Set([
    '/', '/home', '/homev2', '/about', '/pricing', '/contact', '/status', '/faq', '/termsandconditions', '/privacypolicy',
    '/refundpolicy', '/acceptableusepolicy', '/helpandsupport', '/knownlimitations', '/changelog',
])

function runAuthStartup(start) {
    const path = window.location.pathname.toLowerCase().replace(/\/$/, '') || '/'
    if (!DEFERRED_AUTH_PATHS.has(path)) {
        start()
        return () => {}
    }
    if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(start, { timeout: 3000 })
        return () => window.cancelIdleCallback(handle)
    }
    const timer = window.setTimeout(start, 1500)
    return () => window.clearTimeout(timer)
}

export function useAuth() {
    return useContext(AuthContext)
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null)
    const [userData, setUserData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [authError, setAuthError] = useState(null)
    const inFlightSync = useRef(null)
    const rejectedSignupUidRef = useRef('')

    // The auth observer and OAuth completion can fire together. Share their
    // bootstrap so a single sign-in records one decision and one welcome.
    const syncUserRecord = (user, consentOverride = null) => {
        if (inFlightSync.current?.user === user) return inFlightSync.current.promise
        const promise = bootstrap(user, consentOverride).finally(() => {
            if (inFlightSync.current?.promise === promise) inFlightSync.current = null
        })
        inFlightSync.current = { user, promise }
        return promise
    }

    const bootstrap = async (user, consentOverride) => {
        const firebase = await loadFirebase()
        firebase.initializeFirebaseAppCheck()
        const idToken = await user.getIdToken()
        let consent = consentOverride
        if (!consent && typeof window !== 'undefined') {
            try {
                consent = JSON.parse(window.sessionStorage.getItem(PENDING_CONSENT_KEY) || 'null')
                const elapsed = Date.now() - consent?.startedAt
                if (!(elapsed >= 0 && elapsed < 15 * 60 * 1000)) {
                    window.sessionStorage.removeItem(PENDING_CONSENT_KEY)
                    consent = null
                }
            } catch {
                consent = null
            }
        }
        let result
        try {
            result = await apiRequest('/api/account-bootstrap', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    id_token: idToken,
                    consent_granted: consent?.granted === true,
                    adult_confirmed: consent?.adultConfirmed === true,
                    terms_version: consent?.termsVersion || '',
                    privacy_version: consent?.privacyVersion || '',
                }),
            })
        } catch (error) {
            if (![SIGNUP_REJECTED_CODE, 'adult_confirmation_required'].includes(error?.data?.detail?.code)) throw error
            // End refused sessions, including older sessions that need a new declaration.
            const rejection = /** @type {Error & { signupRejected?: boolean }} */ (
                new Error(error.data.detail.message || 'This email address cannot be used to sign up.')
            )
            rejection.signupRejected = true
            if (rejectedSignupUidRef.current !== user.uid) {
                rejectedSignupUidRef.current = user.uid
                toast({ title: 'Sign-in required', description: rejection.message, variant: 'destructive' })
            }
            setCurrentUser(null)
            setUserData(null)
            setAuthError(rejection)
            if (typeof window !== 'undefined') window.sessionStorage.removeItem(PENDING_CONSENT_KEY)
            const { auth, signOut } = await loadFirebase()
            await signOut(auth).catch(() => {})
            throw rejection
        }
        if (consent?.granted && typeof window !== 'undefined') {
            window.sessionStorage.removeItem(PENDING_CONSENT_KEY)
        }
        const serverUser = result.user || null
        const { auth } = firebase
        if (auth.currentUser?.uid === user.uid) setUserData(serverUser)
        return serverUser
    }

    const loginWithGoogle = async ({ preferRedirect = false, consent = null } = {}) => {
        // Already loaded on the login page, so the popup still opens within
        // the click's user activation.
        let firebase
        try {
            firebase = await loadFirebase()
        } catch (error) {
            setAuthError(error)
            throw error
        }
        const { auth, googleProvider, signInWithPopup, signInWithRedirect } = firebase
        const transportFallbackCodes = new Set([
            'auth/internal-error',
            'auth/popup-blocked',
            'auth/popup-closed-by-user',
            'auth/cancelled-popup-request',
            'auth/network-request-failed',
            'auth/operation-not-supported-in-this-environment',
            'auth/web-storage-unsupported',
        ])

        const finishPopupSignIn = async () => {
            const result = await signInWithPopup(auth, googleProvider)
            await syncUserRecord(result.user, consent)
            return result.user
        }

        try {
            setAuthError(null)
            if (!consent?.adultConfirmed || !consent?.granted) throw new Error('Confirm you are 18 or older and review the policies first.')
            if (!auth || !googleProvider) {
                throw new Error('Google sign-up is not configured. Please check the Firebase environment variables.')
            }

            firebase.initializeFirebaseAppCheck()

            if (consent?.granted && typeof window !== 'undefined') {
                window.sessionStorage.setItem(PENDING_CONSENT_KEY, JSON.stringify(consent))
            }

            if (preferRedirect) {
                try {
                    await signInWithRedirect(auth, googleProvider)
                    return { redirected: true }
                } catch (redirectError) {
                    // Some privacy-restricted browsers reject redirect auth
                    // before navigation. A popup remains a useful secondary
                    // transport in those environments.
                    if (!transportFallbackCodes.has(redirectError?.code)) throw redirectError
                    return await finishPopupSignIn()
                }
            }

            try {
                return await finishPopupSignIn()
            } catch (popupError) {
                if (!transportFallbackCodes.has(popupError?.code)) throw popupError
                await signInWithRedirect(auth, googleProvider)
                return { redirected: true }
            }
        } catch (error) {
            window.sessionStorage.removeItem(PENDING_CONSENT_KEY)
            console.error('Google Sign In Error:', error)
            setAuthError(error)
            throw error
        }
    }

    const logout = async () => {
        const { auth, signOut } = await loadFirebase()
        return signOut(auth)
    }

    // Restores the session and follows sign-in changes; returns the unsubscribe.
    const watchAuth = ({ auth, getRedirectResult, onAuthStateChanged }) => {
        if (!auth) {
            setLoading(false)
            return () => {}
        }

        getRedirectResult(auth)
            .then(async (result) => {
                if (result?.user) {
                    await syncUserRecord(result.user)
                }
                return null
            })
            .catch((error) => {
                console.warn('Google redirect sign-in failed:', error.message)
                setAuthError(error)
            })

        try {
            const unsubscribe = onAuthStateChanged(auth, (user) => {
                setLoading(Boolean(user))
                setCurrentUser(null)
                setUserData(null)
                setMonitoringUser(null)

                if (user) {
                    // Only clear a previous error once a user actually signed in —
                    // clearing unconditionally wiped redirect sign-in failures
                    // before the Login page could display them.
                    if (rejectedSignupUidRef.current !== user.uid) setAuthError(null)
                    // Account defaults and credits are initialized by the API;
                    // the browser is never allowed to write entitlement fields.
                    syncUserRecord(user)
                        .then(() => {
                            if (auth.currentUser?.uid !== user.uid) return
                            setCurrentUser(user)
                            setMonitoringUser(user.uid)
                        })
                        .catch((error) => {
                            if (auth.currentUser?.uid === user.uid) setAuthError(error)
                            console.warn('Failed to sync user data from Firestore:', error.message)
                        })
                        .finally(() => {
                            if (auth.currentUser?.uid === user.uid) setLoading(false)
                        })
                } else {
                    setUserData(null)
                }
            })

            return unsubscribe
        } catch (error) {
            console.error('Firebase Auth Init Error:', error)
            setLoading(false)
            setAuthError(error)
            return () => {}
        }
    }

    useEffect(() => {
        let cancelled = false
        let unsubscribe = () => {}
        const cancelStartup = runAuthStartup(() => {
            loadFirebase()
                .then((firebase) => {
                    if (!cancelled) unsubscribe = watchAuth(firebase)
                })
                .catch((error) => {
                    console.error('Firebase Auth Init Error:', error)
                    if (cancelled) return
                    setLoading(false)
                    setAuthError(error)
                })
        })
        return () => {
            cancelled = true
            cancelStartup()
            unsubscribe()
        }
        // Subscribes once per mount; watchAuth only uses state setters and refs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        if (typeof window === 'undefined') return undefined
        const handleForcedLogout = () => {
            loadFirebase()
                .then(({ auth, signOut }) => auth && signOut(auth))
                .catch((error) => {
                    console.warn('Failed to clear rejected Firebase session:', error.message)
                })
        }
        window.addEventListener('auth:logout', handleForcedLogout)
        return () => window.removeEventListener('auth:logout', handleForcedLogout)
    }, [])

    const refreshUserData = async () => {
        if (!currentUser) return
        // The account endpoint is the entitlement authority. Reading Firestore
        // directly can return a stale/offline cached document immediately after
        // signup or payment, which made valid credits look unavailable.
        const user = currentUser
        try {
            return await syncUserRecord(user)
        } catch (serverError) {
            // A rejected session, deletion fence or App Check denial must never
            // be bypassed by the direct Firestore fallback.
            const status = serverError?.status
            const transient = status === 0 || status >= 500
                || (serverError instanceof TypeError && /fetch|network/i.test(serverError.message))
            if (serverError?.signupRejected || !transient) throw serverError
            // Keep the direct read only as an offline fallback for an already
            // initialized account. Do not replace a known server balance with
            // an empty cache result.
            const { auth, db, doc, getDoc } = await loadFirebase()
            if (!db || auth.currentUser?.uid !== user.uid) throw serverError
            const userRef = doc(db, 'users', user.uid)
            const userSnap = await getDoc(userRef)
            if (auth.currentUser?.uid === user.uid && userSnap.exists()) {
                const cachedUser = userSnap.data()
                setUserData(cachedUser)
                return cachedUser
            }
            throw serverError
        }
    }

    const value = {
        currentUser,
        userData,
        loginWithGoogle,
        logout,
        refreshUserData,
        user: currentUser,
        isAuthenticated: !!currentUser,
        isLoadingAuth: loading,
        isLoadingPublicSettings: false,
        authError,
        navigateToLogin: () => {},
        checkAppState: () => {},
        appPublicSettings: null,
        isRazorpayReviewMode: RAZORPAY_REVIEW_MODE,
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}
