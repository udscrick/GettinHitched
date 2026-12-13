"use client"

import { useMemo, useState } from "react"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { BedDouble, Car, Plane, PlaneLanding, PlaneTakeoff } from "lucide-react"
import { buildTravelPlan, formatTravelDate, formatTravelTime, travelModeLabel, type TravelDay, type WeddingTravel } from "@gettinhitched/types"

const selectClass = "min-h-12 w-full rounded-md border border-input bg-background px-2 text-base sm:w-72"

function EventChip({ name }: { name: string | null }) {
  return name ? <span className="rounded-lg bg-[#e6e8f4] px-2 py-0.5 text-sm font-semibold text-[#3e4376]">{name}</span> : null
}

export function TravelClient({ data }: { data: WeddingTravel }) {
  const [eventId, setEventId] = useState("")
  const canEdit = data.role !== "VIEWER"
  const guests = useMemo(() => eventId ? data.guests.filter(guest => guest.eventId === eventId) : data.guests, [data.guests, eventId])
  const plan = useMemo(() => buildTravelPlan(guests), [guests])
  const { totals } = plan
  // Name the event on each row whenever more than one event is in view.
  const showEvent = !eventId && data.events.length > 1
  const edit = (id: string, guestEventId: string | null) => guestEventId ? `/events/${guestEventId}/guests?edit=${id}` : null

  const person = (name: string, id: string, guestEventId: string | null) => {
    const href = canEdit ? edit(id, guestEventId) : null
    return href ? <Link href={href} className="underline-offset-2 hover:underline">{name}</Link> : name
  }

  const tiles = [
    { label: "Arriving", value: totals.arriving, icon: PlaneLanding },
    { label: "Departing", value: totals.departing, icon: PlaneTakeoff },
    { label: "Need pickup", value: totals.pickups, icon: Car },
    { label: "Staying in hotel", value: totals.staying, icon: BedDouble },
  ]

  const days = (list: TravelDay[]) => (
    <div className="space-y-3">
      {list.map(day => (
        <section key={day.date || "unset"} className="rounded-2xl border bg-card p-4">
          <h3 className="text-lg font-bold">{day.label} <span className="text-base font-normal text-muted-foreground">· {day.entries.length} {day.entries.length === 1 ? "guest" : "guests"}</span></h3>
          <ul className="mt-2 divide-y">
            {day.entries.map(entry => {
              const how = [travelModeLabel(entry.mode), entry.details].filter(Boolean).join(" · ")
              return (
                <li key={`${entry.guestId}-${entry.time ?? ""}`} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                  <span className="w-20 shrink-0 text-base font-bold tabular-nums">{formatTravelTime(entry.time) ?? "Time not set"}</span>
                  <span className="min-w-0 flex-1 break-words text-base font-semibold">{person(entry.name, entry.guestId, entry.eventId)}</span>
                  {showEvent && <EventChip name={entry.eventName} />}
                  {how && <span className="break-words text-base text-muted-foreground">{how}</span>}
                  {entry.needsPickup && <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-sm font-semibold text-amber-950"><Car className="size-4" aria-hidden="true" />Pickup needed</span>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )

  return (
    <section aria-labelledby="travel-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="travel-heading" className="text-2xl font-bold">Travel plans</h1>
          <p className="text-base text-muted-foreground">{totals.planned} of {totals.guests} guests have travel or hotel details</p>
        </div>
        {data.events.length > 1 && (
          <label className="font-semibold">Event
            <select className={`${selectClass} mt-1 block`} value={eventId} onChange={event => setEventId(event.target.value)}>
              <option value="">All events</option>
              {data.events.map(event => <option key={event.id} value={event.id}>{event.name}</option>)}
            </select>
          </label>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border bg-card p-3.5">
            <Icon className="size-5 text-[#2f5575]" aria-hidden="true" />
            <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
            <p className="text-base text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      {totals.planned === 0 && (
        <div className="rounded-2xl border border-dashed bg-card p-6 text-center">
          <Plane className="mx-auto mb-2 size-7 text-[#2f5575]" aria-hidden="true" />
          <p className="text-lg font-bold">No travel details yet</p>
          <p className="mt-1 text-base text-muted-foreground">{canEdit ? "Open a guest in any event and fill in Travel & stay to see arrivals, departures and hotel rooms here." : "Arrivals, departures and hotel rooms will appear here once they are added."}</p>
        </div>
      )}

      {plan.arrivals.length > 0 && <div className="space-y-2"><h2 className="flex items-center gap-2 text-xl font-bold"><PlaneLanding className="size-5" aria-hidden="true" />Arrivals</h2>{days(plan.arrivals)}</div>}
      {plan.departures.length > 0 && <div className="space-y-2"><h2 className="flex items-center gap-2 text-xl font-bold"><PlaneTakeoff className="size-5" aria-hidden="true" />Departures</h2>{days(plan.departures)}</div>}

      {plan.hotels.length > 0 && (
        <div className="space-y-2">
          <h2 className="flex items-center gap-2 text-xl font-bold"><BedDouble className="size-5" aria-hidden="true" />Hotel stays</h2>
          {plan.hotels.map(hotel => (
            <section key={hotel.hotelName} className="rounded-2xl border bg-card p-4">
              <h3 className="text-lg font-bold">{hotel.hotelName} <span className="text-base font-normal text-muted-foreground">· {hotel.stays.length} {hotel.stays.length === 1 ? "guest" : "guests"}</span></h3>
              <ul className="mt-2 divide-y">
                {hotel.stays.map(stay => (
                  <li key={stay.guestId} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2.5">
                    <span className="w-24 shrink-0 text-base font-bold">{stay.room ? `Room ${stay.room}` : "Room not set"}</span>
                    <span className="min-w-0 flex-1 break-words text-base font-semibold">{person(stay.name, stay.guestId, stay.eventId)}</span>
                    {showEvent && <EventChip name={stay.eventName} />}
                    <span className="text-base text-muted-foreground">
                      {[stay.checkIn && `In ${formatTravelDate(stay.checkIn)}`, stay.checkOut && `Out ${formatTravelDate(stay.checkOut)}`].filter(Boolean).join(" → ") || "Dates not set"}
                    </span>
                    {stay.sharedWith && <span className="text-base text-muted-foreground">Sharing with {stay.sharedWith}</span>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {plan.notPlanned.length > 0 && totals.planned > 0 && (
        <details className="rounded-2xl border bg-card px-4">
          <summary className="min-h-12 cursor-pointer py-3 text-lg font-bold">No details yet ({plan.notPlanned.length})</summary>
          <ul className="grid gap-x-6 pb-3 sm:grid-cols-2">
            {plan.notPlanned.map(guest => (
              <li key={guest.guestId} className="flex flex-wrap items-baseline gap-2 py-1.5 text-base">
                {person(guest.name, guest.guestId, guest.eventId)}
                {showEvent && <EventChip name={guest.eventName} />}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
