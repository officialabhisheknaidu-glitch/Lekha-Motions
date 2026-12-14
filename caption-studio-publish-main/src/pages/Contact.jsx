import { Link } from 'react-router-dom'
import SupportPageShell from '@/components/support/SupportPageShell'
import { BusinessAddress, GrievanceContact } from '@/components/support/BusinessDetails'

export default function Contact() {
  return (
    <SupportPageShell active="contact" eyebrow="Customer care" title="Contact us"
      description="Get help with a video, a payment or a privacy request. You can contact us without signing in."
      pageCode="11" detail="Include a ticket or payment reference if you have one. Never send passwords, OTPs, identity documents or full card details.">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 sm:px-8 md:grid-cols-2">
        <section className="min-w-0 space-y-5">
          <h2 className="font-serif text-3xl">Customer support</h2>
          <BusinessAddress />
          <p className="leading-7">For a refund, use your account email and describe what happened. Include your Razorpay payment ID if available.</p>
          <div className="flex flex-wrap gap-5 font-semibold underline underline-offset-4">
            <Link to="/helpandsupport?topic=support">Open a support ticket</Link>
            <Link to="/helpandsupport?topic=refund">Request a refund</Link>
            <Link to="/refundpolicy">Refund policy</Link>
          </div>
        </section>
        <section className="min-w-0 space-y-5">
          <h2 className="font-serif text-3xl">Complaints and privacy</h2>
          <GrievanceContact />
          <p className="leading-7">We acknowledge complaints within 48 hours and aim to resolve consumer complaints within one month. We respond to privacy requests within 30 calendar days.</p>
          <div className="flex flex-wrap gap-5 font-semibold underline underline-offset-4">
            <Link to="/helpandsupport?topic=complaint">File a consumer complaint</Link>
            <Link to="/helpandsupport?privacy=grievance">Raise a privacy concern</Link>
          </div>
        </section>
      </div>
    </SupportPageShell>
  )
}
