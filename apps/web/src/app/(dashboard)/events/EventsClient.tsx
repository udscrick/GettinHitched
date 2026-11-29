"use client"

import { useState } from "react"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { format } from "date-fns"
import { Plus, Calendar, Users, ShoppingBag, Pencil, Trash2, MapPin, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { deleteEvent } from "@/actions/events"
import { EVENT_TYPES, type EventDetails } from "@gettinhitched/types"
import { EventForm } from "./EventForm"

type EventWithCounts = Omit<EventDetails, "date"> & {
  date: Date | null
  _count: { guests: number; tasks: number; vendors: number }
}

type Props = {
  events: EventWithCounts[]
  weddingId: string
  partnerOneName: string
  partnerTwoName: string
  role: string
}

export function EventsClient({ events, weddingId, partnerOneName, partnerTwoName, role }: Props) {
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<EventDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const canEdit = role !== "VIEWER"
  const canDelete = role === "OWNER" || role === "ADMIN"

  async function handleDelete(id: string) {
    setLoading(true)
    try {
      const res = await deleteEvent(id)
      if (res.error) return toast.error(res.error)
      setDeleteId(null)
      toast.success("Event deleted")
    } finally {
      setLoading(false)
    }
  }

  const typeLabel = (type: string) => EVENT_TYPES.find(t => t.value === type)?.label ?? type

  return (
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      <header className="rounded-3xl bg-[#f2e7e2] p-5 text-[#392623] sm:p-7">
        <p className="break-words text-base font-semibold text-[#642f39]">{partnerOneName} &amp; {partnerTwoName}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight">Your events</h1>
        <p className="mt-2 text-base text-[#594340]">Choose a wedding function to open its plan.</p>
      </header>

      {canEdit && (
        <Button size="touch" variant="outline" onClick={() => setCreating(true)} className="w-full sm:w-auto">
          <Plus /> Add event
        </Button>
      )}

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-6 text-center">
          <p className="text-lg font-bold">No events yet</p>
          <p className="mt-1 text-base text-muted-foreground">{canEdit ? "Add your first wedding function to get started." : "Events will appear here when they are added."}</p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {events.map(ev => (
            <li key={ev.id} className="min-w-0 rounded-2xl border bg-card shadow-sm">
              <Link href={`/events/${ev.id}`} className="group flex min-h-24 items-center gap-3 rounded-2xl p-4 hover:bg-[#fbf4f0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#642f39]">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#f2e7e2] text-[#642f39]"><Calendar className="size-6" aria-hidden="true" /></span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="break-words text-lg font-bold leading-tight">{ev.name}</span>
                  <span className="break-words text-base text-[#5e4c47]">
                    {ev.date ? format(new Date(ev.date), "d MMM yyyy") : typeLabel(ev.type)}
                    {ev.startTime && ` · ${ev.startTime}`}
                    {ev.endTime && `–${ev.endTime}`}
                  </span>
                  {ev.location && <span className="flex items-center gap-1.5 break-all text-base text-[#5e4c47]"><MapPin className="size-4 shrink-0" aria-hidden="true" />{ev.location}</span>}
                  <span className="flex flex-wrap gap-x-3 text-sm text-[#5e4c47]">
                    <span className="flex items-center gap-1"><Users className="size-4" aria-hidden="true" />{ev._count.guests} guests</span>
                    <span className="flex items-center gap-1"><ShoppingBag className="size-4" aria-hidden="true" />{ev._count.vendors} vendors</span>
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-[#642f39]" aria-hidden="true" />
              </Link>
              {canEdit && (
                <div className="flex flex-wrap justify-end gap-2 border-t px-2">
                  <Button size="touch" variant="ghost" onClick={() => setEditing({ ...ev, date: ev.date?.toISOString() ?? null })} aria-label={`Edit ${ev.name}`}><Pencil /> Edit event</Button>
                  {canDelete && <Button size="touch" variant="ghost" className="text-destructive" onClick={() => setDeleteId(ev.id)} aria-label={`Delete ${ev.name}`}><Trash2 /> Delete</Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {creating && <EventForm weddingId={weddingId} onClose={() => setCreating(false)} />}
      {editing && <EventForm event={editing} onClose={() => setEditing(null)} />}

      {/* Delete Confirmation */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Event?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            This will permanently delete the event and all its guests, budget, vendors, and tasks. This cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" size="touch" onClick={() => deleteId && handleDelete(deleteId)} disabled={loading}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
