import { auth } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import {
  CalendarDays, ChevronRight, ClipboardList, Mail, MapPin, Plus, Receipt, Store, UserCheck, Users,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { getEventOverview } from "@/lib/event-overview"
import { EditEventButton } from "../EditEventButton"

export default async function EventOverviewPage({ params }: { params: { eventId: string } }) {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const event = await getEventOverview(params.eventId, session.user.id)
  if (!event) notFound()
  const { details, overview, role } = event

  const base = `/events/${params.eventId}`
  const sections = [
    { title: "Expenses", primary: `${overview.expenseCount} recorded`, href: `${base}/budget`, icon: Receipt, color: "bg-[#efe2d8] text-[#683820]" },
    { title: "Guest list", primary: `${overview.guestCount} guests`, href: `${base}/guests`, icon: Users, color: "bg-[#e6e8f4] text-[#3e4376]" },
    { title: "Invitations", primary: `${overview.invitedCount} sent`, secondary: `${overview.guestCount - overview.invitedCount} not sent`, href: `${base}/guests?filter=invite-pending`, icon: Mail, color: "bg-[#f3e3eb] text-[#763c58]" },
    { title: "RSVPs", primary: `${overview.repliedCount} received`, secondary: `${overview.guestCount - overview.repliedCount} awaiting reply`, href: `${base}/guests?filter=rsvp-pending`, icon: UserCheck, color: "bg-[#e1ece3] text-[#365743]" },
    { title: "Vendors", primary: `${overview.vendorCount} vendors`, href: `${base}/vendors`, icon: Store, color: "bg-[#f2e8cd] text-[#674b1d]" },
    { title: "Functions", primary: "View all wedding functions", href: "/events", icon: CalendarDays, color: "bg-[#e9e1f0] text-[#604573]" },
    { title: "Venue", primary: `${overview.venueCount} saved`, href: `${base}/venue`, icon: MapPin, color: "bg-[#e2ebe9] text-[#365651]" },
    { title: "Tasks", primary: `${overview.taskCount} tasks`, href: `${base}/tasks`, icon: ClipboardList, color: "bg-[#f2e8cd] text-[#674b1d]" },
  ]

  return (
    <>
      {(details.description || role !== "VIEWER") && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {role !== "VIEWER" && <EditEventButton event={details} />}
          {details.description && <p className="min-w-0 grow whitespace-pre-wrap break-words text-base text-[#594340]">{details.description}</p>}
        </div>
      )}
      {role !== "VIEWER" && (
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <Button asChild size="touch" variant="action" className="whitespace-normal px-2">
            <Link href={`${base}/budget?add=1`}><Plus /> Add expense</Link>
          </Button>
          <Button asChild size="touch" variant="outline" className="whitespace-normal px-2">
            <Link href={`${base}/guests?add=1`}><Plus /> Add guest</Link>
          </Button>
        </div>
      )}
      <nav aria-label="Event sections" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map(({ title, primary, secondary, href, icon: Icon, color }) => (
          <Link key={title} href={href} className="group flex min-h-24 items-center gap-3 rounded-2xl border bg-card p-3.5 shadow-sm hover:border-[#99716c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#642f39] sm:p-4">
            <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${color}`}><Icon className="size-6" aria-hidden="true" /></span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-lg font-bold leading-tight">{title}</span>
              <span className="break-words text-base leading-snug text-[#5e4c47]">{primary}</span>
              {secondary && <span className="text-base leading-snug text-[#5e4c47]">{secondary}</span>}
            </span>
            <ChevronRight className="size-5 shrink-0 text-[#642f39]" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </>
  )
}
