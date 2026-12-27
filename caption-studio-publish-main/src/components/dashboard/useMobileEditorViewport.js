import { useLayoutEffect, useRef } from 'react'

// On mobile the visual viewport can shrink and pan independently of 100dvh.
// Follow it only during keyboard-sized changes, never during pinch zoom.
export function useMobileEditorViewport(enabled) {
  const root = useRef(null)
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    const editor = root.current
    if (!enabled || !viewport || !editor) return
    const reset = () => {
      delete editor.dataset.keyboard
      editor.style.removeProperty('height')
      editor.style.removeProperty('top')
    }
    const fit = () => {
      if (Math.abs(viewport.scale - 1) > 0.02 || window.innerHeight - viewport.height < 100) {
        reset()
        return
      }
      editor.dataset.keyboard = viewport.height < 320 ? 'short' : 'open'
      editor.style.height = viewport.height + 'px'
      editor.style.top = viewport.offsetTop + 'px'
      const field = document.activeElement
      if (field?.closest('[data-mobile-inspector]') && field.matches('input, textarea')) {
        field.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
      }
    }
    fit()
    viewport.addEventListener('resize', fit)
    viewport.addEventListener('scroll', fit)
    return () => {
      viewport.removeEventListener('resize', fit)
      viewport.removeEventListener('scroll', fit)
      reset()
    }
  }, [enabled])
  return root
}
