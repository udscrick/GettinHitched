import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getWeddingExpenses } from "@/lib/wedding-expenses"

export async function GET() {
  const session = await auth()
  if (!session?.user.id) return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  const expenses = await getWeddingExpenses(session.user.id)
  if (!expenses) return NextResponse.json({ error: "Wedding not found." }, { status: 404 })
  return NextResponse.json(expenses)
}
