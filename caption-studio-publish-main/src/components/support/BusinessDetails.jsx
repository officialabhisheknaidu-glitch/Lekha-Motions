import { Link } from 'react-router-dom'
import { grievanceEmail, grievanceOfficerName, grievancePhone, legalBusinessAddress, legalBusinessName, supportEmail, supportPhone } from '@/lib/business'
import { reopenAnalyticsConsent } from '@/lib/analyticsConsent'

function ContactLinks({ email, phone }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 break-all">
      <a className="underline underline-offset-4" href={'mailto:' + email}>{email}</a>
      {phone && <a className="underline underline-offset-4" href={'tel:' + phone.replace(/[^+0-9]/g, '')}>{phone}</a>}
    </div>
  )
}

export function BusinessAddress() {
  return (
    <address className="min-w-0 text-sm not-italic leading-6">
      <strong>{legalBusinessName}</strong>
      {legalBusinessAddress && <p>{legalBusinessAddress}</p>}
      <ContactLinks email={supportEmail} phone={supportPhone} />
    </address>
  )
}

export function GrievanceContact() {
  return (
    <div className="text-sm leading-6">
      <strong>Grievance Officer{grievanceOfficerName && ' · ' + grievanceOfficerName}</strong>
      <ContactLinks email={grievanceEmail} phone={grievancePhone} />
    </div>
  )
}

export function BusinessFooter() {
  return (
    <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-6 border-t border-white/10 px-6 py-8 text-sm text-white/80 sm:px-8">
      <BusinessAddress />
      <nav aria-label="Company" className="flex flex-wrap gap-x-5 gap-y-3">
        <Link to="/about">About us</Link>
        <Link to="/pricing">Pricing</Link>
        <Link to="/contact">Contact &amp; grievances</Link>
        <button type="button" onClick={reopenAnalyticsConsent}>Cookie settings</button>
      </nav>
    </div>
  )
}
