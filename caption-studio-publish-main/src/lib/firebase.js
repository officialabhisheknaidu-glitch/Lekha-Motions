import { initializeApp } from 'firebase/app';
import { initializeAnalytics, isSupported as isAnalyticsSupported, setAnalyticsCollectionEnabled } from 'firebase/analytics'
import { updateGoogleConsent } from '@/lib/googleConsent'
import { getToken, initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth, GoogleAuthProvider, signInAnonymously, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { getAnalyticsConsent, onAnalyticsConsentChange } from '@/lib/analyticsConsent';

// Your web app's Firebase configuration
// These will be securely loaded from Replit Secrets (Environment Variables)
const configuredAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
// Google OAuth only accepts callback URLs registered on its client. Use the
// Firebase-managed auth domain configured for this project (rather than a
// visitor's custom website host) so it always returns through the registered
// /__/auth/handler endpoint and then back to the page that started sign-in.
const authDomain = configuredAuthDomain;

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

let app;
let auth;
let db;
let googleProvider;
let appCheck;
let analytics;

try {
    app = initializeApp(firebaseConfig);
    // Register App Check before Firebase Auth restores a session on app routes.
    // Public marketing pages still defer the provider until an actual sign-in.
    const path = typeof window !== 'undefined' ? window.location.pathname.toLowerCase().replace(/\/$/, '') : '';
    if (['/login', '/dashboard', '/useraccount', '/adminops'].includes(path)
        && import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY) {
        initializeFirebaseAppCheck();
    }
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    // Firebase sign-out does not end the browser's Google session. Always show
    // Google's account chooser so a returning user can select another email.
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    // The Firebase SDK can resolve the property's measurement ID from the
    // app's web config. Keep development/test traffic opt-in by build config.
    const useWebConfig = import.meta.env.PROD && firebaseConfig.appId && firebaseConfig.apiKey;
    if ((firebaseConfig.measurementId || useWebConfig) && typeof window !== 'undefined') {
        // Analytics sets cookies, so it waits for the visitor's consent; a later
        // rejection stops collection for the rest of the page view.
        const applyConsent = (choice) => {
            if (choice === 'granted' && !analytics) {
                isAnalyticsSupported()
                    .then((supported) => {
                        if (!supported || analytics || getAnalyticsConsent() !== 'granted') return
                        updateGoogleConsent({ analytics: true })
                        analytics = initializeAnalytics(app, {
                            config: { allow_google_signals: false, allow_ad_personalization_signals: false },
                        })
                    })
                    .catch(() => {
                        // Analytics is optional; unsupported browsers must retain auth/editor access.
                    });
            } else if (analytics) {
                const enabled = choice === 'granted' && getAnalyticsConsent() === 'granted'
                setAnalyticsCollectionEnabled(analytics, enabled)
                updateGoogleConsent({ analytics: enabled })
            }
        };
        applyConsent(getAnalyticsConsent());
        onAnalyticsConsentChange(applyConsent);
    }
} catch (error) {
    console.warn("Firebase failed to initialize. Running in local dev mode without Firebase.", error.message);
}

export function initializeFirebaseAppCheck() {
    // Public pages do not need attestation. Starting reCAPTCHA on module load
    // produces third-party timeouts in privacy-restricted browsers even when
    // visitors only read help or legal content. Protected API requests still
    // initialize the provider and obtain a token before they are sent.
    if (!appCheck) {
        const siteKey = String(import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY || '').trim()
        if (!app || !siteKey) {
            if (import.meta.env.PROD) throw new Error('App security verification is not configured.')
            return null
        }
        appCheck = initializeAppCheck(app, {
            provider: new ReCaptchaEnterpriseProvider(siteKey),
            isTokenAutoRefreshEnabled: true,
        })
    }
    return appCheck;
}

export async function getFirebaseAppCheckToken(forceRefresh = false) {
    const instance = initializeFirebaseAppCheck();
    if (!instance) return '';
    const result = await getToken(instance, forceRefresh);
    return String(result?.token || '');
}

export { auth, db, googleProvider, appCheck, analytics, signInAnonymously, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, doc, setDoc, getDoc, updateDoc };
