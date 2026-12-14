import { useCallback, useEffect, useRef, useState } from "react"
import { Navigate } from "react-router-dom"
import { useAuth } from "@/lib/AuthContext"
import { apiRequest } from "@/lib/apiClient"
import { notifyApiError } from "@/lib/notifyApiError"
import { Button } from "@/components/ui/button"
import OperationsReview from "@/components/OperationsReview"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const SERVICE_CONTROLS = [
  { key: "maintenance_mode", label: "Maintenance mode", hint: "Blocks payments, uploads, transcription, exports, and new sign-ups" },
  { key: "pause_signups", label: "Pause new sign-ups", hint: "Existing accounts keep working" },
  { key: "pause_payments", label: "Pause payments", hint: "Stops new Razorpay orders before any charge can begin" },
  { key: "pause_uploads", label: "Pause uploads", hint: "Stops new files entering the pipeline" },
  { key: "pause_transcription", label: "Pause transcription", hint: "Stops paid AI provider spend" },
  { key: "pause_exports", label: "Pause exports", hint: "Stops render/CPU spend; captions stay saved" },
]

const METRIC_CARDS = [
  ["signups", "Sign-ups"],
  ["uploads", "Uploads"],
  ["completed_transcriptions", "Completed transcriptions"],
  ["completed_exports", "Completed exports"],
  ["failure_percentage", "Failure percentage", "%"],
  ["average_processing_time_ms", "Average processing time", "ms"],
  ["processing_p95_ms", "Processing p95", "ms"],
  ["cost_per_successful_export_usd", "Actual cost / successful video", "USD"],
  ["cost_per_rendered_video_minute_usd", "Actual cost / rendered minute", "USD"],
  ["actual_net_cost_usd", "Actual net infrastructure/API cost", "USD"],
  ["provider_net_cost_usd", "Provider invoiced cost", "USD"],
  ["actual_net_cost_inr", "Actual total cost", "₹"],
  ["cost_per_successful_export_inr", "Actual cost / successful video", "₹"],
  ["customer_acquisition_cost_inr", "Customer acquisition cost", "₹"],
  ["gross_revenue_inr", "Gross revenue", "₹"],
  ["refunds_inr", "Refunds", "₹"],
  ["payment_fees_inr", "Payment fees", "₹"],
  ["sales_tax_inr", "Sales tax", "₹"],
  ["net_receipts_inr", "Receipts after fees, refunds and tax", "₹"],
  ["marketing_spend_inr", "Marketing spend", "₹"],
  ["contribution_inr", "After marketing, hosting and AI", "₹"],
  ["repeat_plan_purchases", "Repeat plan purchases"],
  ["topup_purchases", "Credit top-ups"],
  ["repeat_exports", "Exports with prior history"],
  ["failed_exports", "Failed exports"],
  ["failed_transcriptions", "Failed transcriptions"],
  ["estimated_cost_per_successful_export_usd", "Forecast cost / successful video", "USD"],
  ["estimated_ai_cost_per_captioned_video_usd", "Estimated AI cost / captioned video", "USD"],
  ["time_to_first_caption_p50_s", "Time to first caption (median)", "s"],
  ["time_to_first_caption_p95_s", "Time to first caption (p95)", "s"],
  ["successful_payments", "Successful payments"],
  ["failed_payments", "Failed payments"],
  ["support_requests", "Support requests"],
]

export default function AdminOps() {
  const { currentUser, userData } = useAuth()
  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState(null)
  const [controls, setControls] = useState(null)
  const [notice, setNotice] = useState("")
  const [maxDurationSeconds, setMaxDurationSeconds] = useState("180")
  const [metrics, setMetrics] = useState(null)
  const [metricsWindow, setMetricsWindow] = useState(null)
  const [funnel, setFunnel] = useState(null)
  const [providerHealth, setProviderHealth] = useState(null)
  const [reportDate, setReportDate] = useState("")
  const requestNumber = useRef(0)

  const isAdmin = userData?.role === "admin" || userData?.roles?.includes("admin")

  // Declared before the access guard so hook order stays stable across renders.
  const refreshControls = useCallback(async () => {
    try {
      const data = await apiRequest("/api/service-status", { method: "GET" })
      setControls(data?.controls || null)
      setNotice(data?.notice || "")
      setMaxDurationSeconds(String(data?.controls?.max_upload_duration_seconds || 180))
    } catch (e) {
      notifyApiError(e, "Could not read service controls")
    }
  }, [])

  const refreshMetrics = useCallback(async () => {
    const number = ++requestNumber.current
    try {
      const idToken = (await currentUser?.getIdToken?.()) || ""
      const dateQuery = reportDate ? "?date=" + encodeURIComponent(reportDate) : ""
      const data = await apiRequest("/api/analytics/summary" + dateQuery, {
        headers: { Authorization: `Bearer ${idToken}` },
      })
      if (number !== requestNumber.current) return
      setMetrics(data?.metrics || null)
      setMetricsWindow(data?.window || null)
      setFunnel(data?.funnel || null)
      const health = await apiRequest("/api/admin/provider-health", {
        headers: { Authorization: `Bearer ${idToken}` },
      })
      if (number === requestNumber.current) setProviderHealth(health)
    } catch (e) {
      if (number === requestNumber.current) notifyApiError(e, "Could not read production metrics")
    }
  }, [currentUser, reportDate])

  useEffect(() => {
    if (currentUser && isAdmin) refreshControls()
  }, [currentUser, isAdmin, refreshControls])

  useEffect(() => {
    setMetrics(null)
    setMetricsWindow(null)
    setFunnel(null)
    if (currentUser && isAdmin) refreshMetrics()
    return () => { requestNumber.current += 1 }
  }, [currentUser, isAdmin, refreshMetrics])

  if (!currentUser || !isAdmin) {
    return <Navigate to="/Dashboard" replace />
  }

  const setControl = async (key, value) => {
    setLoading(true)
    try {
      const idToken = (await currentUser?.getIdToken?.()) || ""
      const data = await apiRequest("/api/admin/service-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ id_token: idToken, [key]: value, notice }),
      })
      setControls(data?.controls || null)
      setOutput(data)
    } catch (e) {
      notifyApiError(e, "Could not update service controls")
    } finally {
      setLoading(false)
    }
  }

  const saveMaxDuration = async () => {
    const value = Math.max(15, Math.min(180, Number(maxDurationSeconds) || 180))
    setMaxDurationSeconds(String(value))
    await setControl("max_upload_duration_seconds", value)
  }

  const run = async (path, body = {}) => {
    setLoading(true)
    try {
      const idToken = (await currentUser?.getIdToken?.()) || ""
      const data = await apiRequest(path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ ...body, id_token: idToken }),
      })
      setOutput(data)
    } catch (e) {
      notifyApiError(e, "Admin action failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-4xl mx-auto space-y-4">
        <h1 className="text-2xl font-bold">Admin Ops</h1>
        <OperationsReview key={currentUser.uid} user={currentUser} />

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Production Metrics</CardTitle>
              <p className="mt-1 text-xs text-zinc-500">
                {metricsWindow?.date ? `${metricsWindow.date} ${metricsWindow.timezone}` : "Current UTC day"}
              </p>
            </div>
            <label className="text-xs text-gray-300">Report day (UTC)
              <input className="ml-2 rounded border border-zinc-700 bg-white p-2 text-black" type="date"
                max={new Date().toISOString().slice(0, 10)} value={reportDate}
                onChange={event => setReportDate(event.target.value)} />
            </label>
            <Button disabled={loading} variant="secondary" onClick={refreshMetrics}>
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            {metricsWindow?.counters_available === false && (
              <p role="status" className="mb-3 text-sm text-amber-300">No activity counters are available for this day. Zeros may mean missing data.</p>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {METRIC_CARDS.map(([key, label, unit]) => (
                <div key={key} className="rounded border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <p className="text-xs text-zinc-500">{label}</p>
                  <p className="mt-1 text-xl font-semibold">
                    {metrics ? metrics[key] ?? "—" : "—"}
                    {unit ? <span className="ml-1 text-xs font-normal text-zinc-500">{unit}</span> : null}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              {metrics?.cost_source?.startsWith("railway_r2_daily")
                ? "Costs use the submitted Railway and Cloudflare R2 statement and any attached AI invoices."
                : metrics?.cost_source?.startsWith("gcp_detailed_billing_export")
                  ? "Costs use Google Cloud billing and any attached provider invoices."
                  : "No billing report has been submitted for this day."}
              {" "}The remaining amount excludes unreported overhead. A dash means evidence is missing.
              Repeat purchases exclude top-ups. Repeat exports count jobs with prior export history, not unique people.
            </p>
            <div className="mt-5 overflow-hidden rounded border border-zinc-800">
              <div className="grid grid-cols-3 bg-zinc-950 px-4 py-2 text-xs text-zinc-500">
                <span>Funnel stage</span><span className="text-right">Completed</span><span className="text-right">Next-stage rate</span>
              </div>
              {[
                ["Sign-ups", "signups", null],
                ["Activated accounts", "activations", "signup_to_activation_pct"],
                ["Videos picked", "videos_picked", "picked_to_upload_pct"],
                ["Closed before Generate", "uploads_abandoned", null],
                ["Refused by plan limits", "uploads_refused", null],
                ["Uploads", "uploads", "upload_to_transcription_pct"],
                ["Transcriptions", "transcriptions", "transcription_to_export_pct"],
                ["Captions shown in editor", "captions_ready", null],
                ["Exports started", "exports_started", null],
                ["Exports completed", "exports_completed", "export_to_payment_pct"],
                ["Payments", "payments", null],
              ].map(([label, key, rateKey]) => (
                <div key={key} className="grid grid-cols-3 border-t border-zinc-800 px-4 py-2 text-sm">
                  <span>{label}</span>
                  <span className="text-right font-semibold">{funnel?.[key] ?? "—"}</span>
                  <span className="text-right text-zinc-400">{rateKey && funnel ? `${funnel[rateKey]}%` : "—"}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Current transcription provider health</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {Object.entries(providerHealth?.providers || {}).map(([name, health]) => (
                  <div key={name} className="rounded border border-zinc-800 px-3 py-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="capitalize">{name}</span>
                      <span className={health.status === "healthy" ? "text-emerald-400" : "text-amber-400"}>{health.status}</span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">Consecutive failures: {health.consecutive_failures}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-zinc-500">
                Circuit opens after {providerHealth?.policy?.failure_threshold ?? "—"} failures; Sarvam traffic fails over to OpenAI.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle>Service Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-zinc-400">
              Emergency switches. They take effect within about 10 seconds and survive a restart. Users see a 503 with
              the notice below instead of a broken screen.
            </p>
            <div className="space-y-2">
              {SERVICE_CONTROLS.map((control) => {
                const active = Boolean(controls?.[control.key])
                return (
                  <div
                    key={control.key}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border border-zinc-800 bg-zinc-950 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">
                        {control.label}
                        <span className={`ml-3 text-xs ${active ? "text-red-400" : "text-emerald-400"}`}>
                          {active ? "PAUSED" : "live"}
                        </span>
                      </p>
                      <p className="text-xs text-zinc-500">{control.hint}</p>
                    </div>
                    <Button
                      disabled={loading || !controls}
                      variant={active ? "secondary" : "destructive"}
                      onClick={() => setControl(control.key, !active)}
                    >
                      {active ? "Resume" : "Pause"}
                    </Button>
                  </div>
                )
              })}
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950 px-4 py-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <label htmlFor="max-upload-duration" className="text-sm font-medium">
                    Maximum upload duration
                  </label>
                  <p className="text-xs text-zinc-500">
                    Emergency ceiling from 15 to 180 seconds. Plan-specific limits still apply.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="max-upload-duration"
                    type="number"
                    min="15"
                    max="180"
                    step="5"
                    value={maxDurationSeconds}
                    onChange={(e) => setMaxDurationSeconds(e.target.value)}
                    className="w-24 rounded border border-zinc-700 bg-black px-3 py-2 text-sm outline-none focus:border-zinc-500"
                  />
                  <span className="text-xs text-zinc-500">seconds</span>
                  <Button disabled={loading || !controls} variant="secondary" onClick={saveMaxDuration}>
                    Save
                  </Button>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="service-notice" className="block text-xs text-zinc-400">
                Message shown to users while paused (optional, saved with the next toggle)
              </label>
              <input
                id="service-notice"
                value={notice}
                onChange={(e) => setNotice(e.target.value)}
                maxLength={280}
                placeholder="Back in about 30 minutes — your work is saved."
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-zinc-500"
              />
            </div>
            <Button disabled={loading} variant="secondary" onClick={refreshControls}>
              Refresh status
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle>Recovery Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button disabled={loading} onClick={() => run("/api/admin/recovery-summary", { limit: 50 })}>
              Load Recovery Summary
            </Button>
            <Button disabled={loading} variant="secondary" onClick={() => run("/api/reconcile-payments", { lookback_hours: 48, limit: 200 })}>
              Run Payment Reconcile
            </Button>
            <Button disabled={loading} variant="secondary" onClick={() => run("/api/admin/tenant-backfill", { limit: 500 })}>
              Run Tenant Backfill
            </Button>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle>Output</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-xs overflow-auto whitespace-pre-wrap">
              {output ? JSON.stringify(output, null, 2) : "No output yet"}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
