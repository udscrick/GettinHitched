import { NextResponse } from "next/server"
import { encodeMobileSession } from "@/lib/mobile-session"
import { authenticateFamilyAccess } from "@/lib/family-access"
import { authenticateAccessCode } from "@/lib/access-code"
import bcrypt from "bcryptjs"
import { db } from "@/lib/db"

export async function POST(req: Request) {
  try {
    const { email, password, code, name, phone } = await req.json()
    if (phone !== undefined) {
      const result = await authenticateFamilyAccess(phone, code, name)
      if (result.status === "name-required") return NextResponse.json({ needsName: true })
      if (result.status === "invalid") return NextResponse.json({ error: "Check your mobile number and family code." }, { status: 401 })
      return NextResponse.json({ token: await encodeMobileSession(result.user) })
    }
    if (code !== undefined) {
      const user = await authenticateAccessCode(name, code)
      if (!user) return NextResponse.json({ error: "Check your name and access code." }, { status: 401 })
      return NextResponse.json({ token: await encodeMobileSession(user) })
    }
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 })
    }

    const user = await db.user.findUnique({ where: { email } })
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const valid = await bcrypt.compare(password as string, user.passwordHash)
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const token = await encodeMobileSession(user)

    return NextResponse.json({ token })
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
