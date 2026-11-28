import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { createBatch } from "@/actions/invitations"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const member = await db.weddingMember.findFirst({
    where: { userId: session.user.id },
    orderBy: { invitedAt: "asc" },
  })
  if (!member) return NextResponse.json({ batches: [], guests: [] })

  const events = await db.event.findMany({
    where: { weddingId: member.weddingId },
    select: { id: true },
  })
  const eventIds = events.map(e => e.id)

  const [batches, guests] = await Promise.all([
    db.invitationBatch.findMany({
      where: { eventId: { in: eventIds } },
      include: {
        invitations: {
          include: {
            guest: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.guest.findMany({
      where: { eventId: { in: eventIds } },
      select: { id: true, firstName: true, lastName: true, email: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
  ])

  return NextResponse.json({ batches, guests })
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { eventId, name, type, method, rsvpDeadline, notes } = await req.json()
  if (!name?.trim()) return NextResponse.json({ error: "Name is required" }, { status: 400 })
  if (!eventId) return NextResponse.json({ error: "eventId is required" }, { status: 400 })

  const batch = await createBatch(eventId, { name, type, method, rsvpDeadline, notes })
  if (!batch) return NextResponse.json({ error: "Choose an editable event." }, { status: 403 })
  return NextResponse.json({ batch })
}
