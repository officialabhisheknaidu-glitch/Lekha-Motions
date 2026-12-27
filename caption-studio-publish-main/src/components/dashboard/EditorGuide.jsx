import { useState } from 'react'
import { X } from 'lucide-react'

// A four-step card shown the first time a visitor's captions are ready. Finishing
// or skipping it is remembered in this browser, so it never returns.
const GUIDE_STORAGE_KEY = 'lekha.editor-guide.v1'

export const EDITOR_GUIDE_STEPS = [
  {
    title: 'Your captions are ready',
    body: 'Play the video to check them. Open Captions and click any line to fix its words or timing.',
  },
  {
    title: 'Style a single word',
    body: 'Click a word in the video to change just that word: colour, size, animation or position.',
  },
  {
    title: 'Pick a look',
    body: 'Open Templates to restyle every caption at once. Style fine-tunes the font, colours and position.',
  },
  {
    title: 'Export',
    body: 'Press Export at the top to render your captioned video or download subtitle files.',
  },
]

function guideFinished() {
  try {
    return window.localStorage.getItem(GUIDE_STORAGE_KEY) === 'done'
  } catch {
    return false
  }
}

export default function EditorGuide({ active, inDock = false }) {
  const [hidden, setHidden] = useState(guideFinished)
  const [step, setStep] = useState(0)

  if (!active || hidden) return null

  const finish = () => {
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, 'done')
    } catch {
      // Storage blocked: the guide still closes for this visit.
    }
    setHidden(true)
  }
  const last = step === EDITOR_GUIDE_STEPS.length - 1
  const { title, body } = EDITOR_GUIDE_STEPS[step]

  if (inDock) {
    const hints = [
      'Tap a caption below to edit its text and timing.',
      'Tap a word in the video to style just that word.',
      'Choose a template, then fine-tune it in Style.',
      'Use Export to save a video or subtitle file.',
    ]
    return (
      <section aria-label="Quick guide" data-mobile-guide className="mx-2 mb-2 flex items-center rounded-xl border border-white/10 bg-white/5 text-white">
        <button type="button" aria-label="Skip guide" onClick={finish} className="flex h-10 w-10 shrink-0 items-center justify-center text-slate-300">
          <X className="h-4 w-4" />
        </button>
        <p aria-live="polite" className="flex-1 py-2 text-xs leading-snug">{hints[step]}</p>
        <button type="button" className="h-11 px-3 text-xs font-semibold text-[#F5A623]" onClick={() => last ? finish() : setStep(step + 1)}>
          {last ? 'Done' : 'Next'}
        </button>
      </section>
    )
  }

  return (
    // A labelled region, not a dialog: it never blocks the editor or traps focus.
    <section
      data-editor-panel="true"
      aria-label="Quick guide"
      className="fixed inset-x-4 top-20 z-[90] mx-auto max-w-sm rounded-2xl border border-white/10 bg-[#161616]/95 p-5 text-white shadow-2xl backdrop-blur lg:inset-x-auto lg:right-6 lg:top-auto lg:bottom-6"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#F5A623]">
          Quick guide · {step + 1} of {EDITOR_GUIDE_STEPS.length}
        </p>
        <button type="button" onClick={finish} aria-label="Skip guide" className="text-gray-400 transition hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
      <h2 id="editor-guide-title" className="mt-2 text-base font-semibold">{title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-gray-300">{body}</p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" onClick={finish} className="text-sm text-gray-400 transition hover:text-white">
          Skip guide
        </button>
        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold transition hover:bg-white/10"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => (last ? finish() : setStep(step + 1))}
            className="rounded-lg bg-[#F5A623] px-3 py-1.5 text-sm font-semibold text-black transition hover:bg-[#ffb83d]"
          >
            {last ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </section>
  )
}
