import { hasRsvpReply, type EventOverview } from "@gettinhitched/types"
import { db } from "@/lib/db"

export function getEventMember(eventId: string, userId: string) {
  return db.weddingMember.findFirst({
    where: { userId, wedding: { events: { some: { id: eventId } } } },
    include: { wedding: { select: { currency: true } } },
  })
}

export const guestInviteFields = {
  invitationSentAt: true,
  invitationStatus: true,
  invitations: {
    where: { sentAt: { not: null }, batch: { type: { not: "SAVE_THE_DATE" } } },
    select: { id: true, batch: { select: { eventId: true } } },
  },
} as const

export function guestInviteState(guest: {
  eventId: string
  invitationSentAt: Date | null
  invitationStatus: string
  invitations: { batch: { eventId: string } }[]
}) {
  const sentInBatch = guest.invitations.some(invitation => invitation.batch.eventId === guest.eventId)
  const sentManually = Boolean(guest.invitationSentAt) || ["SENT", "DELIVERED", "OPENED"].includes(guest.invitationStatus)
  return {
    inviteSent: sentInBatch || sentManually,
    inviteSource: sentInBatch ? "batch" as const : sentManually ? "manual" as const : "none" as const,
  }
}

export async function getEventOverview(id: string, userId: string): Promise<EventOverview | null> {
  const event = await db.event.findFirst({
    where: { id, wedding: { members: { some: { userId } } } },
    select: {
      name: true,
      _count: { select: { expenses: true, vendors: true, tasks: true, venues: true } },
      guests: { select: { id: true, eventId: true, rsvpStatus: true, ...guestInviteFields } },
    },
  })
  if (!event) return null

  return {
    name: event.name,
    guestCount: event.guests.length,
    invitedCount: event.guests.filter(guest => guestInviteState(guest).inviteSent).length,
    repliedCount: event.guests.filter(guest => hasRsvpReply(guest.rsvpStatus)).length,
    expenseCount: event._count.expenses,
    vendorCount: event._count.vendors,
    taskCount: event._count.tasks,
    venueCount: event._count.venues,
  }
}
