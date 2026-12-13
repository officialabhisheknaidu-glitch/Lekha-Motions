import { Link } from 'react-router-dom'
import CaptionStudioLogo from '@/components/dashboard/CaptionStudioLogo'
import PricingSection from '@/components/landing/PricingSection'
import { BusinessFooter } from '@/components/support/BusinessDetails'
import '@/styles/landing.css'

export default function Pricing() {
  return (
    <div className="landing-page min-h-screen overflow-x-hidden bg-[#090908] text-white" data-theme="dark">
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-5">
        <Link to="/" aria-label="Lekha Captions home"><CaptionStudioLogo size="default" showText /></Link>
        <nav aria-label="Breadcrumb" className="flex gap-3 text-sm">
          <Link to="/" className="underline">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Pricing</span>
        </nav>
      </header>
      <main><PricingSection standalone /></main>
      <footer><BusinessFooter /></footer>
    </div>
  )
}
