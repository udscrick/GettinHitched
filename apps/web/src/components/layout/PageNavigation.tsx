"use client"

import { createContext, forwardRef, useContext, useTransition, type ComponentPropsWithoutRef, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"

const NavigateContext = createContext<((navigate: () => void) => void) | null>(null)

export function PageNavigation({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition()

  return (
    <NavigateContext.Provider value={startTransition}>
      {children}
      <div role="status" aria-atomic="true" className="pointer-events-none fixed right-3 top-[calc(3.75rem+env(safe-area-inset-top))] z-40">
        {isPending && (
          <span className="inline-flex items-center gap-2 rounded-xl border bg-card px-3 py-2 text-base font-semibold text-[#642f39] shadow-sm">
            <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
            Opening page…
          </span>
        )}
      </div>
    </NavigateContext.Provider>
  )
}

export const NavigationLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<typeof Link>>(function NavigationLink({ onClick, replace, scroll, ...props }, ref) {
  const startTransition = useContext(NavigateContext)
  const router = useRouter()

  return (
    <Link {...props} ref={ref} replace={replace} scroll={scroll} onClick={event => {
      onClick?.(event)
      const link = event.currentTarget
      if (!startTransition || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || (link.target && link.target !== "_self") || link.hasAttribute("download")) return

      const destination = new URL(link.href)
      if (destination.origin !== window.location.origin ||
          (destination.pathname === window.location.pathname && destination.search === window.location.search)) return

      event.preventDefault()
      startTransition(() => {
        const href = destination.pathname + destination.search + destination.hash
        if (replace) router.replace(href, { scroll })
        else router.push(href, { scroll })
      })
    }} />
  )
})
