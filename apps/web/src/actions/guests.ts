"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { getEventMember } from "@/lib/event-overview"
import { Prisma } from "@prisma/client"
import { guestSchema } from "@/lib/validations/guest"

async function getEventAccess(eventId: string) {
  const session = await auth()
  if (!session?.user.id) return null
  return getEventMember(eventId, session.user.id)
}

function refreshGuests(eventId: string) {
  revalidatePath(`/events/${eventId}`)
  revalidatePath(`/events/${eventId}/guests`)
  revalidatePath("/activity")
}

async function guestLinksValid(eventId: string, data: { groupId?: string | null; tableId?: string | null }) {
  const [group, table] = await Promise.all([
    data.groupId ? db.guestGroup.findUnique({ where: { id: data.groupId, eventId }, select: { id: true } }) : true,
    data.tableId ? db.table.findUnique({ where: { id: data.tableId, eventId }, select: { id: true } }) : true,
  ])
  return Boolean(group && table)
}

export async function createGuest(eventId: string, data: unknown) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "You do not have permission to edit this event." }

  const parsed = guestSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.errors[0].message }
  if (!await guestLinksValid(eventId, parsed.data)) return { error: "Choose a group or table for this event." }

  const guest = await db.guest.create({
    data: {
      eventId,
      ...parsed.data,
      rsvpRespondedAt: parsed.data.rsvpStatus === "PENDING" ? null : new Date(),
    },
  })
  refreshGuests(eventId)
  return { success: true, guest }
}

export async function updateGuest(guestId: string, eventId: string, data: unknown) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "You do not have permission to edit this event." }

  const parsed = guestSchema.partial().safeParse(data)
  if (!parsed.success) return { error: parsed.error.errors[0].message }
  if (!await guestLinksValid(eventId, parsed.data)) return { error: "Choose a group or table for this event." }

  try {
    const guest = await db.guest.update({
      where: { id: guestId, eventId },
      data: {
        ...parsed.data,
        ...(parsed.data.rsvpStatus !== undefined && {
          rsvpRespondedAt: parsed.data.rsvpStatus === "PENDING" ? null : new Date(),
        }),
      },
    })
    refreshGuests(eventId)
    return { success: true, guest }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { error: "Guest not found." }
    throw error
  }
}

export async function deleteGuest(guestId: string, eventId: string) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "You do not have permission to edit this event." }

  try {
    await db.guest.delete({ where: { id: guestId, eventId } })
    refreshGuests(eventId)
    return { success: true }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { error: "Guest not found." }
    throw error
  }
}

export async function updateGuestRSVP(guestId: string, eventId: string, status: string) {
  return updateGuest(guestId, eventId, { rsvpStatus: status })
}

export async function setGuestInviteSent(guestId: string, eventId: string, sent: boolean) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "You do not have permission to edit this event." }
  if (typeof sent !== "boolean") return { error: "Choose the invitation status." }

  try {
    const guest = await db.guest.update({
      where: { id: guestId, eventId },
      data: { invitationStatus: sent ? "SENT" : "NOT_SENT", invitationSentAt: sent ? new Date() : null },
    })
    refreshGuests(eventId)
    return { success: true, guest }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { error: "Guest not found." }
    throw error
  }
}

export async function assignGuestToTable(guestId: string, tableId: string | null, eventId: string) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "Unauthorized" }

  await db.guest.update({
    where: { id: guestId, eventId },
    data: { tableId },
  })
  revalidatePath(`/events/${eventId}/guests/seating`)
  return { success: true }
}

export async function createTable(eventId: string, data: { name: string; capacity: number; shape?: string }) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "Unauthorized" }

  const table = await db.table.create({
    data: { eventId, ...data },
  })
  revalidatePath(`/events/${eventId}/guests/seating`)
  return { success: true, table }
}

export async function deleteTable(tableId: string, eventId: string) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "Unauthorized" }

  await db.guest.updateMany({ where: { tableId, eventId }, data: { tableId: null } })
  await db.table.delete({ where: { id: tableId, eventId } })
  revalidatePath(`/events/${eventId}/guests/seating`)
  return { success: true }
}

export async function bulkCreateGuests(eventId: string, guests: unknown[]) {
  const member = await getEventAccess(eventId)
  if (!member || member.role === "VIEWER") return { error: "Unauthorized" }

  let created = 0
  const errors: string[] = []

  for (const g of guests) {
    const parsed = guestSchema.safeParse(g)
    if (!parsed.success) {
      errors.push(parsed.error.errors[0].message)
      continue
    }
    await db.guest.create({ data: { eventId, ...parsed.data } })
    created++
  }

  refreshGuests(eventId)
  return { success: true, created, errors }
}
