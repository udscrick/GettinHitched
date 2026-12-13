"use client"

import { useState } from "react"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { usePathname } from "next/navigation"
import { CalendarDays, Ellipsis, Mail, Plane, Receipt } from "lucide-react"
import { Dialog, DialogHeader, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog"
import { NAV_SECTIONS } from "@/lib/constants/nav"
import { cn } from "@/lib/utils"

const links = [
  { title: "Events", href: "/events", icon: CalendarDays },
  { title: "Expenses", href: "/expenses", icon: Receipt },
  { title: "Invitations", href: "/invitations", icon: Mail },
  { title: "Travel", href: "/travel", icon: Plane },
]

const itemClass = "flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-center text-[13px] min-[360px]:text-sm font-semibold text-[#594340] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#642f39]"

export function MobileNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <nav aria-label="Main navigation" className="grid shrink-0 grid-cols-5 gap-1 border-t bg-card px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden">
      {links.map(({ title, href, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/")
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(itemClass, active && "bg-[#f2e7e2] text-[#642f39]")}>
            <Icon className="size-5" aria-hidden="true" />{title}
          </Link>
        )
      })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className={itemClass}><Ellipsis className="size-5" aria-hidden="true" />More</DialogTrigger>
        <SheetContent>
          <DialogHeader><DialogTitle>More planning tools</DialogTitle></DialogHeader>
          <div className="grid gap-1 sm:grid-cols-2">
            {NAV_SECTIONS.flatMap(section => section.items).filter(item => !links.some(link => link.href === item.href)).map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-lg px-3 text-base font-semibold hover:bg-muted">
                <Icon className="size-5 shrink-0" aria-hidden="true" />{label}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Dialog>
    </nav>
  )
}
