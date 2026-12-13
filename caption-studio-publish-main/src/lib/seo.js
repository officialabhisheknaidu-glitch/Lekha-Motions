import { faqs } from './faqContent.js'
import { canonicalPublicPath } from './publicRoutes.js'

export const origin = 'https://lekhacaptions.com'

// Keys are the indexable routes. Titles, social previews and structured data
// use the same copy on initial requests and React Router transitions.
export const publicPages = {
  '/': ['Home', 'AI Video Caption Generator & Editor | Lekha Captions',
    'Generate animated captions for Reels, Shorts and videos in multiple languages. Edit words and timing, style subtitles and export video, SRT or WebVTT.'],
  '/about': ['About us', 'About Lekha Captions | Video Caption Editor',
    'Learn how Lekha Captions helps creators transcribe videos, correct timing, style individual words and export captioned videos or subtitle files.'],
  '/contact': ['Contact us', 'Contact Support and Grievance Officer | Lekha Captions',
    'Contact customer care for a payment or video issue, file a consumer complaint or reach the grievance officer about your privacy rights.'],
  '/pricing': ['Pricing', 'Video Caption Plans and Pricing | Lekha Captions',
    'Compare monthly and yearly prices, export credits, video limits and download windows. Choose INR or USD and review the refund policy before buying.'],
  '/faq': ['FAQ', 'Video Captioning FAQ | Lekha Captions',
    'Find answers about supported languages, upload formats, file sizes, caption accuracy, editing, templates, privacy and subtitle exports.'],
  '/helpandsupport': ['Help & Support', 'Caption Editor Help & Support | Lekha Captions',
    'Troubleshoot uploads, transcription, billing and exports. Contact Lekha Captions support, submit a privacy request or report a problem.'],
  '/termsandconditions': ['Terms & Conditions', 'Terms and Conditions | Lekha Captions',
    'Review eligibility, content ownership, payment terms and your responsibilities when using the Lekha Captions video editor.'],
  '/privacypolicy': ['Privacy Policy', 'Privacy Policy and Data Rights | Lekha Captions',
    'Learn how Lekha Captions handles videos, transcripts, account data and cookies. Manage privacy choices, nominate someone or request deletion.'],
  '/refundpolicy': ['Refund Policy', 'Refund and Cancellation Policy | Lekha Captions',
    'Check which purchases qualify for a refund, how to report a duplicate charge and what details to include when contacting Lekha Captions.'],
  '/acceptableusepolicy': ['Acceptable Use', 'Acceptable Use Policy | Lekha Captions',
    'Read the rules for uploading video and audio, protecting individual privacy, respecting content rights and reporting misuse of Lekha Captions.'],
  '/knownlimitations': ['Known Limitations', 'Captioning and Export Limitations | Lekha Captions',
    'Check known limits on transcription accuracy, media compatibility, caption editing and video exports before starting a project.'],
  '/changelog': ['Changelog', 'Release Notes and Product Updates | Lekha Captions',
    'Explore the history of improvements to caption editing, video exports, account management and service reliability in Lekha Captions.'],
  '/status': ['Service Status', 'Service Status and Availability | Lekha Captions',
    'Check current Lekha Captions API availability, processing readiness and service controls. Learn what to do if a check fails.'],
}

export const appPages = {
  '/login': 'Sign in',
  '/dashboard': 'Caption editor',
  '/useraccount': 'Your account',
  '/adminops': 'Administration',
  '/homev2': 'Homepage preview',
}

export function pageMetadata(pathname) {
  const path = canonicalPublicPath(pathname) || pathname.toLowerCase().replace(/\/+$/, '')
  const page = publicPages[path]
  if (!page) {
    return { title: (appPages[path] || 'Page not found') + ' | Lekha Captions', description: '', url: '', schema: null }
  }
  const [name, title, description] = page
  const url = origin + path
  const site = origin + '/#site'
  const brand = origin + '/#organization'
  const webPage = {
    '@type': path === '/faq' ? 'FAQPage' : 'WebPage',
    '@id': url + '#page', name: title, description, url, inLanguage: 'en', isPartOf: { '@id': site },
  }
  /** @type {Record<string, unknown>[]} */
  const graph = [
    { '@type': 'Organization', '@id': brand, name: 'Lekha Captions', url: origin + '/', logo: origin + '/lekha-icon-512.png' },
    { '@type': 'WebSite', '@id': site, name: 'Lekha Captions', url: origin + '/', publisher: { '@id': brand } },
    webPage,
  ]
  if (path === '/') {
    graph.push({
      '@type': 'WebApplication', '@id': url + '#editor', name: 'Lekha Captions', url,
      applicationCategory: 'MultimediaApplication', operatingSystem: 'Web browser',
      description, publisher: { '@id': brand },
    })
    Object.assign(webPage, { mainEntity: { '@id': url + '#editor' } })
  } else {
    graph.push({
      '@type': 'BreadcrumbList', '@id': url + '#breadcrumbs',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: origin + '/' },
        { '@type': 'ListItem', position: 2, name, item: url },
      ],
    })
    Object.assign(webPage, { breadcrumb: { '@id': url + '#breadcrumbs' } })
  }
  if (path === '/faq') {
    Object.assign(webPage, { mainEntity: faqs.map(({ q, a }) => ({
      '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
    })) })
  }
  return { title, description, url, schema: { '@context': 'https://schema.org', '@graph': graph } }
}

export function updateDocumentHead(doc, pathname) {
  const { title, description, url, schema } = pageMetadata(pathname)
  doc.title = title
  const set = (tag, key, name, field, value) => {
    let element = doc.head.querySelector(tag + '[' + key + '="' + name + '"]')
    if (!value) {
      element?.remove()
      return
    }
    if (!element) {
      element = doc.createElement(tag)
      element.setAttribute(key, name)
      if (tag === 'script') element.type = 'application/ld+json'
      doc.head.appendChild(element)
    }
    if (field === 'textContent') element.textContent = value
    else element.setAttribute(field, value)
  }
  const meta = (name, value) => set('meta', name.startsWith('og:') ? 'property' : 'name', name, 'content', value)
  meta('robots', url ? 'index,follow' : 'noindex,nofollow')
  meta('description', description)
  set('link', 'rel', 'canonical', 'href', url)
  meta('og:url', url)
  meta('og:site_name', url && 'Lekha Captions')
  meta('og:type', url && 'website')
  meta('twitter:card', url && 'summary_large_image')
  for (const prefix of ['og:', 'twitter:']) {
    meta(prefix + 'title', url && title)
    meta(prefix + 'description', description)
    meta(prefix + 'image', url && origin + '/landing/template-showcase-1.jpg')
    meta(prefix + 'image:alt', url && 'The Lekha Captions video editor and caption styling controls')
  }
  meta('og:image:width', url && '1360')
  meta('og:image:height', url && '728')
  set('script', 'id', 'lekha-structured-data', 'textContent', schema && JSON.stringify(schema).replaceAll('<', '\\u003c'))
}
