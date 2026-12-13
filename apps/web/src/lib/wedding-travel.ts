import type { WeddingTravel } from "@gettinhitched/types"
import { db } from "@/lib/db"
import { getWeddingWorkspace } from "@/lib/wedding-workspace"

/** Every guest across all events of the signed-in user's wedding, with travel and hotel details. */
export async function getWeddingTravel(userId: string): Promise<WeddingTravel | null> {
  const member = await getWeddingWorkspace(userId)
  if (!member) return null

  const [events, guests] = await Promise.all([
    db.event.findMany({
      where: { weddingId: member.weddingId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    db.guest.findMany({
      where: { event: { weddingId: member.weddingId } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      select: {
        id: true, eventId: true, firstName: true, lastName: true, relationship: true,
        arrivalDate: true, arrivalTime: true, arrivalMode: true, arrivalDetails: true,
        departureDate: true, departureTime: true, departureMode: true, departureDetails: true, needsPickup: true,
        hotelName: true, roomNumber: true, hotelCheckIn: true, hotelCheckOut: true, roomSharedWith: true,
        event: { select: { name: true } },
      },
    }),
  ])

  return {
    role: member.role,
    events,
    guests: guests.map(({ event, ...guest }) => ({ ...guest, eventName: event.name })),
  }
}
