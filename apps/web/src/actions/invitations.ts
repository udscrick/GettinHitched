"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { auth } from "@/lib/auth"
import { getEventMember } from "@/lib/event-overview"

const batchDetails = {
  invitations: { include: { guest: { select: { id: true, firstName: true, lastName: true, email: true } } } },
} as const

async function getEditableBatch(batchId: string) {
  const session = await auth()
  if (!session?.user.id) return null
  return db.invitationBatch.findFirst({
    where: { id: batchId, event: { wedding: { members: { some: { userId: session.user.id, role: { not: "VIEWER" } } } } } },
  })
}

function refreshInvitations(eventId: string) {
  revalidatePath("/invitations")
  revalidatePath(`/events/${eventId}`)
  revalidatePath(`/events/${eventId}/guests`)
  revalidatePath("/activity")
}

export async function getInvitations(weddingId: string) {
  const session = await auth()
  if (!session?.user.id) return []
  return db.invitationBatch.findMany({
    where: { event: { weddingId, wedding: { members: { some: { userId: session.user.id } } } } },
    include: batchDetails,
    orderBy: { createdAt: "desc" },
  })
}

export async function createBatch(eventId: string, data: {
  name: string
  type?: string
  method?: string
  rsvpDeadline?: string
  notes?: string
}) {
  const session = await auth()
  if (!session?.user.id) return null
  const member = await getEventMember(eventId, session.user.id)
  if (!member || member.role === "VIEWER" || !data.name?.trim()) return null

  const batch = await db.invitationBatch.create({
    data: {
      eventId,
      name: data.name.trim(),
      type: data.type,
      method: data.method,
      notes: data.notes,
      rsvpDeadline: data.rsvpDeadline ? new Date(data.rsvpDeadline) : undefined,
    },
    include: batchDetails,
  })
  refreshInvitations(eventId)
  return batch
}

export async function addGuestsToBatch(batchId: string, guestIds: string[]) {
  const batch = await getEditableBatch(batchId)
  if (!batch) throw new Error("Invitation batch not found.")
  const ids = Array.from(new Set(guestIds))
  const guests = await db.guest.findMany({
    where: { id: { in: ids }, eventId: batch.eventId },
    select: { id: true },
  })
  if (ids.length !== guests.length) throw new Error("Choose guests from this event.")

  const existing = await db.invitation.findMany({
    where: { batchId, guestId: { in: ids } },
    select: { guestId: true },
  })
  const existingIds = new Set(existing.map(invitation => invitation.guestId))
  const updated = await db.invitationBatch.update({
    where: { id: batchId },
    data: {
      invitations: { createMany: { data: ids.filter(id => !existingIds.has(id)).map(guestId => ({ guestId })) } },
    },
    include: batchDetails,
  })
  refreshInvitations(batch.eventId)
  return updated
}

export async function removeGuestFromBatch(invitationId: string) {
  const invite = await db.invitation.findUnique({ where: { id: invitationId }, select: { batchId: true } })
  const batch = invite && await getEditableBatch(invite.batchId)
  if (!batch) throw new Error("Invitation batch not found.")
  await db.invitation.delete({ where: { id: invitationId, batchId: batch.id } })
  refreshInvitations(batch.eventId)
}

export async function markBatchSent(batchId: string) {
  const batch = await getEditableBatch(batchId)
  if (!batch) throw new Error("Invitation batch not found.")
  const now = new Date()
  const updated = await db.invitationBatch.update({
    where: { id: batchId },
    data: {
      sentAt: now,
      invitations: { updateMany: { where: { sentAt: null }, data: { sentAt: now, status: "SENT" } } },
    },
    include: batchDetails,
  })
  refreshInvitations(batch.eventId)
  return updated
}

export async function deleteBatch(batchId: string) {
  const batch = await getEditableBatch(batchId)
  if (!batch) throw new Error("Invitation batch not found.")
  await db.invitationBatch.delete({ where: { id: batchId } })
  refreshInvitations(batch.eventId)
}
