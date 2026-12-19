import { afterEach, expect, it, vi } from 'vitest'
import { loadGoogleFont } from '../fontUtils'

afterEach(() => {
  vi.restoreAllMocks()
  document.querySelectorAll('link[data-caption-font]').forEach(link => link.remove())
})

it('keeps bundled variable fonts local', async () => {
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  const append = vi.spyOn(document.head, 'appendChild')
  try {
    Object.defineProperty(document, 'fonts', { configurable: true, value: [{ family: '"Inter"' }, { family: 'Plus Jakarta Sans' }] })
    await loadGoogleFont('Inter')
    await loadGoogleFont('Plus Jakarta Sans')
    expect(append).not.toHaveBeenCalled()
  } finally {
    if (fonts) Object.defineProperty(document, 'fonts', fonts)
    else delete document.fonts
  }
})

it('keeps family names inside the family parameter and replaces only their own stylesheets', async () => {
  const name = 'Test Font"&extra=unwanted'
  const request = loadGoogleFont(name, [400])
  await Promise.resolve()
  const link = document.querySelector('link[data-caption-font]')
  const url = new URL(link.href)
  expect(url.origin).toBe(location.origin)
  expect(url.pathname).toBe('/fonts/catalog/family.css')
  expect(url.searchParams.get('family')).toBe(name + ':wght@400')
  expect(url.searchParams.has('extra')).toBe(false)
  link.onload()
  await request
  const next = loadGoogleFont(name, [700])
  await Promise.resolve()
  const links = document.querySelectorAll('link[data-caption-font]')
  expect(links).toHaveLength(2)
  links[1].onload()
  await next
  expect(link.isConnected).toBe(false)
  expect(links[1].isConnected).toBe(true)
})

it('uses matching local editor weight ranges without fetching CSS again', async () => {
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts')
  try {
    Object.defineProperty(document, 'fonts', { configurable: true, value: [
      { family: 'Montserrat', style: 'normal', weight: '100 900' },
    ] })
    await loadGoogleFont('Montserrat', [300, 800])
    expect(document.querySelector('[data-caption-font]')).toBeNull()
  } finally {
    if (fonts) Object.defineProperty(document, 'fonts', fonts)
    else delete document.fonts
  }
})
