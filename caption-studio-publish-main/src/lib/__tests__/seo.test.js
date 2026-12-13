import { describe, expect, it } from 'vitest'
import { origin, pageMetadata, updateDocumentHead } from '../seo.js'

describe('route metadata', () => {
  it('normalizes public aliases and removes stale metadata on app and missing routes', () => {
    const doc = document.implementation.createHTMLDocument()
    for (const path of ['/', '/Faq/', '/PrivacyPolicy', '/dashboard', '/UserAccount', '/missing', '/login', '/faq']) {
      updateDocumentHead(doc, path)
      const expected = pageMetadata(path)
      expect(doc.title).toBe(expected.title)
      expect(doc.querySelector('meta[name="robots"]').content).toBe(expected.url ? 'index,follow' : 'noindex,nofollow')
      expect(doc.querySelector('link[rel="canonical"]')?.href || '').toBe(expected.url)
      expect(doc.querySelector('meta[property="og:url"]')?.content || '').toBe(expected.url)
      expect(doc.querySelectorAll('[type="application/ld+json"]')).toHaveLength(expected.url ? 1 : 0)
      expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(expected.url ? 1 : 0)
    }
    expect(pageMetadata('/Faq/').url).toBe(origin + '/faq')
    expect(pageMetadata('/Home').url).toBe(origin + '/')
    expect(pageMetadata('/HomeV2').url).toBe('')
    expect(pageMetadata('/not-a-page').title).toContain('Page not found')
  })
})
