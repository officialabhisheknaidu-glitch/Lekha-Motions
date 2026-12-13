// Convert local Lighthouse JSON files to a compact validation summary.
const fs = require('node:fs')
const report = require('../validation-report.json')
const perf = report.lighthouse = {
  conditions: 'Local Node HTTP server, headless Chrome, GPU disabled, Lighthouse simulated throttling, three fresh CLI runs per preset. No field data.',
}
for (const device of ['mobile', 'desktop']) {
  perf[device] = []
  for (let i = 1; i <= 3; i++) {
    const result = require('./' + device + '-' + i + '.json')
    const audits = result.audits
    perf.version = result.lighthouseVersion
    perf[device].push({
      performance: Math.round(result.categories.performance.score * 100),
      accessibility: Math.round(result.categories.accessibility.score * 100),
      lcpMs: Math.round(audits['largest-contentful-paint'].numericValue),
      cls: +audits['cumulative-layout-shift'].numericValue.toFixed(5),
      fcpMs: Math.round(audits['first-contentful-paint'].numericValue),
      blockingMs: Math.round(audits['total-blocking-time'].numericValue),
      bytes: audits['total-byte-weight'].numericValue,
      accessibilityFailures: result.categories.accessibility.auditRefs.filter(x=>audits[x.id].score===0).map(x=>x.id)
    })
  }
}
report.inp = 'No field INP. The input data describes Chromium Event Timing entries for scripted interactions, not an INP estimate.'
fs.writeFileSync('validation-report.json',JSON.stringify(report,null,2))
console.log(perf)
