import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, X } from 'lucide-react'
import { FixedSizeList as List } from 'react-window'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { loadGoogleFont } from './fontUtils'

function FontRow({ data, index, style }) {
  const font = data.items[index]
  useEffect(() => {
    if (!font.isHeader && font.value !== '___CUSTOM___') loadGoogleFont(font.value, [400]).catch(() => {})
  }, [font.value, font.isHeader])

  if (font.isHeader) return <div style={style} className="flex items-center px-3 text-xs font-semibold text-slate-400">{font.label}</div>
  const selected = data.value === font.value
  return (
    <button
      type="button"
      style={style}
      aria-pressed={selected}
      className="flex items-center gap-2 px-3 text-left text-white hover:bg-white/10"
      onClick={() => data.choose(font.value)}
    >
      <span className="flex-1 truncate" style={{ fontFamily: font.value }}>{font.label}</span>
      {selected && <Check className="h-4 w-4 text-[#F5A623]" />}
    </button>
  )
}

function FontChoices({ defaults, fonts, value, choose, close }) {
  const [query, setQuery] = useState('')
  const [height, setHeight] = useState(0)
  const listArea = useRef(null)
  useLayoutEffect(() => {
    const area = listArea.current
    const measure = () => setHeight(area.clientHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    return () => observer.disconnect()
  }, [])

  const match = font => font.value?.toLowerCase().includes(query.trim().toLowerCase())
  const names = new Set(defaults.map(font => font.value))
  const primary = defaults.filter(match)
  const other = fonts.filter(font => !names.has(font.value) && match(font))
  const items = [
    ...(primary.length && !query ? [{ isHeader: true, label: 'Default Fonts' }] : []),
    ...primary,
    ...(other.length && !query ? [{ isHeader: true, label: 'Google Fonts' }] : []),
    ...other,
  ]

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 p-2">
        <input
          type="search"
          aria-label="Search fonts"
          placeholder="Search fonts..."
          className="h-9 min-w-0 flex-1 rounded-lg bg-black/40 px-3 text-sm text-white"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
        {close && (
          <button type="button" aria-label="Close fonts" onClick={close} className="flex h-10 w-10 items-center justify-center">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <div ref={listArea} className="min-h-0 flex-1">
        {items.length ? (
          <List key={query} height={height} itemCount={items.length} itemSize={44} width="100%" itemData={{ items, value, choose }}>
            {FontRow}
          </List>
        ) : <p role="status" className="p-4 text-center text-sm text-slate-300">No matching fonts</p>}
      </div>
    </>
  )
}

export default function EditorFontPicker({ inDock, word = false, defaults, fonts, value, onSelect }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const close = () => {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }
  const choose = family => {
    onSelect(family)
    loadGoogleFont(family, [300, 400, 500, 600, 700, 800]).catch(() => {})
    if (inDock || !word) close()
  }
  const button = (
    <Button
      ref={trigger}
      variant="outline"
      role="combobox"
      aria-label={`Font family: ${value}`}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={inDock ? () => setOpen(true) : undefined}
      className="h-10 w-full justify-between border-white/10 bg-zinc-900 text-white hover:bg-zinc-800 hover:text-white lg:h-9"
    >
      <span className="truncate" style={{ fontFamily: value }}>{value}</span>
      <ChevronDown className="h-4 w-4 opacity-60" />
    </Button>
  )
  const choices = <FontChoices {...{ defaults, fonts, value, choose }} close={inDock ? close : undefined} />

  // The virtualized list measures the dock, including when a keyboard opens.
  // Mount outside any scrolled or transformed panel content.
  if (inDock) {
    const host = open && trigger.current?.closest('[data-mobile-inspector]')
    return (
      <>
        {button}
        {host && createPortal(
          <div
            role="dialog"
            aria-label="Choose font"
            className="absolute inset-0 z-50 flex flex-col rounded-t-xl bg-zinc-900 text-white"
            onClick={event => event.stopPropagation()}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.preventDefault()
                close()
              }
            }}
          >
            {choices}
          </div>, host
        )}
      </>
    )
  }
  return (
    <Popover modal={word} open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{button}</PopoverTrigger>
      <PopoverContent align="start" className="flex flex-col overflow-hidden border-white/10 bg-zinc-900 p-0"
        style={{ zIndex: 999999, width: word ? 260 : 320, height: 'min(416px, var(--radix-popover-content-available-height))' }}>
        {choices}
      </PopoverContent>
    </Popover>
  )
}
