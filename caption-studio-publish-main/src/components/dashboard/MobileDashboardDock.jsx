import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Clock3, Eye, Maximize2, Pause, PencilLine, Play, SlidersHorizontal, Sparkles } from 'lucide-react'
import { motion, useDragControls, useReducedMotion } from 'framer-motion'
import { Slider } from '@/components/ui/slider'
import EditorGuide from './EditorGuide'
import './mobileEditor.css'
import { createLiveScrubber } from './liveScrub'

const formatClock = (seconds) => {
  const safe = Math.max(0, Number(seconds) || 0)
  const mins = Math.floor(safe / 60)
  const secs = Math.floor(safe % 60)
  return `${mins}:${String(secs).padStart(2, '0')}`
}

// Centers a child inside a horizontal scroller without scrolling any
// vertical ancestor (scrollIntoView would also move the page).
const centerInScroller = (scroller, node) => {
  if (!scroller || !node) return
  const left = node.offsetLeft - (scroller.clientWidth - node.offsetWidth) / 2
  scroller.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
}

export function TemplatePreviewHeader({ preview, onOriginalChange, onCancel, onApply }) {
  const hasChoice = !!preview.templateStyle
  return (
    <header data-editor-panel="true" className="flex h-12 shrink-0 items-center justify-between gap-1 border-b border-white/10 bg-[#0a0a0a] px-2 text-xs font-semibold">
      <button type="button" onClick={onCancel} className="h-11 px-2 text-slate-200">Cancel</button>
      <div role="group" aria-label="Compare template" className="flex rounded-full bg-white/10 p-0.5">
        {['Original', 'Preview'].map(label => {
          const original = label === 'Original'
          const active = original === (!hasChoice || !!preview.original)
          return (
            <button
              type="button"
              key={label}
              disabled={!hasChoice}
              aria-pressed={active}
              onClick={() => onOriginalChange(original)}
              className={`h-9 rounded-full px-3 ${active ? 'bg-white text-black' : 'text-slate-300'}`}
            >
              {label}
            </button>
          )
        })}
      </div>
      <button type="button" onClick={onApply} disabled={!hasChoice || preview.original}
        className="h-9 rounded-full bg-[#F5A623] px-3 font-bold text-black disabled:opacity-40">Apply</button>
    </header>
  )
}

// Phone/tablet editor chrome below the preview, modelled on Canva's mobile
// editor: the canvas is the hero, a slide-up sheet holds the active tool, and
// the bottom toolbar is contextual — global tools by default, caption tools
// while a caption is selected. A transport bar and a caption strip that
// follows playback sit under the preview.
export default function MobileDashboardDock({
  activeTab,
  tabs,
  setActiveTab,
  isSheetOpen,
  setIsSheetOpen,
  renderEditorPanel,
  renderStylePanel,
  renderTimelinePanel,
  templatePreview,
  onPreviewMore,
  captions,
  currentTime,
  duration,
  isPlaying,
  setIsPlaying,
  onSeek,
  selectedCaptionId,
  onSelectCaption,
  onToggleFullscreen,
  getVideoElement,
  wordEditor = null,
  onCloseWordEditor,
}) {
  const [scrubTime, setScrubTime] = useState(null)
  const [styleTemplates, setStyleTemplates] = useState(activeTab === 'style' && !!templatePreview)
  const inGallery = activeTab === 'templates' || (activeTab === 'style' && styleTemplates)
  const sheetDragControls = useDragControls()
  const reduceMotion = useReducedMotion()
  // Seek bar drags show the frame under the finger (one seek in flight at a
  // time) and pause playback, resuming on release if it was playing.
  const getVideoElementRef = useRef(getVideoElement)
  getVideoElementRef.current = getVideoElement
  const liveScrubRef = useRef(null)
  if (!liveScrubRef.current) {
    liveScrubRef.current = createLiveScrubber(() => getVideoElementRef.current?.() || null)
  }
  const resumeAfterScrubRef = useRef(false)
  useEffect(() => () => liveScrubRef.current?.end(), [])
  const stripRef = useRef(null)
  const chipRefs = useRef({})

  const lines = (captions || []).filter((caption) => caption && !caption.isTextElement)
  const activeLine = lines.find((caption) => (
    currentTime >= Number(caption.start_time || 0) && currentTime < Number(caption.end_time || 0)
  ))
  const activeLineId = activeLine?.id || null
  const displayTime = scrubTime ?? currentTime
  const showTool = isSheetOpen && !wordEditor
  const showCaptionStrip = !isSheetOpen && !wordEditor && lines.length > 0
  const selectedItem = (captions || []).find((caption) => caption?.id === selectedCaptionId) || null
  // Style is global for caption lines but per-element for text elements.
  const contextTools = selectedItem ? [
    { id: 'captions', label: 'Edit text', icon: PencilLine },
    { id: 'animate', label: 'Animate', icon: Sparkles },
    { id: 'timeline', label: 'Timing', icon: Clock3 },
    { id: 'style', label: selectedItem.isTextElement ? 'Style' : 'Style all', icon: SlidersHorizontal },
  ] : null
  const toolbarTools = contextTools || tabs
  const activeToolLabel = toolbarTools.find((tab) => tab.id === activeTab)?.label
    || tabs.find((tab) => tab.id === activeTab)?.label
    || 'Edit'

  useEffect(() => {
    const focusId = activeLineId || selectedCaptionId
    if (focusId) centerInScroller(stripRef.current, chipRefs.current[focusId])
  }, [activeLineId, selectedCaptionId, showCaptionStrip])

  const clearSelection = () => {
    onSelectCaption(null)
    onCloseWordEditor()
    setIsSheetOpen(false)
  }

  const openTool = (id) => {
    setStyleTemplates(false)
    if (wordEditor) onCloseWordEditor()
    if (!wordEditor && isSheetOpen && activeTab === id) {
      setIsSheetOpen(false)
      return
    }
    if (id === 'captions' && selectedItem) {
      setIsPlaying(false)
      if (currentTime < selectedItem.start_time || currentTime >= selectedItem.end_time) {
        onSeek(Number(selectedItem.start_time || 0))
      }
    }
    setActiveTab(id)
    setIsSheetOpen(true)
  }

  const renderSheetBody = () => {
    if (activeTab === 'style') return renderStylePanel(styleTemplates ? 'templates' : 'style')
    if (activeTab === 'timeline') {
      return (
        <div className="h-full overflow-hidden rounded-[18px]">
          {renderTimelinePanel({ inDock: true })}
        </div>
      )
    }
    return (
      <div className="h-full overflow-hidden px-1">
        {renderEditorPanel()}
      </div>
    )
  }

  return (
    <div data-mobile-dock="true" className="relative lg:hidden shrink-0 flex flex-col bg-[#050505]">
      {/* Transport */}
      <div data-transport className="flex min-w-0 items-center gap-2 px-2">
        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-full bg-white text-black active:scale-95 transition-transform"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
        </button>
        <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-white">
          {formatClock(displayTime)}
        </span>
        <Slider
          value={[Math.min(displayTime, duration || 0)]}
          max={duration || 0}
          step={0.01}
          disabled={!duration}
          aria-label="Seek"
          onValueChange={([value]) => {
            if (scrubTime === null) {
              resumeAfterScrubRef.current = isPlaying
              if (isPlaying) setIsPlaying(false)
            }
            setScrubTime(value)
            liveScrubRef.current.scrubTo(value)
          }}
          onValueCommit={([value]) => {
            liveScrubRef.current.end()
            onSeek(value)
            setScrubTime(null)
            if (resumeAfterScrubRef.current) setIsPlaying(true)
            resumeAfterScrubRef.current = false
          }}
          className="min-w-0 flex-1 py-5 mx-2"
          trackClassName="h-1 bg-white/15"
          rangeClassName="h-1 bg-[#F5A623]"
          thumbClassName="h-5 w-5 bg-[#F5A623] border-black shadow-none"
        />
        <span className="w-9 shrink-0 font-mono text-[11px] tabular-nums text-slate-400">
          {formatClock(duration)}
        </span>
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label="Full screen preview"
          className="flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-full border border-white/10 text-slate-300 active:bg-white/10"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      <EditorGuide inDock active={showCaptionStrip && !selectedItem} />

      {/* Recover this space for the preview while editing. */}
      {showCaptionStrip && (
        <div
          ref={stripRef}
          className="relative flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {lines.map((caption) => {
            const isActive = caption.id === activeLineId
            const isSelected = caption.id === selectedCaptionId
            return (
              <button
                key={caption.id}
                aria-pressed={isSelected}
                ref={(node) => { chipRefs.current[caption.id] = node }}
                type="button"
                onClick={() => {
                  setIsPlaying(false)
                  onSeek(Number(caption.start_time || 0))
                  onSelectCaption(caption.id)
                }}
                className={`max-w-[11rem] shrink-0 touch-manipulation truncate rounded-xl border px-3 py-2.5 text-left text-[13px] leading-tight transition-colors ${
                  isActive
                    ? 'border-[#F5A623]/60 bg-[#F5A623]/12 text-white'
                    : isSelected
                      ? 'border-white/30 bg-white/[0.06] text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400'
                }`}
              >
                {caption.text || '…'}
              </button>
            )
          })}
        </div>
      )}

      {/* Both editors occupy the same grid slot, outside the preview. */}
      {wordEditor && (
        <section data-mobile-inspector aria-label="Word editor" className="relative min-h-0 overflow-hidden">
          {wordEditor}
        </section>
      )}

      {showTool && (
        <div data-mobile-inspector className="relative min-h-0 overflow-hidden">
          <motion.section
            id="mobile-tool-panel"
            data-comparing={templatePreview ? true : undefined}
            aria-label={`${activeToolLabel} tools`}
            initial={reduceMotion ? false : { y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            drag="y"
            dragListener={false}
            dragControls={sheetDragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (info.offset.y > 70 || info.velocity.y > 500) setIsSheetOpen(false)
            }}
            className="flex h-full flex-col overflow-hidden rounded-t-[20px] border-t border-white/10 bg-[#0d0d0e]"
          >
            {/* Grab handle + header: drag down to close, like a native sheet. */}
            <div
              onPointerDown={(event) => sheetDragControls.start(event)}
              className="relative flex h-11 shrink-0 touch-none select-none items-center justify-between pl-4 pr-2"
            >
              {templatePreview ? (
                <span role="status" className="min-w-0 truncate text-sm font-semibold text-white">
                  {templatePreview.templateStyle ? (templatePreview.style.template_name || 'None') : 'Tap a template to preview'}
                </span>
              ) : activeTab === 'style' ? (
                <div data-style-panel="true" className="flex gap-3" onPointerDown={event => event.stopPropagation()}>
                  {[activeToolLabel, 'Templates'].map((label, index) => (
                    <button
                      key={label}
                      type="button"
                      className={`h-11 text-[13px] font-semibold ${styleTemplates === (index === 1) ? 'text-[#F5A623]' : 'text-slate-400'}`}
                      aria-pressed={styleTemplates === (index === 1)}
                      onClick={() => setStyleTemplates(index === 1)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : <span className="text-sm font-semibold text-white">{activeToolLabel}</span>}
              {inGallery && !templatePreview && (
                <button
                  type="button"
                  onPointerDown={event => event.stopPropagation()}
                  onClick={onPreviewMore}
                  className="ml-auto flex h-11 shrink-0 items-center text-xs font-semibold text-[#F5A623]"
                >
                  <span className="flex items-center gap-1 rounded-full bg-[#F5A623]/10 px-2 py-2">
                    <Eye className="h-4 w-4" /> Preview more
                  </span>
                </button>
              )}
              {!inGallery && <div className="absolute h-1 w-10 -translate-x-1/2 rounded-full bg-white/25" style={{ left: activeTab === 'style' ? '62%' : '50%' }} aria-hidden="true" />}
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => setIsSheetOpen(false)}
                aria-label="Close panel"
                className="flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-slate-200 active:bg-white/10"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>
            <div key={activeTab} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="lekha-mobile-sheet h-full min-h-[164px] overflow-hidden px-2 pb-2">
                {renderSheetBody()}
              </div>
            </div>
          </motion.section>
        </div>
      )}

      {/* Toolbar: caption tools while a caption is selected, else global */}
      <nav
        aria-label={contextTools ? 'Selected caption tools' : 'Editor tools'}
        className="grid border-t border-white/10 bg-[#080808] pb-[env(safe-area-inset-bottom)]"
        style={{ gridTemplateColumns: `repeat(${toolbarTools.length + (contextTools ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {contextTools && (
          <button
            type="button"
            onClick={clearSelection}
            aria-label="Deselect caption"
            className="flex min-w-0 touch-manipulation flex-col items-center gap-1 border-r border-white/10 py-2 text-[#F5A623]"
          >
            <span className="flex h-7 w-9 items-center justify-center rounded-full bg-[#F5A623]/15">
              <Check className="h-5 w-5" />
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold leading-none tracking-tight">Done</span>
          </button>
        )}
        {toolbarTools.map((tab) => {
          const Icon = tab.icon
          const active = showTool && activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => openTool(tab.id)}
              aria-expanded={active}
              aria-controls={active ? 'mobile-tool-panel' : undefined}
              className={`flex min-w-0 touch-manipulation flex-col items-center gap-1 py-2 transition-colors ${
                active ? 'text-[#F5A623]' : 'text-slate-300 active:text-white'
              }`}
            >
              <span className={`flex h-7 w-9 items-center justify-center rounded-full transition-colors ${active ? 'bg-[#F5A623]/15' : ''}`}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="w-full truncate text-center text-[10px] font-semibold leading-none tracking-tight">{tab.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
