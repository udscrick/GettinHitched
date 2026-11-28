"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { useWedding } from "@/contexts/WeddingContext"
import { toast } from "sonner"
import { GUEST_LIST_FILTERS, RSVP_OPTIONS, guestMatchesFilter, normalizeRsvp, rsvpLabel, type GuestListFilter } from "@gettinhitched/types"
import { createGuest, updateGuest, deleteGuest, updateGuestRSVP, setGuestInviteSent } from "@/actions/guests"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogDescription, DialogHeader, DialogTitle, SheetContent } from "@/components/ui/dialog"
import { Plus, Pencil, Trash2, Search, Rows3, Users } from "lucide-react"
import { BulkAddDialog } from "./BulkAddDialog"

type Guest = {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  side: string
  rsvpStatus: string
  dietaryRestriction: string | null
  dietaryNotes: string | null
  isChild: boolean
  notes: string | null
  address: string | null
  table: { name: string } | null
  inviteSent: boolean
  inviteSource: "batch" | "manual" | "none"
}

const emptyForm = {
  firstName: "", lastName: "", email: "", phone: "", side: "BOTH", rsvpStatus: "PENDING",
  dietaryRestriction: "", dietaryNotes: "", isChild: false, notes: "", address: "",
}

const dietaryOptions = {
  VEGETARIAN: "Vegetarian", VEGAN: "Vegan", GLUTEN_FREE: "Gluten-free", KOSHER: "Kosher",
  HALAL: "Halal", NUT_ALLERGY: "Nut allergy", DAIRY_FREE: "Dairy-free", OTHER: "Other",
}

const inputClass = "mt-1 h-12 text-base"
const selectClass = "mt-1 min-h-12 w-full rounded-md border border-input bg-background px-2 text-base"
const fullName = (guest: Pick<Guest, "firstName" | "lastName">) => [guest.firstName, guest.lastName].filter(Boolean).join(" ")

export function GuestsClient({ eventId, guests, role, startAdding, startFilter }: {
  eventId: string
  guests: Guest[]
  role: string
  startAdding: boolean
  startFilter: GuestListFilter
}) {
  const router = useRouter()
  const { wedding } = useWedding()
  const sideLabels = { PARTNER_ONE: wedding?.partnerOneName ?? "Partner 1", PARTNER_TWO: wedding?.partnerTwoName ?? "Partner 2", BOTH: "Both" }
  const canEdit = role !== "VIEWER"

  const [formOpen, setFormOpen] = useState(startAdding && canEdit)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [editing, setEditing] = useState<Guest | null>(null)
  const [removing, setRemoving] = useState<Guest | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)
  const [formError, setFormError] = useState("")
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<string>(startFilter)
  const [sideFilter, setSideFilter] = useState("")
  const [rsvpFilter, setRsvpFilter] = useState("")

  const filtered = guests.filter(guest =>
    fullName(guest).toLowerCase().includes(search.trim().toLowerCase()) &&
    guestMatchesFilter(guest, filter) &&
    (!sideFilter || guest.side === sideFilter) &&
    (!rsvpFilter || normalizeRsvp(guest.rsvpStatus) === rsvpFilter)
  )

  function closeForm() {
    setFormOpen(false)
    if (startAdding) router.replace(`/events/${eventId}/guests`, { scroll: false })
  }

  function openForm(guest: Guest | null) {
    setEditing(guest)
    setForm(guest ? {
      firstName: guest.firstName, lastName: guest.lastName, email: guest.email ?? "", phone: guest.phone ?? "",
      side: guest.side, rsvpStatus: normalizeRsvp(guest.rsvpStatus), dietaryRestriction: guest.dietaryRestriction ?? "",
      dietaryNotes: guest.dietaryNotes ?? "", isChild: guest.isChild, notes: guest.notes ?? "", address: guest.address ?? "",
    } : emptyForm)
    setFormError("")
    setFormOpen(true)
  }

  function change<K extends keyof typeof form>(field: K, value: typeof form[K]) {
    setForm(current => ({ ...current, [field]: value }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setFormError("")
    try {
      const data = {
        ...form,
        email: form.email.trim(),
        phone: form.phone.trim(),
        rsvpStatus: editing && normalizeRsvp(editing.rsvpStatus) === form.rsvpStatus ? undefined : form.rsvpStatus,
      }
      const result = editing ? await updateGuest(editing.id, eventId, data) : await createGuest(eventId, data)
      if (result.error) { setFormError(result.error); return }
      closeForm()
      router.refresh()
      toast.success(editing ? "Guest updated" : "Guest added")
    } catch { setFormError("We couldn’t save the guest. Please try again.") }
    finally { setBusy(false) }
  }

  async function remove() {
    if (!removing || busy) return
    setBusy(true)
    try {
      const result = await deleteGuest(removing.id, eventId)
      if (result.error) { toast.error(result.error); return }
      setRemoving(null)
      router.refresh()
      toast.success("Guest removed")
    } catch { toast.error("We couldn’t remove the guest. Please try again.") }
    finally { setBusy(false) }
  }

  async function setRsvp(id: string, status: string) {
    setUpdatingStatus(id)
    try {
      const result = await updateGuestRSVP(id, eventId, status)
      if (result.error) { toast.error(result.error); return }
      router.refresh()
      toast.success("RSVP updated")
    } catch { toast.error("We couldn’t update the RSVP. Please try again.") }
    finally { setUpdatingStatus(null) }
  }

  async function updateInvite(guest: Guest) {
    setUpdatingStatus(guest.id)
    try {
      const sent = !guest.inviteSent
      const result = await setGuestInviteSent(guest.id, eventId, sent)
      if (result.error) { toast.error(result.error); return }
      router.refresh()
      toast.success(sent ? "Invitation marked as sent" : "Invitation marked as not sent")
    } catch { toast.error("We couldn’t update the invitation. Please try again.") }
    finally { setUpdatingStatus(null) }
  }

  return (
    <section aria-labelledby="guest-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="guest-heading" className="text-2xl font-bold">Guest list</h2><p className="text-base text-muted-foreground">{guests.length} guests</p></div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button variant="action" size="touch" onClick={() => openForm(null)}><Plus /> Add guest</Button>
            <Button variant="outline" size="touch" onClick={() => setBulkOpen(true)}><Rows3 /> Bulk add guests</Button>
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground" aria-hidden="true" />
          <Input className="h-12 pl-10 text-base" type="search" aria-label="Search guests" placeholder="Search guests" value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        <select className={`${selectClass} mt-0`} aria-label="Show guests by invitation or RSVP status" value={filter} onChange={event => setFilter(event.target.value)}>
          {GUEST_LIST_FILTERS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>

      <details className="rounded-xl border bg-card px-3">
        <summary className="min-h-12 cursor-pointer py-3 font-semibold">More guest tools</summary>
        <div className="grid gap-2 pb-3 sm:grid-cols-2">
          <label className="font-medium">Side<select className={selectClass} value={sideFilter} onChange={event => setSideFilter(event.target.value)}>
            <option value="">All sides</option>
            {Object.entries(sideLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label className="font-medium">RSVP<select className={selectClass} value={rsvpFilter} onChange={event => setRsvpFilter(event.target.value)}>
            <option value="">All RSVPs</option>
            {RSVP_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select></label>
        </div>
      </details>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-6 text-center">
          <Users className="mx-auto mb-2 size-7 text-[#642f39]" aria-hidden="true" />
          <p className="text-lg font-bold">{guests.length ? "No matching guests" : "No guests yet"}</p>
          {!guests.length && canEdit && <p className="mt-1 text-base text-muted-foreground">Use Add guest to start the list.</p>}
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {filtered.map(guest => (
            <li key={guest.id} className="min-w-0 rounded-2xl border bg-card p-4">
              <p className="break-words text-lg font-bold">{fullName(guest)}</p>
              <div className="my-2 flex flex-wrap gap-2 text-sm font-semibold">
                <span className={`rounded-lg px-2.5 py-1.5 ${guest.inviteSent ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-950"}`}>{guest.inviteSent ? "Invite sent" : "Invite not sent"}</span>
                <span className="rounded-lg bg-[#ede8f1] px-2.5 py-1.5 text-[#4d365e]">RSVP · {rsvpLabel(guest.rsvpStatus)}</span>
              </div>
              {[guest.email, guest.phone, guest.dietaryRestriction && (dietaryOptions[guest.dietaryRestriction as keyof typeof dietaryOptions] ?? guest.dietaryRestriction), guest.table?.name].filter(Boolean).map(detail => (
                <p key={detail} className="break-words text-base text-muted-foreground">{detail}</p>
              ))}
              {canEdit && (
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="w-full min-w-0 text-sm font-semibold sm:w-auto">Update RSVP
                    <select aria-label={`RSVP for ${fullName(guest)}`} className={selectClass} value={normalizeRsvp(guest.rsvpStatus)} disabled={updatingStatus !== null} onChange={event => setRsvp(guest.id, event.target.value)}>
                      {RSVP_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </label>
                  {guest.inviteSource !== "batch" && (
                    <Button size="touch" variant="outline" className="whitespace-normal" disabled={updatingStatus !== null} onClick={() => updateInvite(guest)}>
                      {guest.inviteSent ? "Mark invite not sent" : "Mark invite sent"}
                    </Button>
                  )}
                  <Button size="touch" variant="ghost" onClick={() => openForm(guest)} aria-label={`Edit ${fullName(guest)}`}><Pencil /> Edit</Button>
                  <Button size="touch" variant="ghost" className="text-destructive" onClick={() => setRemoving(guest)} aria-label={`Remove ${fullName(guest)}`}><Trash2 /> Remove</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <BulkAddDialog open={bulkOpen} onOpenChange={setBulkOpen} eventId={eventId} sideLabels={sideLabels} />
      <Dialog open={formOpen} onOpenChange={open => { if (!open && !busy) closeForm() }}>
        <SheetContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit guest" : "Add guest"}</DialogTitle>
            <DialogDescription>Start with the guest’s name.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={save}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="font-semibold">First name<Input className={inputClass} required autoComplete="off" value={form.firstName} onChange={event => change("firstName", event.target.value)} /></label>
              <label className="font-semibold">Last name (optional)<Input className={inputClass} autoComplete="off" value={form.lastName} onChange={event => change("lastName", event.target.value)} /></label>
            </div>
            <details open={editing ? true : undefined} className="rounded-xl border px-3">
              <summary className="min-h-12 cursor-pointer py-3 font-semibold">More details</summary>
              <div className="grid gap-3 pb-3 sm:grid-cols-2">
                <label className="font-medium">Phone<Input type="tel" className={inputClass} value={form.phone} onChange={event => change("phone", event.target.value)} /></label>
                <label className="font-medium">Email<Input type="email" className={inputClass} value={form.email} onChange={event => change("email", event.target.value)} /></label>
                <label className="font-medium">Side<select className={selectClass} value={form.side} onChange={event => change("side", event.target.value)}>
                  {Object.entries(sideLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                <label className="font-medium">RSVP<select className={selectClass} value={form.rsvpStatus} onChange={event => change("rsvpStatus", event.target.value)}>
                  {RSVP_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select></label>
                <label className="font-medium">Dietary restriction<select className={selectClass} value={form.dietaryRestriction} onChange={event => change("dietaryRestriction", event.target.value)}>
                  <option value="">None</option>
                  {Object.entries(dietaryOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                <label className="font-medium">Dietary notes<Input className={inputClass} value={form.dietaryNotes} onChange={event => change("dietaryNotes", event.target.value)} /></label>
                <label className="font-medium sm:col-span-2">Address<Input className={inputClass} value={form.address} onChange={event => change("address", event.target.value)} /></label>
                <label className="font-medium sm:col-span-2">Notes<Textarea className="mt-1 text-base" value={form.notes} onChange={event => change("notes", event.target.value)} /></label>
                <label className="flex min-h-12 items-center gap-2 font-medium sm:col-span-2"><input type="checkbox" checked={form.isChild} onChange={event => change("isChild", event.target.checked)} />This guest is a child</label>
              </div>
            </details>
            {formError && <p role="alert" className="text-base text-destructive">{formError}</p>}
            <Button type="submit" size="touch" variant="action" className="w-full" disabled={busy}>{busy ? "Saving…" : "Save guest"}</Button>
          </form>
        </SheetContent>
      </Dialog>
      <Dialog open={!!removing} onOpenChange={open => { if (!open && !busy) setRemoving(null) }}>
        <SheetContent>
          <DialogHeader>
            <DialogTitle>Remove guest?</DialogTitle>
            <DialogDescription>{removing && fullName(removing)} will be removed from this event.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <Button size="touch" variant="outline" disabled={busy} onClick={() => setRemoving(null)}>Cancel</Button>
            <Button size="touch" variant="destructive" disabled={busy} onClick={remove}>Remove</Button>
          </div>
        </SheetContent>
      </Dialog>
    </section>
  )
}
