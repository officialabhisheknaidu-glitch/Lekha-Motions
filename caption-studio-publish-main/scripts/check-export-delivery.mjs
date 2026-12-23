import assert from 'node:assert/strict'
import { submitWhenAvailable, alternateExportDownloadUrl, boundedExportRequest, EXPORT_MONITOR_WINDOW_MS, monitorExportStatus, startExportDownload } from '../src/components/dashboard/exportDelivery.js'

let elapsed = 0
const states = []
await monitorExportStatus({
  now: () => elapsed,
  sleep: async () => { elapsed += 6 * 60 * 1000 },
  request: async () => ({ status: elapsed >= 12 * 60 * 1000 ? 'completed' : 'processing' }),
  onStatus: payload => states.push(payload.status),
})
assert.deepEqual(states, ['processing', 'processing', 'completed'])
assert.ok(elapsed > 10 * 60 * 1000, 'a valid job can outlive the old ten-minute UI limit')
assert.ok(EXPORT_MONITOR_WINDOW_MS >= 60 * 60 * 1000)

const pollIntervals = []
for (const error of [
  { status: 404, data: { message: 'Application not found' } },
  { status: 401 }, { status: 403 }, new DOMException('Changed account', 'AbortError'),
]) {
  await assert.rejects(monitorExportStatus({
    sleep: async () => assert.fail('Permanent errors must stop polling without expiring the receipt'),
    request: async () => { throw error },
  }), actual => actual === error && !actual.exportStatus)
}
const missing = { status: 404, data: { detail: 'Export job not found' } }
let misses = 0
await assert.rejects(monitorExportStatus({
  sleep: async () => {},
  request: async () => { misses += 1; throw missing },
}), error => error.exportStatus === 'missing')
assert.equal(misses, 4)
const intermittent = [missing, missing, missing, { status: 503 }, missing, { status: 429 }]
await monitorExportStatus({
  sleep: async () => {},
  request: async () => {
    if (intermittent.length) throw intermittent.shift()
    return { status: 'completed' }
  },
})
let pollRequests = 0
await monitorExportStatus({
  now: () => 25000,
  request: async () => ({ status: ['queued', 'processing', 'completed'][pollRequests++] }),
  pollDelay: status => status === 'queued' ? 4000 : 3000,
  sleep: async ms => { pollIntervals.push(ms) },
})
assert.deepEqual(pollIntervals, [4000, 3000], 'monitoring must retain the editor backoff policy')

elapsed = 0
await assert.rejects(monitorExportStatus({
  now: () => elapsed, timeoutMs: 1000,
  sleep: async ms => { elapsed += ms },
  request: async () => ({ status: 'processing' }),
}), error => error.exportStatus === 'monitoring_paused' && !error.message.includes('retry'))
await assert.rejects(monitorExportStatus({
  sleep: async () => {}, request: async () => ({ status: 'failed', error: 'Worker failed' }),
}), error => error.exportStatus === 'failed')
await assert.rejects(monitorExportStatus({
  sleep: async () => {}, request: async () => ({ status: 'cancelled' }),
}), error => error.name === 'AbortError' && error.exportStatus === 'cancelled')

let transportSignal
await assert.rejects(boundedExportRequest(signal => {
  transportSignal = signal
  return new Promise(() => {}) // a stalled transport ignoring abort
}, { timeoutMs: 20 }), error => error.name === 'ExportRequestTimeout')
assert.equal(transportSignal.aborted, true)
const cancelled = new AbortController()
cancelled.abort()
let sent = false
await assert.rejects(boundedExportRequest(async () => { sent = true }, { signal: cancelled.signal }), { name: 'AbortError' })
assert.equal(sent, false)

let clicks = 0
let removed = false
const link = { click: () => clicks++, remove: () => { removed = true } }
const doc = { baseURI: 'https://app.example/Dashboard', createElement: () => link, body: { appendChild: () => {} } }
startExportDownload('https://media.example/exports/private.mp4?signature=private', 'my_clip_captioned.mp4', { document: doc })
assert.equal(clicks, 1)
assert.equal(link.href, 'https://media.example/exports/private.mp4?signature=private')
assert.equal(link.download, 'my_clip_captioned.mp4')
assert.equal(link.referrerPolicy, 'no-referrer')
assert.ok(removed)
assert.throws(() => startExportDownload('javascript:alert(1)', 'clip.mp4', { document: doc }), /Invalid/)
const alternate = new URL(alternateExportDownloadUrl('/api/media/export/clip.mp4?token=signed', doc.baseURI))
assert.equal(alternate.searchParams.get('token'), 'signed')
assert.equal(alternate.searchParams.get('delivery'), 'alternate')
assert.throws(() => alternateExportDownloadUrl('/api/export', doc.baseURI), /unavailable/)
assert.throws(() => alternateExportDownloadUrl('javascript:alert(1)', doc.baseURI), /unavailable/)
console.log('Export delivery passed: long render, background deadline, hung transport, cancellation and direct browser download.')

{
  const controller = new AbortController()
  const waits = []
  const busy = { status: 429, data: { code: 'EXPORT_CAPACITY', retry_after_seconds: 5 } }
  const options = { signal: controller.signal, onWait: n => waits.push(n),
    sleep: async ms => assert.ok(ms >= 5000 && ms < 6000) }
  let calls = 0
  assert.equal(await submitWhenAvailable({ ...options, request: async () => {
    if (++calls < 3) throw busy
    return 'accepted'
  } }), 'accepted')
  assert.deepEqual(waits, [5, 5])
  for (const error of [{ status: 429 }, { status: 503 }, new Error('lost connection')]) {
    await assert.rejects(submitWhenAvailable({ ...options, request: async () => { throw error } }),
      actual => actual === error)
  }
  assert.equal(waits.length, 2)
  await assert.rejects(submitWhenAvailable({ ...options, request: async () => { throw busy } }),
    actual => actual === busy)
  assert.equal(waits.length, 6)
  await assert.rejects(submitWhenAvailable({ ...options, request: async () => { throw busy },
    sleep: async () => controller.abort() }), { name: 'AbortError' })
}
