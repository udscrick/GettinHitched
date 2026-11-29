"use client"

import { useState, type FormEvent } from "react"
import { EVENT_TYPES, eventFormValues, type EventDetails } from "@gettinhitched/types"
import { toast } from "sonner"
import { createEvent, updateEvent } from "@/actions/events"
import { Button } from "@/components/ui/button"
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle, SheetContent } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export function EventForm({ event, weddingId, onClose }: ({ event: EventDetails; weddingId?: never } | { event?: never; weddingId: string }) & { onClose: () => void }) {
  const [form, setForm] = useState(() => eventFormValues(event))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  function change(field: keyof typeof form, value: string) {
    setForm(current => ({ ...current, [field]: value }))
  }

  async function save(submission: FormEvent<HTMLFormElement>) {
    submission.preventDefault()
    if (busy) return
    setBusy(true)
    setError("")
    try {
      const result = event ? await updateEvent(event.id, form) : await createEvent(weddingId, form)
      if (result.error) { setError(result.error); return }
      toast.success(event ? "Event updated" : "Event added")
      onClose()
    } catch {
      setError("We couldn’t save the event. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose() }}>
      <SheetContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{event ? "Edit event" : "Add event"}</DialogTitle>
          <DialogDescription>Set the name, date and location for this event.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <label className="block font-semibold">Event name
            <Input className="mt-1 h-12 text-base" value={form.name} onChange={e => change("name", e.target.value)} required />
          </label>
          <label className="block font-semibold">Date
            <Input type="date" className="mt-1 h-12 text-base" value={form.date} onChange={e => change("date", e.target.value)} />
          </label>
          <label className="block font-semibold">Location
            <Input className="mt-1 h-12 text-base" value={form.location} onChange={e => change("location", e.target.value)} />
          </label>
          <details className="rounded-xl border px-3">
            <summary className="min-h-12 cursor-pointer py-3 font-semibold">More details</summary>
            <div className="space-y-3 pb-3">
              <div>
                <Label htmlFor="event-type" className="text-base">Event type</Label>
                <Select value={form.type} onValueChange={value => change("type", value)}>
                  <SelectTrigger id="event-type" className="mt-1 h-12 text-base"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {form.type && !EVENT_TYPES.some(option => option.value === form.type) && <SelectItem value={form.type}>{form.type}</SelectItem>}
                    {EVENT_TYPES.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block font-semibold">Start time
                  <Input type="time" className="mt-1 h-12 text-base" value={form.startTime} onChange={e => change("startTime", e.target.value)} />
                </label>
                <label className="block font-semibold">End time
                  <Input type="time" className="mt-1 h-12 text-base" value={form.endTime} onChange={e => change("endTime", e.target.value)} />
                </label>
              </div>
              <label className="block font-semibold">Description
                <Textarea className="mt-1 text-base" value={form.description} onChange={e => change("description", e.target.value)} />
              </label>
            </div>
          </details>
          {error && <p role="alert" className="text-base text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" size="touch" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="action" size="touch" disabled={busy}>{busy ? "Saving…" : "Save event"}</Button>
          </DialogFooter>
        </form>
      </SheetContent>
    </Dialog>
  )
}
