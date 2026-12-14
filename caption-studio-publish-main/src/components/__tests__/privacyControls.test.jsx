import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import Login from '@/pages/Login'
import HelpAndSupport from '@/pages/HelpAndSupport'
import CookieConsentBanner from '@/components/CookieConsentBanner'
import PrivacyNominees from '@/components/PrivacyNominees'
import { trackAnalytics } from '@/lib/analytics'
import { getAnalyticsConsent, PENDING_ANALYTICS_KEY, reopenAnalyticsConsent, setAnalyticsConsent } from '@/lib/analyticsConsent'
import { getAdsConsent } from '@/lib/googleAds'

const { login, api } = vi.hoisted(() => ({ login: vi.fn(), api: vi.fn() }))
vi.mock('@/lib/firebaseLoader', () => ({ getLoadedFirebase: () => ({ appCheck: true }) }))
vi.mock('@/lib/AuthContext', () => ({ useAuth: () => ({ loginWithGoogle: login }) }))
vi.mock('@/lib/apiClient', () => ({ apiRequest: api, getApiErrorMessage: () => 'Try again' }))
vi.mock('@/components/support/SupportPageShell', () => ({ default: ({ children }) => children }))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  window.localStorage.clear()
  window.history.replaceState({}, '', '/')
})

describe('Adult access and privacy requests', () => {
  it('blocks sign-in without an age choice, declines measurement for minors, and offers help', () => {
    render(<MemoryRouter><Login /></MemoryRouter>)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByText('Sign up with Google'))
    expect(login).not.toHaveBeenCalled()
    fireEvent.click(screen.getByLabelText(/under 18/))
    expect(screen.getByText('Sign up with Google').closest('button').disabled).toBe(true)
    expect(screen.getByRole('link', { name: /removal/ }).getAttribute('href')).toContain('privacy=child')
    expect(getAnalyticsConsent()).toBe('denied')
    expect(getAdsConsent()).toBe('denied')
    expect(api).not.toHaveBeenCalled()
  })

  it('requires both choices and sends no date of birth', async () => {
    login.mockResolvedValue({ redirected: true })
    render(<MemoryRouter><Login /></MemoryRouter>)
    fireEvent.click(screen.getByLabelText(/18 or older/))
    fireEvent.click(screen.getByText('Sign up with Google'))
    expect(login).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByText('Sign up with Google'))
    await waitFor(() => expect(login).toHaveBeenCalledWith({ consent: {
      granted: true, adultConfirmed: true, startedAt: expect.any(Number),
      termsVersion: '2026-12-11', privacyVersion: '2026-12-11',
    } }))
  })

  it('does not treat earlier cookie grants as adult declarations', () => {
    window.localStorage.setItem('lekha.analytics-consent.adult.v2', 'granted')
    window.localStorage.setItem('lekha.ads-consent.adult.v2', 'granted')
    render(<MemoryRouter><CookieConsentBanner /></MemoryRouter>)
    expect(getAnalyticsConsent()).toBe('')
    expect(getAdsConsent()).toBe('')
    expect(screen.getByText(/18\+ and accept/)).toBeTruthy()
    fireEvent.click(screen.getByText('Reject'))
    expect(getAdsConsent()).toBe('denied')
  })

  it('lets adults allow advertising separately and withdraw it from cookie settings', () => {
    render(<MemoryRouter><CookieConsentBanner /><button onClick={reopenAnalyticsConsent}>Cookie settings</button></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Choose settings' }))
    fireEvent.click(screen.getByLabelText('Advertising measurement'))
    expect(screen.getByRole('button', { name: 'Save choices' }).disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('I’m 18 or older'))
    fireEvent.click(screen.getByRole('button', { name: 'Save choices' }))
    expect(getAnalyticsConsent()).toBe('denied')
    expect(getAdsConsent()).toBe('granted')
    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
    expect(screen.getByLabelText('Advertising measurement').checked).toBe(true)
    expect(getAdsConsent()).toBe('granted')
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    expect(getAdsConsent()).toBe('denied')
  })

  it('does not send or queue optional first-party events after refusal or withdrawal', async () => {
    await trackAnalytics('before')
    expect(api).not.toHaveBeenCalled()
    setAnalyticsConsent('granted')
    api.mockRejectedValueOnce(new Error('offline'))
    await trackAnalytics('allowed')
    expect(window.localStorage.getItem(PENDING_ANALYTICS_KEY)).toContain('allowed')
    setAnalyticsConsent('denied')
    window.dispatchEvent(new Event('online'))
    await trackAnalytics('after')
    expect(api).toHaveBeenCalledTimes(1)
    expect(window.localStorage.getItem(PENDING_ANALYTICS_KEY)).toBeNull()
  })

  it('saves and revokes nominations only on explicit submission', async () => {
    const user = { getIdToken: async () => 'owner-token' }
    const contact = { name: 'Sam', email: 'sam@example.com' }
    api.mockResolvedValueOnce({ nominees: [contact] }).mockResolvedValueOnce({ nominees: [] })
    render(<PrivacyNominees user={user} />)
    fireEvent.click(screen.getByText('Add nominee'))
    fireEvent.change(screen.getByLabelText('Nominee 1 name'), { target: { value: contact.name } })
    fireEvent.change(screen.getByLabelText('Nominee 1 email'), { target: { value: contact.email } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByText('Save nominations'))
    await screen.findByText(/Nominations saved/)
    expect(JSON.parse(api.mock.calls[0][1].body)).toEqual({ id_token: 'owner-token', nominees: [contact], permission_confirmed: true })
    fireEvent.click(screen.getByText('Remove'))
    expect(api).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('Revoke all nominations'))
    await screen.findByText('All nominations revoked.')
    expect(JSON.parse(api.mock.calls[1][1].body).nominees).toEqual([])
  })

  it('limits fields by topic and provides a complaint copy without forcing optional consent', async () => {
    const report = { account_email: 'tester@example.com', issue_type: 'Consumer complaint', description: 'Please review my case' }
    api.mockResolvedValueOnce({ ticket_id: 'SUP-COPY', report })
    render(<MemoryRouter><HelpAndSupport /></MemoryRouter>)
    expect(screen.getByLabelText(/Browser and device/).required).toBe(false)
    fireEvent.change(screen.getByLabelText(/Browser and device/), { target: { value: 'private device' } })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Refund' } })
    expect(screen.queryByLabelText(/Browser and device/)).toBeNull()
    fireEvent.change(screen.getByLabelText(/Razorpay payment ID/), { target: { value: 'pay_private' } })
    expect(screen.getByRole('checkbox').checked).toBe(false)
    expect(screen.getByRole('checkbox').required).toBe(true)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: report.issue_type } })
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.change(screen.getByLabelText('Your contact email'), { target: { value: report.account_email } })
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: report.description } })
    fireEvent.click(screen.getByText('Submit support request'))
    await screen.findByText('Download a copy')
    expect(screen.getByText(/Please review my case/)).toBeTruthy()
    expect(JSON.parse(api.mock.calls[0][1].body)).toMatchObject({ ...report, payment_id: '', browser_device: '' })
    expect(JSON.stringify(localStorage)).not.toContain(report.description)
  })

  it('routes refund links to a ticket and keeps the draft if submission fails', async () => {
    api.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ ticket_id: 'SUP-REFUND' })
    render(<MemoryRouter initialEntries={['/helpandsupport?topic=support']}>
      <Link to="/helpandsupport?topic=refund">Refund form</Link>
      <HelpAndSupport />
    </MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Account email'), { target: { value: 'case@example.com' } })
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'I was charged twice.' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByText('Refund form'))
    expect(screen.getByRole('combobox').value).toBe('Refund')
    expect(screen.getByRole('checkbox').checked).toBe(false)
    expect(screen.getByLabelText(/Razorpay payment ID/).required).toBe(false)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByText('Submit support request'))
    expect((await screen.findByRole('alert')).textContent).toContain('Contact customer care')
    expect(screen.getByLabelText('What happened?').value).toBe('I was charged twice.')
    fireEvent.click(screen.getByText('Submit support request'))
    await screen.findByText('SUP-REFUND')
    expect(JSON.parse(api.mock.calls[1][1].body)).toMatchObject({
      account_email: 'case@example.com', issue_type: 'Refund', payment_id: '', description: 'I was charged twice.',
    })
    expect(screen.getByRole('combobox').value).toBe('Refund')
  })

  it('lets a nominee open a ticket without a login, device details or proof uploads', async () => {
    api.mockResolvedValue({ ticket_id: 'SUP-TEST', respond_by: '2027-01-10T12:00:00Z' })
    render(<MemoryRouter initialEntries={['/helpandsupport?privacy=nominee']}><HelpAndSupport /></MemoryRouter>)
    expect(screen.getByRole('combobox').value).toBe('Nominee request')
    expect(screen.queryByLabelText('Browser and device')).toBeNull()
    fireEvent.change(screen.getByLabelText('Your contact email'), { target: { value: 'sam@example.com' } })
    fireEvent.change(screen.getByLabelText('Describe your request'), { target: { value: 'Verify my nomination' } })
    fireEvent.click(screen.getByText('Submit support request'))
    await screen.findByText(/Response due by/)
    expect(JSON.parse(api.mock.calls[0][1].body).issue_type).toBe('Nominee request')
  })

  it('accepts a copyright report through the support form without an account', async () => {
    api.mockResolvedValue({ ticket_id: 'SUP-RIGHTS' })
    render(<MemoryRouter initialEntries={['/helpandsupport?topic=content-report']}><HelpAndSupport /></MemoryRouter>)
    expect(screen.getByRole('combobox').value).toBe('Content or copyright report')
    fireEvent.change(screen.getByLabelText('Your contact email'), { target: { value: 'rights@example.com' } })
    fireEvent.change(screen.getByLabelText('What happened?'), { target: { value: 'Copyright report details' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit support request' }))
    await screen.findByText('SUP-RIGHTS')
    expect(JSON.parse(api.mock.calls[0][1].body)).toMatchObject({
      issue_type: 'Content or copyright report', job_id: '', payment_id: '', media_details: '',
    })
  })
})
