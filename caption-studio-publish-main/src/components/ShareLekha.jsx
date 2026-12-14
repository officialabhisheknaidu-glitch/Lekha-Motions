import { useState } from 'react'
import { Share2 } from 'lucide-react'

// Generic campaign only. Never include an account, project ID or invite token.
export const shareUrl = 'https://lekhacaptions.com/?utm_source=customer&utm_medium=referral&utm_campaign=share'

export default function ShareLekha() {
  const [status, setStatus] = useState('')
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }
  return (
    <div>
      <button type="button" onClick={copyLink} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition-colors hover:bg-white/[0.07]">
        <Share2 className="h-5 w-5 shrink-0" />
        <span>
          <span className="block text-sm font-bold">Share Lekha Captions</span>
          <span className="block text-xs text-gray-400" role="status">
            {status === 'copied' ? 'Link copied. Your projects stay private.' : 'Copy a link to the public homepage.'}
          </span>
        </span>
      </button>
      {status === 'manual' && <input className="mt-2 w-full rounded bg-white p-2 text-black" aria-label="Copy this public link"
        readOnly value={shareUrl} onFocus={event => event.target.select()} />}
    </div>
  )
}
