import { useState } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { apiRequest, getApiErrorMessage } from '@/lib/apiClient'

import { supportEmail as SUPPORT_EMAIL } from '@/lib/business'
import RequestReceipt from '@/components/support/RequestReceipt'

// Feedback goes through the support intake (issue type "feedback"), so it is
// stored, rate limited and alerted exactly like a Help & Support ticket.
// Signed-in users reply to their account email without it being shown; the
// popover shows the support address instead.
export default function FeedbackButton({ email = '' }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [rating, setRating] = useState('')
  const prefix = rating ? `Satisfaction ${rating}/5\n` : ''
  const description = prefix + message.trim()
  const [contact, setContact] = useState(email)
  const [confirmed, setConfirmed] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [status, setStatus] = useState({ sending: false, error: '', ticket: '' })

  const send = async (event) => {
    event.preventDefault()
    if (!confirmed || status.sending || description.length > 5000) return
    setStatus({ sending: true, error: '', ticket: '' })
    try {
      const result = await apiRequest('/api/support-request', {
        method: 'POST',
        body: JSON.stringify({
          account_email: contact.trim(),
          issue_type: 'feedback',
          description,
        }),
      })
      setMessage('')
      setRating('')
      setReceipt(result)
      setConfirmed(false)
      setStatus({ sending: false, error: '', ticket: result.ticket_id || 'sent' })
    } catch (error) {
      setStatus({ sending: false, error: getApiErrorMessage(error), ticket: '' })
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setReceipt(null)
          setConfirmed(false)
          setStatus(previous => previous.sending ? previous : { sending: false, error: '', ticket: '' })
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Send feedback"
          className="h-8 rounded-lg border border-white/10 bg-white/[0.03] text-gray-200 hover:text-white hover:bg-white/10 font-semibold"
        >
          <MessageSquarePlus className="w-4 h-4 lg:mr-2" />
          <span className="hidden lg:inline">Feedback</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[95vw] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto bg-zinc-900 border-white/10 p-4 text-white">
        {status.ticket ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold">Thanks, we got it.</p>
            <p className="text-xs text-gray-400">Reference {status.ticket}. We read every message.</p>
            <RequestReceipt receipt={receipt} />
          </div>
        ) : (
          <form onSubmit={send} className="space-y-3">
            <p className="text-sm font-semibold">Tell us what to improve</p>
            <label className="block text-xs text-gray-300">
              How satisfied are you with Lekha? (optional)
              <select disabled={status.sending} value={rating} onChange={event => setRating(event.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-zinc-950 p-2 text-sm text-white">
                <option value="">Skip rating</option>
                {['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'].map((label, index) =>
                  <option key={label} value={index + 1}>{index + 1} · {label}</option>)}
              </select>
            </label>
            <textarea
              readOnly={status.sending}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              placeholder="What worked, what didn't, what you'd like next…"
              aria-label="Your feedback"
              className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-sm text-white placeholder:text-gray-500 focus:border-[#F5A623] focus:outline-none"
            />
            {!email && (
              <input
                type="email"
                readOnly={status.sending}
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                required
                placeholder="Your email, so we can reply"
                aria-label="Your email"
                className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-sm text-white placeholder:text-gray-500 focus:border-[#F5A623] focus:outline-none"
              />
            )}
            <p className="text-xs text-gray-400">
              Or email us at{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#F5A623] hover:underline">{SUPPORT_EMAIL}</a>
            </p>
            <label className="flex items-start gap-2 text-xs leading-5 text-gray-300">
              <input type="checkbox" className="mt-1" disabled={status.sending} checked={confirmed} required onChange={e => setConfirmed(e.target.checked)} />
              <span>I agree to the use of my email and message to review and respond to feedback.{' '}
                <a href="/privacypolicy" target="_blank" rel="noopener noreferrer" className="underline">Privacy Policy</a>
              </span>
            </label>
            {status.error && <p role="alert" className="text-xs text-red-300">{status.error}</p>}
            {description.length > 5000 && <p role="alert" className="text-xs text-red-300">Shorten your message by {description.length - 5000} characters or remove the rating.</p>}
            <Button
              type="submit"
              size="sm"
              disabled={!confirmed || status.sending || message.trim().length < 10 || description.length > 5000}
              className="w-full bg-[#F5A623] text-black font-semibold hover:bg-[#ffb83d]"
            >
              {status.sending ? 'Sending…' : 'Send feedback'}
            </Button>
          </form>
        )}
      </PopoverContent>
    </Popover>
  )
}
