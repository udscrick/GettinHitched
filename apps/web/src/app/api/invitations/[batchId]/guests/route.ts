import { NextResponse } from "next/server"
import { addGuestsToBatch } from "@/actions/invitations"

export async function POST(request: Request, { params }: { params: { batchId: string } }) {
  const { guestIds } = await request.json()
  if (!Array.isArray(guestIds) || guestIds.length === 0 || guestIds.some(id => typeof id !== "string")) {
    return NextResponse.json({ error: "Choose at least one guest." }, { status: 400 })
  }
  try {
    return NextResponse.json({ batch: await addGuestsToBatch(params.batchId, guestIds) })
  } catch (error) {
    if (error instanceof Error && error.message === "Invitation batch not found.") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (error instanceof Error && error.message === "Choose guests from this event.") {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    throw error
  }
}
