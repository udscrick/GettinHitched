import { Prisma } from "@prisma/client"
import { cache } from "react"
import { RSVP_OPTIONS, type EventDetails, type EventOverview } from "@gettinhitched/types"
import { db } from "@/lib/db"

export const getEventMember = cache((eventId: string, userId: string) =>
  db.weddingMember.findFirst({
    where: { userId, wedding: { events: { some: { id: eventId } } } },
    select: { role: true, weddingId: true, wedding: { select: { currency: true, partnerOneName: true, partnerTwoName: true } } },
  })
)

const invitedStatuses = ["SENT", "DELIVERED", "OPENED"]
const repliedStatuses = [...RSVP_OPTIONS.filter(option => option.value !== "PENDING").map(option => option.value), "CONFIRMED"]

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
  const sentManually = Boolean(guest.invitationSentAt) || invitedStatuses.includes(guest.invitationStatus)
  return {
    inviteSent: sentInBatch || sentManually,
    inviteSource: sentInBatch ? "batch" as const : sentManually ? "manual" as const : "none" as const,
  }
}

export async function getEventOverview(id: string, userId: string) {
  // Count in PostgreSQL so the event screen never transfers guest rows just to count them.
  const [row] = await db.$queryRaw<(EventOverview & Omit<EventDetails, "date"> & { date: Date | null; role: string })[]>`
    SELECT event."id", event."name", event."type", event."date", event."startTime", event."endTime",
      event."location", event."description", member."role",
      totals."guestCount", totals."invitedCount", totals."repliedCount",
      (SELECT COUNT(*)::int FROM "Expense" WHERE "eventId" = event."id") AS "expenseCount",
      (SELECT COUNT(*)::int FROM "Vendor" WHERE "eventId" = event."id") AS "vendorCount",
      (SELECT COUNT(*)::int FROM "Task" WHERE "eventId" = event."id") AS "taskCount",
      (SELECT COUNT(*)::int FROM "Venue" WHERE "eventId" = event."id") AS "venueCount"
    FROM "Event" event
    JOIN "WeddingMember" member
      ON member."weddingId" = event."weddingId" AND member."userId" = ${userId}
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS "guestCount",
        (COUNT(*) FILTER (WHERE guest."invitationSentAt" IS NOT NULL
          OR guest."invitationStatus" IN (${Prisma.join(invitedStatuses)})
          OR EXISTS (
            SELECT 1 FROM "Invitation" invite
            JOIN "InvitationBatch" batch ON batch."id" = invite."batchId"
            WHERE invite."guestId" = guest."id" AND invite."sentAt" IS NOT NULL
              AND batch."eventId" = event."id" AND batch."type" <> 'SAVE_THE_DATE'
          )
        ))::int AS "invitedCount",
        (COUNT(*) FILTER (WHERE guest."rsvpStatus" IN (${Prisma.join(repliedStatuses)})))::int AS "repliedCount"
      FROM "Guest" guest
      WHERE guest."eventId" = event."id"
    ) totals
    WHERE event."id" = ${id}
  `
  if (!row) return null
  const { id: eventId, name, type, date, startTime, endTime, location, description, role, ...counts } = row
  return {
    role,
    overview: { name, ...counts },
    details: { id: eventId, name, type, date: date?.toISOString() ?? null, startTime, endTime, location, description },
  }
}
