import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getWeddingTravel } from "@/lib/wedding-travel"

export async function GET() {
  const session = await auth()
  if (!session?.user.id) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  const travel = await getWeddingTravel(session.user.id)
  if (!travel) return NextResponse.json({ error: "Wedding not found." }, { status: 404 })
  return NextResponse.json(travel)
}
