import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getEventOverview } from "@/lib/event-overview"

export async function GET(_request: Request, { params }: { params: { eventId: string } }) {
  const session = await auth()
  if (!session?.user.id) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  const overview = await getEventOverview(params.eventId, session.user.id)
  if (!overview) return NextResponse.json({ error: "Event not found." }, { status: 404 })
  return NextResponse.json({ overview })
}
