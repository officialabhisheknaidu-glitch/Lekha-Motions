import { Link } from 'react-router-dom'
import SupportPageShell from '@/components/support/SupportPageShell'
import { legalBusinessName } from '@/lib/business'

export default function About() {
  return (
    <SupportPageShell active="about" eyebrow="About us" title="About Lekha Captions"
      description="We make a browser-based editor for people who want to add readable, timed captions to their videos."
      pageCode="10" detail={'Operated by ' + legalBusinessName + '. For product questions or help with an order, contact our support team.'}>
      <div className="mx-auto max-w-4xl space-y-8 px-6 py-16 leading-7 sm:px-8">
        <section>
          <h2 className="mb-3 font-serif text-3xl">From speech to subtitles</h2>
          <p>Upload a recording, choose a supported language and review the transcript. You can correct words, adjust timing, and style individual captions before exporting a video or downloading an SRT or WebVTT file.</p>
        </section>
        <section>
          <h2 className="mb-3 font-serif text-3xl">What to check before publishing</h2>
          <p>Transcription and translation options vary by language. Check names and overlapping speech, and make sure you have permission to use the recording. The editor is for adults. Please keep identifying information about children out of uploads.</p>
        </section>
        <nav aria-label="Learn more" className="flex flex-wrap gap-5 font-semibold underline underline-offset-4">
          <Link to="/pricing">Compare plans</Link>
          <Link to="/knownlimitations">Read product limits</Link>
          <Link to="/privacypolicy">How we handle files</Link>
          <Link to="/contact">Contact us</Link>
          <a href="/lucide-license.txt">Icon license</a>
        </nav>
      </div>
    </SupportPageShell>
  )
}
