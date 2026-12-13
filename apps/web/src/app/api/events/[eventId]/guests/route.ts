import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { getEventMember, guestInviteFields, guestInviteState } from "@/lib/event-overview"
import { createGuest, deleteGuest, updateGuest, setGuestInviteSent } from "@/actions/guests"

type RouteContext = { params: { eventId: string } }

function resultResponse<T extends { error?: string }>(result: T) {
  return NextResponse.json(result, { status: result.error ? 400 : 200 })
}

export async function GET(_request: Request, { params }: RouteContext) {
  const session = await auth()
  if (!session?.user.id) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  const member = await getEventMember(params.eventId, session.user.id)
  if (!member) return NextResponse.json({ error: "Event not found." }, { status: 404 })

  const guests = await db.guest.findMany({
    where: { eventId: params.eventId },
    include: { table: { select: { id: true, name: true } }, invitations: guestInviteFields.invitations },
    // id breaks ties: bulk-added guests share one createdAt, and unordered ties reshuffle after updates.
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  })
  return NextResponse.json({ guests: guests.map(({ invitations, ...guest }) => ({
    ...guest, ...guestInviteState({ ...guest, invitations }),
  })) })
}

export async function POST(request: Request, { params }: RouteContext) {
  const result = await createGuest(params.eventId, await request.json())
  return resultResponse(result.guest ? { ...result, guest: { ...result.guest, inviteSent: false, inviteSource: "none" } } : result)
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { id, inviteSent, ...data } = await request.json()
  if (typeof id !== "string" || !id) return NextResponse.json({ error: "Choose a guest." }, { status: 400 })
  const result = inviteSent === undefined
    ? await updateGuest(id, params.eventId, data)
    : await setGuestInviteSent(id, params.eventId, inviteSent)
  if (!result.guest) return resultResponse(result)
  const trackedGuest = await db.guest.findUnique({
    where: { id, eventId: params.eventId },
    select: { eventId: true, ...guestInviteFields },
  })
  return NextResponse.json({ ...result, guest: { ...result.guest, ...(trackedGuest ? guestInviteState(trackedGuest) : { inviteSent: false, inviteSource: "none" }) } })
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const id = new URL(request.url).searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Choose a guest." }, { status: 400 })
  return resultResponse(await deleteGuest(id, params.eventId))
}
