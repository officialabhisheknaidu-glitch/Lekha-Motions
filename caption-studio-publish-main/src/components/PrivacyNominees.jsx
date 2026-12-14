import { useEffect, useState } from 'react'
import { apiRequest } from '@/lib/apiClient'

export default function PrivacyNominees({ user, initial = [], refresh }) {
  const [saved, setSaved] = useState(initial)
  const [rows, setRows] = useState(initial)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (window.location.hash === '#nominees') document.getElementById('nominees')?.scrollIntoView?.()
  }, [])

  function edit(next) {
    setRows(next)
    setConfirmed(false)
    setNotice('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (busy || (rows.length && !confirmed)) return
    setBusy(true)
    setError('')
    try {
      const token = await user.getIdToken()
      const result = await apiRequest('/api/account-nominees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ id_token: token, nominees: rows, permission_confirmed: confirmed }),
      })
      setRows(result.nominees)
      setSaved(result.nominees)
      setConfirmed(false)
      setNotice(result.nominees.length ? 'Nominations saved. Tell your nominees how to contact us.' : 'All nominations revoked.')
      refresh?.().catch(() => {})
    } catch (err) {
      setError(err?.message || 'We could not save your changes. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="nominees" className="mt-5 rounded-3xl border border-white/10 bg-[#101010]/90 p-5 sm:p-6">
      <h2 className="text-xl font-black">Privacy nominees</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-300">
        Name up to five adults who can exercise your privacy rights if you die or become unable to act.
        They get no login access. We verify their identity and authority before acting.
        We do not contact them automatically. Removing a name and saving revokes that nomination.
      </p>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="min-w-0">
          {rows.map((row, index) => (
            <div key={index} className="mt-4 flex flex-wrap items-end gap-3">
              {['name', 'email'].map(field => (
                <label key={field} className="grid min-w-0 flex-1 basis-48 gap-1 text-sm text-gray-300">
                  Nominee {index + 1} {field}
                  <input type={field === 'email' ? 'email' : 'text'} autoComplete="off" required
                    maxLength={field === 'name' ? 120 : 254} value={row[field]}
                    className="min-w-0 rounded-lg border border-white/20 bg-black px-3 py-2 text-white"
                    onChange={event => edit(rows.map((item, i) => i === index ? { ...item, [field]: event.target.value } : item))} />
                </label>
              ))}
              <button type="button" className="py-2 text-sm text-red-200 underline" aria-label={'Remove nominee ' + (index + 1)}
                onClick={() => edit(rows.filter((_, i) => i !== index))}>Remove</button>
            </div>
          ))}
          {rows !== saved && rows.length > 0 && (
            <label className="mt-4 flex items-start gap-2 text-sm text-gray-200">
              <input type="checkbox" className="mt-1" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
              Everyone listed is 18 or older and has agreed to share these details for nomination.
            </label>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm font-semibold">
            {rows.length < 5 && <button type="button" className="text-amber-300 underline"
              onClick={() => edit([...rows, { name: '', email: '' }])}>Add nominee</button>}
            {rows !== saved && <>
              <button type="submit" className="rounded-lg bg-white px-4 py-2 text-black">
                {busy ? 'Saving…' : rows.length ? 'Save nominations' : 'Revoke all nominations'}
              </button>
              <button type="button" onClick={() => edit(saved)}>Cancel</button>
            </>}
          </div>
        </fieldset>
        {notice && <p role="status" className="mt-3 text-sm text-green-200">{notice}</p>}
        {error && <p role="alert" className="mt-3 text-sm text-red-200">{error}</p>}
      </form>
      <p className="mt-4 text-sm text-gray-300">
        <a className="underline" href="/helpandsupport?privacy=nominee">Act as a nominee</a>
        {' · '}<a className="underline" href="/helpandsupport?privacy=grievance">Raise a privacy complaint</a>
      </p>
    </section>
  )
}
