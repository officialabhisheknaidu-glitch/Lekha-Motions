import Link from 'next/link'
import { PageHero } from '@/components/PageHero'
import { grievanceEmail, grievanceOfficerName, legalBusinessAddress, legalBusinessName, pageMetadata, supportEmail } from '@/lib/site'

export const metadata = pageMetadata({
  title: 'Privacy policy',
  description: 'Learn what information Lekha Captions processes, why it is used, which service providers are involved, how long media is retained, and your privacy choices.',
  path: '/privacy',
})

const sections = [
  ['Controller and contact', `${legalBusinessName} is the controller/operator for account, billing, support, and product-usage data. Business address: ${legalBusinessAddress}. Privacy requests can be sent to ${supportEmail}.`],
  ['Information we process', 'We process your Google account name, email, photo and identifier, your 18+ declaration and the policy versions you accepted, plan and payment records, uploaded audio or video, generated captions, export history, support requests, and limited operational telemetry such as request identifiers and performance data.'],
  ['Why we process it', 'With your consent and as necessary to provide the service you request, we use this data to authenticate you, transcribe and translate media, render exports, enforce plan limits, process payments, provide support, prevent fraud or abuse, comply with law, and operate securely.'],
  ['Service providers', 'Firebase supports authentication, database and storage. Cloudflare R2 may store media and backups. Railway hosts application services and Netlify serves the website. OpenAI and Sarvam may process audio or text for transcription or translation. Razorpay processes payments. We may use Resend or another mail provider for account emails. These providers receive only the information required for their function, and process it under their own terms and security commitments.'],
  ['Cookies and analytics', 'Your browser stores what the service needs to work, such as your sign-in session and caption drafts. With your consent, Lekha and Google Analytics (through Firebase) measure site use and Google Ads measures ad-related sign-ups and verified purchases, including transaction ID, amount and currency. Personalized advertising is disabled. Optional measurement stays off until you confirm you are an adult and accept, and you can change your choice at any time with Cookie settings below or in the site footer. Sentry receives error reports with your account identifier (not your email) so we can fix problems you report.'],
  ['AI training and advertising', 'Lekha Captions does not use your videos, audio, captions, or exports to train its own AI models, and we do not sell your content or use it for advertising. Service providers named above may process the information needed to provide storage, transcription, translation, rendering, and payment services under their applicable terms. Your files are deleted on the retention schedule below.'],
  ['Retention', 'Uploaded source media is scheduled for deletion six hours after upload. If a transcription or export you started is still waiting or running at that point, the video is kept until that job can finish, and never longer than 24 hours after upload. Exported media is retained for 2 to 72 hours depending on plan. Short export history and payment records remain with the account where required for service, accounting, fraud prevention, or legal obligations. We schedule audit logs and support tickets to expire after one year, subject to legal holds. Export usage receipts have a 400-day expiry and are removed with your account. Transcription job records are scheduled to expire after seven days. A shared transcript cache keyed by media and settings can reuse captions for matching files for up to 24 hours. Temporary database backups may retain deleted records until they rotate.'],
  ['Local drafts and deletion protection', 'Caption drafts are cached in your browser. When cloud saving succeeds, your account retains the latest draft and up to five recovery snapshots until account deletion. Source videos still follow the media expiry schedule; saved captions do not extend media retention. After account deletion is requested, we retain a minimal record containing the account identifier, request time and status to prevent delayed processing or payment events from recreating the account. This record has no automatic expiry. Contact support about access or retention; it does not contain your videos or captions.'],
  ['Your choices and rights', 'You can export your account data or permanently delete your account from the account page. You may withdraw consent for optional processing or request access, correction, completion, erasure, restriction, or grievance redressal by contacting the grievance officer. Withdrawing consent does not affect processing already lawfully completed and may prevent us from providing features that require that data. Some payment or security records may be retained where legally required.'],
  ['Privacy nominees', 'In Account, add, replace or remove adults who may exercise your privacy rights upon your death or incapacity. Get their permission first. We keep their names and emails with your account until replaced, revoked or deleted. Nominees receive no login access. A nominee can contact Help & Support from the nominated email with the account address and reason for the request. We verify identity and authority before acting. Do not send identity documents in the initial request.'],
  ['Security', 'Media URLs are time-limited, access is authenticated, and entitlement changes are server-controlled. No system is completely secure; report suspected security issues through Help & Support.'],
  ['International processing', 'Our providers may process data in countries other than your own. Where required, we use applicable contractual and legal safeguards for those transfers.'],
  ['Children', 'You must be 18 or older to create an account or use the editor. We ask for an age declaration without collecting a birth date. Do not submit media or text that identifies anyone under 18. Report child data through Help & Support so we can restrict processing and review removal.'],
  ['Grievances and complaints', `${grievanceOfficerName} is the appointed grievance contact. Email ${grievanceEmail}. We acknowledge consumer complaints within 48 hours and aim to resolve them within one month. We acknowledge privacy requests and grievances within 48 hours and respond within 30 calendar days of receipt. Use your contact email and describe your request. We verify identity before releasing or changing records. Where the Digital Personal Data Protection Act complaint process applies, you may approach the Data Protection Board of India after first using our grievance process.`],
  ['Changes and contact', 'Material changes will be published with a new version date and may require renewed consent. Contact us through Help & Support for privacy questions or requests.'],
]

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy policy" description="How Lekha Captions handles account information, uploaded media, generated captions, and service data." />
      <article className="legal-content container narrow">
        <p className="legal-date">Version 2026-12-11 • Updated December 11, 2026</p>
        {sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}
        <p><a href="https://lekhacaptions.com/UserAccount#nominees">Manage nominees</a> · <a href="https://lekhacaptions.com/helpandsupport?privacy=grievance">Privacy requests and complaints</a></p>
        <p>Privacy and grievance requests: <a href={`mailto:${grievanceEmail}`}>{grievanceEmail}</a>.</p>
        <p className="legal-crosslink">See also our <Link href="/terms/">Terms and Conditions</Link> and <Link href="/acceptable-use/">Acceptable Use Policy</Link>.</p>
      </article>
    </>
  )
}
