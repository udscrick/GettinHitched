"use client"

import { useCallback, type RefObject } from "react"

function scrollParent(element: HTMLElement | null): HTMLElement | null {
  for (let node = element?.parentElement ?? null; node; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node
  }
  return null
}

/**
 * Runs an async action and keeps the surrounding list at the same scroll position afterwards.
 * A refresh after a server action can reset or shift the scroller; this puts it back for a short
 * window and stops as soon as the person scrolls on their own.
 */
export function useKeepScroll(anchor: RefObject<HTMLElement>) {
  return useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
    const scroller = scrollParent(anchor.current)
    const top = scroller?.scrollTop ?? 0
    let userScrolled = false
    const stop = () => { userScrolled = true }
    const events = ["wheel", "touchmove", "keydown", "pointerdown"] as const
    if (scroller) events.forEach(name => window.addEventListener(name, stop, { passive: true, once: true }))
    try {
      return await action()
    } finally {
      const until = performance.now() + 1500
      const restore = () => {
        if (!scroller || userScrolled || performance.now() > until) {
          events.forEach(name => window.removeEventListener(name, stop))
          return
        }
        if (Math.abs(scroller.scrollTop - top) > 1) scroller.scrollTop = top
        requestAnimationFrame(restore)
      }
      requestAnimationFrame(restore)
    }
  }, [anchor])
}
