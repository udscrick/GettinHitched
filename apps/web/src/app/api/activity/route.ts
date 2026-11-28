import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getWeddingActivity } from "@/lib/wedding-activity"

export async function GET() {
  const session = await auth()
  if (!session?.user.id) return NextResponse.json({ error: "Sign in to view activity." }, { status: 401 })
  const activity = await getWeddingActivity(session.user.id)
  return NextResponse.json({ activity: activity ?? [] })
}
