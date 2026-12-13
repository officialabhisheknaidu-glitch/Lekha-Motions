import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import OperationsReview from '@/components/OperationsReview'
import ShareLekha, { shareUrl } from '@/components/ShareLekha'
import HelpAndSupport from '@/pages/HelpAndSupport'

const api = vi.hoisted(() => vi.fn())
vi.mock('@/lib/apiClient', () => ({ apiRequest: api, getApiErrorMessage: () => 'Try again' }))
vi.mock('@/components/support/SupportPageShell', () => ({ default: ({ children }) => children }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

it('offers invoice help without putting a payment reference in the URL', () => {
  render(<MemoryRouter initialEntries={['/helpandsupport?topic=invoice']}><HelpAndSupport /></MemoryRouter>)
  expect(screen.getByRole('combobox').value).toBe('Payment or credits')
  expect(screen.getByLabelText(/Razorpay payment ID/).value).toBe('')
  expect(screen.getByText(/For an invoice request/)).toBeTruthy()
  expect(api).not.toHaveBeenCalled()
})

it('shows the public share link when clipboard access is blocked', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
  render(<ShareLekha />)
  fireEvent.click(screen.getByRole('button'))
  expect((await screen.findByRole('textbox')).value).toBe(shareUrl)
  expect(new URL(shareUrl).searchParams.get('utm_medium')).toBe('referral')
})

it('reads support only on demand, authenticates and distinguishes unavailable data', async () => {
  api.mockResolvedValue({ backups: [{ day: '2026-12-11', status: 'unknown' }], cases: null })
  render(<OperationsReview user={{ getIdToken: async () => 'fixture' }} />)
  expect(api).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button'))
  await screen.findByText(/Support queue unavailable/)
  expect(api).toHaveBeenCalledWith('/api/admin/operations-review', expect.objectContaining({
    cache: 'no-store', headers: { Authorization: 'Bearer fixture' },
  }))
  expect(screen.getByText(/2026-12-11 unknown/)).toBeTruthy()
})
