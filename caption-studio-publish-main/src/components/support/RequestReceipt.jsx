const fields = [
  ['issue_type', 'Topic'], ['account_email', 'Email'], ['job_id', 'Project'],
  ['payment_id', 'Payment reference'], ['browser_device', 'Browser and device'],
  ['media_details', 'Video details'], ['description', 'Message'],
]

// Keep the copy in memory only. Never put report text in a URL or browser storage.
export default function RequestReceipt({ receipt }) {
  if (!receipt?.report) return null
  const text = [
    'Lekha Captions · ' + receipt.ticket_id,
    receipt.received_at && 'Received ' + receipt.received_at,
    receipt.acknowledge_by && 'Acknowledgement due ' + receipt.acknowledge_by,
    receipt.respond_by && 'Privacy response due ' + receipt.respond_by,
    receipt.resolve_by && 'Consumer complaint resolution due ' + receipt.resolve_by,
    ...fields.filter(([key]) => receipt.report[key]).map(([key, label]) => label + '\n' + receipt.report[key]),
  ].filter(Boolean).join('\n\n')

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = receipt.ticket_id + '.txt'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="my-3 space-y-2 text-sm">
      <details>
        <summary className="cursor-pointer font-semibold">View your submitted request</summary>
        <p className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap break-words">{text}</p>
      </details>
      <button type="button" className="underline underline-offset-4" onClick={download}>Download a copy</button>
      <p className="text-xs">Save your copy before leaving this page. It may contain personal information.</p>
    </div>
  )
}
