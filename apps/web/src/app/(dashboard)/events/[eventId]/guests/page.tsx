import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { GuestsClient } from "@/app/(dashboard)/guests/GuestsClient"
import { getEventMember, guestInviteFields, guestInviteState } from "@/lib/event-overview"
import { GUEST_LIST_FILTERS } from "@gettinhitched/types"

export default async function EventGuestsPage({ params, searchParams }: {
  params: { eventId: string }
  searchParams: { add?: string; filter?: string; edit?: string }
}) {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const userId = session.user.id
  const [member, guests] = await Promise.all([
    getEventMember(params.eventId, userId),
    db.guest.findMany({
      where: { eventId: params.eventId, event: { wedding: { members: { some: { userId } } } } },
      select: {
        id: true, eventId: true, firstName: true, lastName: true, email: true, phone: true, side: true,
        rsvpStatus: true, dietaryRestriction: true, dietaryNotes: true, isChild: true, notes: true, address: true,
        relationship: true, arrivalDate: true, arrivalTime: true, arrivalMode: true, arrivalDetails: true,
        departureDate: true, departureTime: true, departureMode: true, departureDetails: true, needsPickup: true,
        hotelName: true, roomNumber: true, hotelCheckIn: true, hotelCheckOut: true, roomSharedWith: true,
        table: { select: { name: true } }, ...guestInviteFields,
      },
      // id breaks ties: bulk-added guests share one createdAt, and unordered ties reshuffle after updates.
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    }),
  ])
  if (!member) notFound()

  const filter = GUEST_LIST_FILTERS.find(option => option.value === searchParams.filter)?.value ?? "all"

  return (
    <GuestsClient
      key={`${params.eventId}:${searchParams.add ?? ""}:${searchParams.edit ?? ""}:${filter}`}
      eventId={params.eventId}
      guests={guests.map(({ invitations, ...guest }) => ({ ...guest, ...guestInviteState({ ...guest, invitations }) }))}
      role={member.role}
      startAdding={searchParams.add === "1"}
      startEditId={searchParams.edit ?? null}
      startFilter={filter}
    />
  )
}
