import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ExportPanel from '../ExportPanel'
import { apiRequest } from '@/lib/apiClient'
import { toast } from '@/components/ui/use-toast'

vi.mock('@/lib/AuthContext', () => {
  const account = {
    currentUser: { uid: 'alice', getIdToken: async () => 'fixture-token' },
    userData: { subscription_tier: 'free', credits_remaining: 1 },
    refreshUserData: async () => {},
  }
  return { useAuth: () => account }
})
vi.mock('@/lib/apiClient', () => ({ apiRequest: vi.fn(), getApiErrorMessage: error => error.message }))
vi.mock('@/lib/analytics', () => ({ getClientContext: vi.fn(), trackAnalytics: vi.fn() }))
vi.mock('@/components/ui/use-toast', () => ({ toast: vi.fn() }))

const key = 'lekha.activeExport.alice.clip'
const save = jobId => localStorage.setItem(key, JSON.stringify({ jobId, createdAt: Date.now() }))

afterEach(() => {
  cleanup()
  localStorage.removeItem(key)
  vi.resetAllMocks()
})

it.each(['status', 'result', 'incomplete'])('preserves the same export after an unavailable %s response', async stage => {
  save('first')
  if (stage !== 'status') apiRequest.mockResolvedValueOnce({ status: 'completed' })
  if (stage === 'incomplete') apiRequest.mockResolvedValueOnce({ status: 'completed', success: false })
  else apiRequest.mockRejectedValueOnce(Object.assign(new Error('Application not found'), { status: 404 }))
  render(<ExportPanel open fileId="clip" captions={[]} captionStyle={{}} />)
  fireEvent.click(await screen.findByText('Resume'))
  await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Export connection interrupted' })))
  expect(JSON.parse(localStorage.getItem(key)).jobId).toBe('first')
  expect(apiRequest.mock.calls.some(([url]) => url === '/api/export')).toBe(false)
  expect(screen.getByText('Resume')).toBeTruthy()
})

it('does not remove another tab’s newer receipt when an older job fails', async () => {
  save('first')
  apiRequest.mockImplementationOnce(async () => {
    save('second')
    return { status: 'failed', error: 'Fixture failure' }
  })
  render(<ExportPanel open fileId="clip" captions={[]} captionStyle={{}} />)
  fireEvent.click(await screen.findByText('Resume'))
  await waitFor(() => expect(toast).toHaveBeenCalled())
  expect(JSON.parse(localStorage.getItem(key)).jobId).toBe('second')
  expect(toast.mock.calls[0][0].description).not.toContain('No credit was charged')
})
