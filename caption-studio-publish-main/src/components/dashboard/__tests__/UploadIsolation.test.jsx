import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import UploadModal from '../UploadModal'
import { readVideoDuration, uploadFileWithRecovery } from '@/lib/resilientUpload'

const session = vi.hoisted(() => ({ currentUser: null }))
vi.mock('@/lib/AuthContext', () => ({ useAuth: () => session }))
vi.mock('@/lib/analytics', () => ({ getClientContext: vi.fn(), trackAnalytics: vi.fn() }))
vi.mock('@/lib/resilientUpload', () => ({
  MAX_VIDEO_UPLOAD_BYTES: 524288000,
  readVideoDuration: vi.fn(),
  uploadFileWithRecovery: vi.fn(),
  isRetryableUploadError: () => false,
}))

const dialog = () => <MemoryRouter><UploadModal open onClose={vi.fn()} onUpload={vi.fn()} /></MemoryRouter>
const choose = name => fireEvent.change(screen.getByLabelText('Choose a video'), {
  target: { files: [new File(['test'], name, { type: 'video/mp4' })] },
})

beforeEach(() => {
  session.currentUser = { uid: 'alice', getIdToken: async () => 'alice-token' }
  readVideoDuration.mockResolvedValue(5)
  uploadFileWithRecovery.mockImplementation(() => new Promise(() => {}))
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it.each(['close', 'switch', 'replace'])('ignores metadata after %s', async action => {
  let finish
  readVideoDuration.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  const view = render(dialog())
  choose('first.mp4')
  if (action === 'close') view.unmount()
  if (action === 'switch') {
    session.currentUser = { uid: 'bob' }
    view.rerender(dialog())
  }
  if (action === 'replace') choose('second.mp4')
  await act(async () => finish(5))
  expect(uploadFileWithRecovery.mock.calls.map(([file]) => file.name))
    .toEqual(action === 'replace' ? ['second.mp4'] : [])
})

it('aborts the old upload and clears its selection on an account change', async () => {
  const view = render(dialog())
  choose('private.mp4')
  await waitFor(() => expect(uploadFileWithRecovery).toHaveBeenCalledOnce())
  const { signal } = uploadFileWithRecovery.mock.calls[0][1]
  expect(signal.aborted).toBe(false)
  session.currentUser = { uid: 'bob' }
  view.rerender(dialog())
  expect(signal.aborted).toBe(true)
  expect(screen.getByText('Upload Video')).toBeTruthy()
})
