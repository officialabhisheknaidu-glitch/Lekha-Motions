import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { AuthProvider } from '../src/lib/AuthContext'
import Layout from '../src/Layout'
import Home from '../src/pages/Home'
import About from '../src/pages/About'
import Contact from '../src/pages/Contact'
import Pricing from '../src/pages/Pricing'
import Faq from '../src/pages/Faq'
import HelpAndSupport from '../src/pages/HelpAndSupport'
import TermsAndConditions from '../src/pages/TermsAndConditions'
import PrivacyPolicy from '../src/pages/PrivacyPolicy'
import RefundPolicy from '../src/pages/RefundPolicy'
import AcceptableUsePolicy from '../src/pages/AcceptableUsePolicy'
import KnownLimitations from '../src/pages/KnownLimitations'
import Changelog from '../src/pages/Changelog'
import Status from '../src/pages/Status'
import PageNotFound from '../src/lib/PageNotFound'

// No editor modules, browser automation, network calls or persisted user state.
const routes = {
  '/about': About, '/contact': Contact, '/pricing': Pricing,
  '/': Home, '/faq': Faq, '/helpandsupport': HelpAndSupport, '/termsandconditions': TermsAndConditions,
  '/privacypolicy': PrivacyPolicy, '/refundpolicy': RefundPolicy, '/acceptableusepolicy': AcceptableUsePolicy,
  '/knownlimitations': KnownLimitations, '/changelog': Changelog, '/status': Status, '/404': PageNotFound,
}

export function renderPage(pathname) {
  const Page = routes[pathname]
  if (!Page) throw new Error('No public renderer for ' + pathname)
  return renderToStaticMarkup(
    <StaticRouter location={pathname}>
      <AuthProvider><Layout><Page /></Layout></AuthProvider>
    </StaticRouter>
  )
}
