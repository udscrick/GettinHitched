import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react"
import { format } from "date-fns"

export default async function EventLayout({
  children, params,
}: {
  children: React.ReactNode
  params: { eventId: string }
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")
  const event = await db.event.findUnique({
    where: { id: params.eventId, wedding: { members: { some: { userId: session.user.id } } } },
    select: { name: true, date: true, startTime: true, endTime: true, location: true },
  })
  if (!event) notFound()
  const schedule = [event.date ? format(event.date, "d MMM yyyy") : null, [event.startTime, event.endTime].filter(Boolean).join("–")].filter(Boolean).join(" · ")

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6">
      <header className="rounded-3xl bg-[#f2e7e2] px-4 pb-5 pt-2 text-[#392623] sm:px-7 sm:pb-7">
        <Link href="/events" className="inline-flex min-h-12 items-center gap-2 rounded-lg px-1 font-semibold text-[#642f39] hover:underline">
          <ArrowLeft className="size-5" aria-hidden="true" /> All events
        </Link>
        <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
          <Link href={`/events/${params.eventId}`}>{event.name}</Link>
        </h1>
        {(schedule || event.location) && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-base text-[#594340]">
            {schedule && (
              <span className="flex items-center gap-2">
                <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                {schedule}
              </span>
            )}
            {event.location && <span className="flex items-center gap-2 break-all"><MapPin className="size-4 shrink-0" aria-hidden="true" />{event.location}</span>}
          </div>
        )}
      </header>
      {children}
    </div>
  )
}
