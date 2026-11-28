"use client"

import { useState } from "react"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { format } from "date-fns"
import { Plus, Calendar, Users, ShoppingBag, Pencil, Trash2, MapPin, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, SheetContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createEvent, updateEvent, deleteEvent } from "@/actions/events"
import { EVENT_TYPES } from "@/lib/constants/events"

type EventWithCounts = {
  id: string
  name: string
  type: string
  date: Date | null
  startTime: string | null
  endTime: string | null
  location: string | null
  description: string | null
  _count: { guests: number; tasks: number; vendors: number }
}

type Props = {
  events: EventWithCounts[]
  weddingId: string
  partnerOneName: string
  partnerTwoName: string
  role: string
}

const emptyForm = { name: "", type: "CUSTOM", date: "", startTime: "", endTime: "", location: "", description: "" }

export function EventsClient({ events, weddingId, partnerOneName, partnerTwoName, role }: Props) {
  const [localEvents, setLocalEvents] = useState(events)
  const [showDialog, setShowDialog] = useState(false)
  const [editingEvent, setEditingEvent] = useState<EventWithCounts | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const canEdit = role !== "VIEWER"
  const canDelete = role === "OWNER" || role === "ADMIN"

  function openCreate() {
    setEditingEvent(null)
    setForm(emptyForm)
    setShowDialog(true)
  }

  function openEdit(ev: EventWithCounts) {
    setEditingEvent(ev)
    setForm({
      name: ev.name,
      type: ev.type,
      date: ev.date ? format(new Date(ev.date), "yyyy-MM-dd") : "",
      startTime: ev.startTime ?? "",
      endTime: ev.endTime ?? "",
      location: ev.location ?? "",
      description: ev.description ?? "",
    })
    setShowDialog(true)
  }

  async function handleSave() {
    if (!form.name.trim()) return toast.error("Event name is required")
    setLoading(true)
    try {
      if (editingEvent) {
        const res = await updateEvent(editingEvent.id, form)
        if (res.error) return toast.error(res.error)
        setLocalEvents(localEvents.map(e => e.id === editingEvent.id ? { ...e, ...res.event! } : e))
        toast.success("Event updated")
      } else {
        const res = await createEvent(weddingId, form)
        if (res.error) return toast.error(res.error)
        setLocalEvents([...localEvents, { ...res.event!, _count: { guests: 0, tasks: 0, vendors: 0 } }])
        toast.success("Event created")
      }
      setShowDialog(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    setLoading(true)
    try {
      const res = await deleteEvent(id)
      if (res.error) return toast.error(res.error)
      setLocalEvents(localEvents.filter(e => e.id !== id))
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
        <Button size="touch" variant="outline" onClick={openCreate} className="w-full sm:w-auto">
          <Plus /> Add event
        </Button>
      )}

      {localEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-6 text-center">
          <p className="text-lg font-bold">No events yet</p>
          <p className="mt-1 text-base text-muted-foreground">{canEdit ? "Add your first wedding function to get started." : "Events will appear here when they are added."}</p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {localEvents.map(ev => (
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
                  <Button size="touch" variant="ghost" onClick={() => openEdit(ev)} aria-label={`Edit ${ev.name}`}><Pencil /> Edit</Button>
                  {canDelete && <Button size="touch" variant="ghost" className="text-destructive" onClick={() => setDeleteId(ev.id)} aria-label={`Delete ${ev.name}`}><Trash2 /> Delete</Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <SheetContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">{editingEvent ? "Edit Event" : "Add Event"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Event Type</Label>
              <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                <SelectTrigger className="mt-1 h-12 text-base">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Event Name *</Label>
              <Input
                className="mt-1 h-12 text-base"
                placeholder="e.g. Sharma Family Sangeet"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  className="mt-1 h-12 text-base"
                  value={form.date}
                  onChange={e => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div>
                <Label>Start Time</Label>
                <Input
                  type="time"
                  className="mt-1 h-12 text-base"
                  value={form.startTime}
                  onChange={e => setForm({ ...form, startTime: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Location / Venue</Label>
              <Input
                className="mt-1 h-12 text-base"
                placeholder="Venue name or address"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div>
              <Label>Description</Label>
              <Input
                className="mt-1 h-12 text-base"
                placeholder="Brief description (optional)"
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="touch" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button variant="action" size="touch" onClick={handleSave} disabled={loading}>
              {editingEvent ? "Save Changes" : "Create Event"}
            </Button>
          </DialogFooter>
        </SheetContent>
      </Dialog>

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
