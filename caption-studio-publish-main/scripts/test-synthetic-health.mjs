// Run the real monitor with fake DNS, website and API responses. No network.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const script = new URL('./check-synthetic-health.mjs', import.meta.url).href
for (const scenario of ['ok', 'mx', 'null-mx', 'site', 'mismatch', 'auth']) {
  const fixture = `
    const scenario = ${JSON.stringify(scenario)}
    const build = { release: 'abc', release_version: 'v1', built_at: 'today' }
    globalThis.fetch = async (url, options = {}) => {
      const u = new URL(url)
      if (u.hostname !== 'api.example.com' && options.headers?.authorization) throw Error('credential leak')
      if (u.searchParams.get('type') === 'MX') return Response.json({Status: 0, Answer:
        scenario === 'mx' ? [] : [{ type: 15, data: scenario === 'null-mx' ? '0 .' : '10 mx.example.com.' }]})
      if (u.searchParams.get('type') === 'A') return Response.json({ Status: 0, Answer: [{type: 1}] })
      if (u.pathname === '/') return new Response(scenario === 'site' ? 'Maintenance' :
        '<title>Lekha Captions</title><script type="module" src="/assets/index.js"></script>')
      if (u.pathname === '/release.json') return Response.json({ ...build, release: scenario === 'mismatch' ? 'old' : 'abc' })
      return Response.json({ success: true, ready: true, version: '1', controls: {}, ...build })
    }
    await import(${JSON.stringify(script)})
  `
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', fixture], {
    encoding: 'utf8',
    env: {
      ...process.env, SYNTHETIC_ADMIN_TOKEN: 'test-secret', SYNTHETIC_EXPECTED_RELEASE: '',
      SYNTHETIC_BASE_URL: 'https://api.example.com', SYNTHETIC_SITE_URL: 'https://example.com',
      SYNTHETIC_DNS_HOSTS: 'example.com', SYNTHETIC_MAIL_DOMAIN: 'example.com',
      SYNTHETIC_REQUIRE_AUTH: scenario === 'auth' ? '1' : '0',
      SYNTHETIC_FIREBASE_API_KEY: '', SYNTHETIC_FIREBASE_REFRESH_TOKEN: '',
    },
  })
  assert.equal(result.status, scenario === 'ok' ? 0 : 1, result.error?.message || result.stderr)
  assert.doesNotMatch(result.stdout + result.stderr, /test-secret/)
  if (scenario.includes('mx')) assert.match(result.stderr, /No incoming mail server/)
  if (scenario === 'site') assert.match(result.stderr, /Missing homepage/)
  if (scenario === 'mismatch') assert.match(result.stderr, /release metadata/)
  if (scenario === 'auth') assert.match(result.stderr, /credentials are not configured/)
}
console.log('Six offline monitoring scenarios passed')
