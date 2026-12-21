import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { apiRequest } from '../../lib/apiClient'
import { AuthProvider, useAuth } from '../AuthContext'

const firebase = vi.hoisted(() => ({
  auth: { currentUser: null },
  initializeFirebaseAppCheck: vi.fn(),
  getRedirectResult: null,
  onAuthStateChanged: null,
  signInAnonymously: null,
  signOut: null,
}))
const { loadFirebase } = vi.hoisted(() => ({ loadFirebase: vi.fn() }))
vi.mock('../../lib/firebaseLoader', () => ({ loadFirebase }))
vi.mock('../../lib/apiClient', () => ({ apiRequest: vi.fn() }))
vi.mock('@/components/ui/use-toast', () => ({ toast: vi.fn() }))

function RefreshProbe({ onResult }) {
  const { currentUser, refreshUserData } = useAuth()
  return <button type="button" disabled={!currentUser} onClick={() => refreshUserData().then(onResult, onResult)}>refresh</button>
}

function Probe() {
  const { isLoadingAuth, logout } = useAuth()
  return <button type="button" onClick={logout}>{isLoadingAuth ? 'loading' : 'ready'}</button>
}

let idleCallback
beforeEach(() => {
  window.sessionStorage.clear()
  firebase.auth.currentUser = null
  firebase.initializeFirebaseAppCheck.mockClear()
  vi.mocked(apiRequest).mockReset()
  idleCallback = null
  firebase.getRedirectResult = vi.fn(async () => null)
  firebase.onAuthStateChanged = vi.fn((_auth, onChange) => {
    onChange(null)
    return vi.fn()
  })
  firebase.signInAnonymously = vi.fn()
  firebase.signOut = vi.fn(async () => {})
  loadFirebase.mockReset()
  loadFirebase.mockResolvedValue(firebase)
  window.requestIdleCallback = vi.fn((callback) => {
    idleCallback = callback
    return 7
  })
  window.cancelIdleCallback = vi.fn()
})
afterEach(() => {
  cleanup()
  delete window.requestIdleCallback
  delete window.cancelIdleCallback
  window.history.pushState({}, '', '/')
})

describe('Firebase loading', () => {
  it('loads Firebase at once on app routes such as login', async () => {
    window.history.pushState({}, '', '/login')
    render(<AuthProvider><Probe /></AuthProvider>)
    expect(loadFirebase).toHaveBeenCalledTimes(1)
    expect(window.requestIdleCallback).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('ready'))
    expect(firebase.onAuthStateChanged).toHaveBeenCalledWith(firebase.auth, expect.any(Function))
  })

  it('waits for an idle browser on marketing pages', async () => {
    window.history.pushState({}, '', '/')
    render(<AuthProvider><Probe /></AuthProvider>)
    expect(loadFirebase).not.toHaveBeenCalled()
    expect(screen.getByRole('button').textContent).toBe('loading')
    await act(async () => idleCallback())
    expect(loadFirebase).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('ready'))
  })

  it('cancels a pending idle load and unsubscribes on unmount', async () => {
    window.history.pushState({}, '', '/faq')
    const { unmount } = render(<AuthProvider><Probe /></AuthProvider>)
    unmount()
    expect(window.cancelIdleCallback).toHaveBeenCalledWith(7)
    expect(loadFirebase).not.toHaveBeenCalled()
  })

  it('reports a failed Firebase load instead of loading forever', async () => {
    window.history.pushState({}, '', '/Dashboard')
    loadFirebase.mockRejectedValueOnce(new Error('chunk failed'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<AuthProvider><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('ready'))
  })

  it('restores a fresh same-tab declaration once when redirect and auth callbacks overlap', async () => {
    window.history.pushState({}, '', '/login')
    const user = { uid: 'a', getIdToken: async () => 'tok' }
    firebase.auth.currentUser = user
    firebase.getRedirectResult.mockResolvedValue({ user })
    firebase.onAuthStateChanged.mockImplementation((_auth, change) => { change(user); return vi.fn() })
    window.sessionStorage.setItem('lekha.pendingConsent.v2', JSON.stringify({
      granted: true, adultConfirmed: true, termsVersion: '2026-12-11', privacyVersion: '2026-12-11', startedAt: Date.now(),
    }))
    vi.mocked(apiRequest).mockResolvedValue({ user: { uid: 'a' } })
    render(<AuthProvider><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('ready'))
    expect(firebase.initializeFirebaseAppCheck).toHaveBeenCalledTimes(1)
    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(JSON.parse(vi.mocked(apiRequest).mock.calls[0][1].body).adult_confirmed).toBe(true)
    expect(window.sessionStorage.getItem('lekha.pendingConsent.v2')).toBeNull()
  })

  it('discards stale declarations and ends a session requiring reacceptance', async () => {
    window.history.pushState({}, '', '/login')
    const user = { uid: 'old', getIdToken: async () => 'tok' }
    firebase.auth.currentUser = user
    firebase.onAuthStateChanged.mockImplementation((_auth, change) => { change(user); return vi.fn() })
    window.sessionStorage.setItem('lekha.pendingConsent.v2', JSON.stringify({
      granted: true, adultConfirmed: true, startedAt: Date.now() - 16 * 60 * 1000,
    }))
    vi.mocked(apiRequest).mockRejectedValue({ data: { detail: { code: 'adult_confirmation_required', message: 'Sign in again' } } })
    render(<AuthProvider><Probe /></AuthProvider>)
    await waitFor(() => expect(firebase.signOut).toHaveBeenCalledWith(firebase.auth))
    expect(JSON.parse(vi.mocked(apiRequest).mock.calls[0][1].body).adult_confirmed).toBe(false)
    expect(window.sessionStorage.getItem('lekha.pendingConsent.v2')).toBeNull()
  })

  it.each([401, 403, 409])('never reads Firestore when account refresh is rejected (%s)', async (status) => {
    window.history.pushState({}, '', '/login')
    const user = { uid: 'a', getIdToken: async () => 'tok' }
    firebase.auth.currentUser = user
    firebase.onAuthStateChanged.mockImplementation((_auth, change) => { change(user); return vi.fn() })
    firebase.db = {}
    firebase.doc = vi.fn()
    firebase.getDoc = vi.fn()
    const rejection = Object.assign(new Error('Request rejected'), { status })
    vi.mocked(apiRequest).mockResolvedValueOnce({ user: { uid: 'a' } }).mockRejectedValueOnce(rejection)
    const result = vi.fn()
    render(<AuthProvider><RefreshProbe onResult={result} /></AuthProvider>)
    await waitFor(() => expect(screen.getByRole('button').disabled).toBe(false))
    await act(async () => fireEvent.click(screen.getByRole('button')))
    expect(result).toHaveBeenCalledWith(rejection)
    expect(firebase.getDoc).not.toHaveBeenCalled()
  })

  it('signs out through the loaded module', async () => {
    window.history.pushState({}, '', '/login')
    render(<AuthProvider><Probe /></AuthProvider>)
    await waitFor(() => expect(screen.getByRole('button').textContent).toBe('ready'))
    await act(async () => fireEvent.click(screen.getByRole('button')))
    expect(firebase.signOut).toHaveBeenCalledWith(firebase.auth)
  })
})
