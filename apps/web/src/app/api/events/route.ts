import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { createEvent, updateEvent, deleteEvent } from "@/actions/events"

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const member = await db.weddingMember.findFirst({ where: { userId: session.user.id }, orderBy: { joinedAt: "asc" } })
    if (!member) return NextResponse.json({ events: [] })

    const events = await db.event.findMany({
      where: { weddingId: member.weddingId },
      include: {
        _count: { select: { guests: true, tasks: true, vendors: true, expenses: true } },
      },
      orderBy: { sortOrder: "asc" },
    })

    return NextResponse.json({ events })
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user.id) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  const member = await db.weddingMember.findFirst({ where: { userId: session.user.id }, orderBy: { joinedAt: "asc" } })
  if (!member || member.role === "VIEWER") return NextResponse.json({ error: "You do not have permission to edit events." }, { status: 403 })

  const body = await req.json()
  const result = await createEvent(member.weddingId, {
    name: body.name,
    type: body.type ?? "CUSTOM",
    date: body.date || undefined,
    location: body.location,
    description: body.description,
    startTime: body.startTime,
    endTime: body.endTime,
  })
  return NextResponse.json(result, { status: result.error ? 400 : 200 })
}

export async function PATCH(req: Request) {
  const { id, name, type, date, location, description, startTime, endTime } = await req.json()
  if (typeof id !== "string" || !id) return NextResponse.json({ error: "Choose an event." }, { status: 400 })
  const result = await updateEvent(id, { name, type, date, location, description, startTime, endTime })
  return NextResponse.json(result, { status: result.error ? 400 : 200 })
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Choose an event." }, { status: 400 })
  const result = await deleteEvent(id)
  return NextResponse.json(result, { status: result.error ? 403 : 200 })
}
