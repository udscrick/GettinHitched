import { NextResponse } from "next/server"
import { bulkAddGuestNames } from "@/actions/guests"

export async function POST(request: Request, { params }: { params: { eventId: string } }) {
  const body = await request.json().catch(() => null)
  const result = await bulkAddGuestNames(params.eventId, body?.names, body?.side, body?.relationship)
  return NextResponse.json(result, { status: result.error ? 400 : 200 })
}
