import { Link } from 'react-router-dom'
import CaptionStudioLogo from '@/components/dashboard/CaptionStudioLogo'
import { BusinessFooter, GrievanceContact } from '@/components/support/BusinessDetails'
import { grievanceEmail, legalBusinessAddress, legalBusinessName, supportEmail } from '@/lib/business'

const sections = [
  ['Controller and contact', `${legalBusinessName} is the controller/operator for account, billing, support, and product-usage data. Business address: ${legalBusinessAddress}. Privacy requests can be sent to ${supportEmail}.`],
  ['Information we process', 'We process your Google account name, email, photo and identifier, your 18+ declaration and the policy versions you accepted, plan and payment records, uploaded audio or video, generated captions, export history, support requests, and limited operational telemetry such as request identifiers and performance data.'],
  ['Why we process it', 'With your consent and as necessary to provide the service you request, we use this data to authenticate you, transcribe and translate media, render exports, enforce plan limits, process payments, provide support, prevent fraud or abuse, comply with law, and operate securely.'],
  ['Service providers', 'Firebase supports authentication, database and storage. Cloudflare R2 may store media and backups. Railway hosts application services and Netlify serves the website. OpenAI and Sarvam may process audio or text for transcription or translation. Razorpay processes payments. We may use Resend or another mail provider for account emails. These providers receive only the information required for their function, and process it under their own terms and security commitments.'],
  ['Support requests', 'We use your contact email, topic, description and any details you choose to include to respond, investigate and keep a record of the outcome. A copy of a submitted report is shown in your browser. Save it only on a device you trust.'],
  ['Browser storage and external services', 'We store cookie choices, display preferences, sign-in state, currency and draft recovery data in your browser. We serve fonts from our own domain. For additional editor fonts our server requests font files from Fontsource through jsDelivr without including your media, captions or account details. Firebase App Check uses Google reCAPTCHA Enterprise to help detect abuse on protected requests. Razorpay loads when you start checkout and may receive your name and email.'],
  ['Cookies and analytics', 'Your browser stores what the service needs to work, such as your sign-in session and caption drafts. With your consent, Lekha measures page loading, visual stability and responsiveness, Google Analytics (through Firebase) measures site use, and Google Ads measures ad-related sign-ups and verified purchases, including transaction ID, amount and currency. Google tags may set _ga and _gcl cookies, including names with additional suffixes. We also store pending usage events and conversion references locally and remove them when you reject optional measurement. Personalized advertising is disabled. Site analytics and advertising measurement stay off until you confirm you are an adult and choose to allow them. You can choose either or both and change your choices under Cookie settings below or in the site footer. We honor your browser’s Global Privacy Control by turning off advertising measurement. When configured, Sentry loads independently of optional measurement and receives technical errors and your account identifier to help us diagnose problems.'],
  ['AI training and advertising', 'Lekha Captions does not use your videos, audio, captions, or exports to train its own AI models, and we do not sell your content or use it for advertising. Service providers named above may process the information needed to provide storage, transcription, translation, rendering, and payment services under their applicable terms. Your files are deleted on the retention schedule below.'],
  ['Retention', 'Uploaded source media is scheduled for deletion six hours after upload. If a transcription or export you started is still waiting or running at that point, the video is kept until that job can finish, and never longer than 24 hours after upload. Exported media is retained for 2 to 72 hours depending on plan. Short export history and payment records remain with the account where required for service, accounting, fraud prevention, or legal obligations. We schedule audit logs and support tickets to expire after one year, subject to legal holds. Export usage receipts have a 400-day expiry and are removed with your account. Transcription job records are scheduled to expire after seven days. A shared transcript cache keyed by media and settings can reuse captions for matching files for up to 24 hours. Local transcript copies use the same deadline. Database backups may retain deleted records until scheduled rotation, targeted at 14 days.'],
  ['Local drafts and deletion protection', 'Caption drafts are cached in your browser. When cloud saving succeeds, your account retains the latest draft and up to five recovery snapshots until account deletion. Source videos still follow the media expiry schedule; saved captions do not extend media retention. After account deletion is requested, we retain a minimal record containing the account identifier, request time and status to prevent delayed processing or payment events from recreating the account. This record has no automatic expiry. We queue a privacy support case to review erasure with relevant service providers and use your verified email for a deletion confirmation when mail delivery is configured. Contact support about access or retention; it does not contain your videos or captions.'],
  ['Your choices and rights', 'You can export your account data or permanently delete your account from the account page. You may withdraw consent for optional processing or request access, correction, completion, erasure, restriction, or grievance redressal by contacting the grievance officer. Withdrawing consent does not affect processing already lawfully completed and may prevent us from providing features that require that data. Some payment or security records may be retained where legally required.'],
  ['Privacy nominees', 'In Account, add, replace or remove adults who may exercise your privacy rights upon your death or incapacity. Get their permission first. We keep their names and emails with your account until replaced, revoked or deleted. Nominees receive no login access. A nominee can contact Help & Support from the nominated email with the account address and reason for the request. We verify identity and authority before acting. Do not send identity documents in the initial request.'],
  ['Security', 'Media URLs are time-limited, access is authenticated, and entitlement changes are server-controlled. No system is completely secure; report suspected security issues through Help & Support.'],
  ['International processing', 'Our providers may process data in countries other than your own. Where required, we use applicable contractual and legal safeguards for those transfers.'],
  ['Children', 'You must be 18 or older to create an account or use the editor. We ask for an age declaration without collecting a birth date. Do not submit media or text that identifies anyone under 18. Report child data through Help & Support so we can restrict processing and review removal.'],
  ['Grievances and complaints', `Contact the Grievance Officer listed below. Email ${grievanceEmail}. We acknowledge consumer complaints within 48 hours and aim to resolve them within one month. We acknowledge privacy requests and grievances within 48 hours and respond within 30 calendar days of receipt. Use your contact email and describe your request. We verify identity before releasing or changing records. Where the Digital Personal Data Protection Act complaint process applies, you may approach the Data Protection Board of India after first using our grievance process.`],
  ['Changes and contact', 'Material changes will be published with a new version date and may require renewed consent. Contact us through Help & Support for privacy questions or requests.'],
]

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between border-b border-white/10 px-6 py-4">
        <Link to="/" aria-label="Lekha Captions home"><CaptionStudioLogo size="default" showText={true} /></Link>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-400">
          <Link to="/TermsAndConditions" className="transition-colors hover:text-white">Terms</Link>
          <Link to="/RefundPolicy" className="transition-colors hover:text-white">Refunds</Link>
          <Link to="/AcceptableUsePolicy" className="transition-colors hover:text-white">Acceptable Use</Link>
          <Link to="/HelpAndSupport" className="transition-colors hover:text-white">Support</Link>
        </div>
      </nav>
      <main className="mx-auto max-w-3xl px-6 py-20">
        <nav aria-label="Breadcrumb" className="mb-6 flex gap-2 text-sm text-gray-300">
          <Link to="/" className="underline underline-offset-4">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Privacy Policy</span>
        </nav>
        <h1 className="mb-3 text-4xl font-bold">Privacy Policy</h1>
        <p className="mb-12 text-sm text-gray-400">Version 2026-12-11 · Updated December 14, 2026</p>
        <div className="space-y-8">
          {sections.map(([title, body]) => (
            <section key={title}>
              <h2 className="mb-2 text-lg font-semibold">{title}</h2>
              <p className="text-sm leading-relaxed text-gray-400">{body}</p>
            </section>
          ))}
        </div>
        <section id="privacy-requests" className="mt-8 scroll-mt-6" aria-labelledby="privacy-requests-title">
          <h2 id="privacy-requests-title" className="mb-2 text-lg font-semibold">Make a privacy request</h2>
          <p className="text-sm leading-relaxed text-gray-400">Use an email where we can reach you. If your request concerns an account, include the email you used to sign in. We verify identity before sharing or changing records. If the DPDP complaint process applies, you can contact the Data Protection Board of India after using our grievance process.</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#F5A623] underline">
            <Link to="/helpandsupport?privacy=rights">Request access, correction, deletion or withdrawal</Link>
            <Link to="/UserAccount#nominees">Manage nominees</Link>
            <Link to="/helpandsupport?privacy=nominee">Act as a nominee</Link>
            <Link to="/helpandsupport?privacy=grievance">Raise a privacy complaint</Link>
            <Link to="/helpandsupport?privacy=child">Report child data</Link>
          </div>
        </section>
        <div className="mt-10 border-t border-white/20 pt-6">
          <GrievanceContact />
        </div>
      </main>
      <footer><BusinessFooter /></footer>
    </div>
  )
}
