import { afterEach, expect, it, vi } from 'vitest'
import editorFonts from '../../../netlify/edge-functions/editor-fonts.js'

afterEach(() => vi.unstubAllGlobals())

it('builds same-origin styles without forwarding visitor data or upstream imports', async () => {
  const css = '@import "https://example.invalid"; @font-face{font-weight:100 900;src:url(https://cdn.jsdelivr.net/fontsource/fonts/inter:vf@5.3.2/latin-wght-normal.woff2);unicode-range:U+0000-00FF;}'
  const fetch = vi.fn().mockResolvedValueOnce(new Response(css))
    .mockResolvedValueOnce(new Response('wOF2fixture'))
  vi.stubGlobal('fetch', fetch)
  const url = 'https://app.example.com/fonts/catalog/family.css?family=Inter:wght@400;700'
  const result = await editorFonts(new Request(url, { headers: { Authorization: 'private' } }))
  const body = await result.text()
  expect(body).toContain('font-family:"Inter"')
  expect(body).not.toContain('https://')
  expect(body).toContain('unicode-range:U+0000-00FF')
  expect(fetch.mock.calls[0][1].headers).toBeUndefined()
  const file = new URL(body.match(/url\(([^)]+)/)[1], url)
  expect((await editorFonts(new Request(file))).headers.get('content-type')).toBe('font/woff2')
})

it('does not fetch unlisted families or arbitrary asset paths', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  for (const suffix of ['family.css?family=Unlisted:wght@400', 'other@5.0.0/file.woff2', 'https://example.com']) {
    const request = new Request('https://app.example.com/fonts/catalog/' + suffix)
    expect((await editorFonts(request)).status).toBe(404)
  }
  expect(fetch).not.toHaveBeenCalled()
})
