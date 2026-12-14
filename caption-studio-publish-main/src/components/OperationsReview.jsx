import { useState } from 'react'
import { apiRequest } from '@/lib/apiClient'

export default function OperationsReview({ user }) {
  const [review, setReview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function load() {
    setBusy(true)
    setError(false)
    setReview(null)
    try {
      const token = await user.getIdToken()
      setReview(await apiRequest('/api/admin/operations-review', {
        method: 'GET', cache: 'no-store', headers: { Authorization: 'Bearer ' + token },
      }))
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const date = value => value ? new Date(value).toLocaleString() : 'Check manually'
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-sm text-gray-300">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-white">Backups and support deadlines</h2>
        <button type="button" disabled={busy} onClick={load} className="rounded-md bg-white px-4 py-2 font-semibold text-black">
          {busy ? 'Checking…' : 'Check current status'}
        </button>
      </div>
      {error && <p role="alert">Status unavailable. Check the support queue and backup logs directly.</p>}
      {review && <div className="mt-3 space-y-3" aria-live="polite">
        <p>Nightly backup runs (UTC) · {review.backups?.map(row => row.day + ' ' + row.status).join(' · ') || 'Unknown'}</p>
        <p>Runs start after 20:00 UTC. A completed run still needs a separate restore check.</p>
        {review.cases == null ? <p>Support queue unavailable. Check Firestore directly.</p> : <>
          <p>{review.cases.length} open or in progress. {review.more && 'Only 25 shown. Check the full queue for other cases.'}</p>
          {review.cases.map(item => <div className="border-t border-white/10 pt-2" key={item.ticket}>
            <strong className="text-white">{item.ticket}</strong> · {item.queue} · {item.status.replace('_', ' ')}
            <p>Acknowledge by {date(item.acknowledge_by)} · Response or resolution due {date(item.due)}</p>
          </div>)}
        </>}
      </div>}
    </section>
  )
}
