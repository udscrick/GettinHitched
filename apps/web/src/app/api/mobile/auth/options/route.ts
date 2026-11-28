import { NextResponse } from "next/server"
import { isRegistrationOpen } from "@/lib/registration"

export const dynamic = "force-dynamic"

export function GET() {
  return NextResponse.json({ registrationOpen: isRegistrationOpen() })
}
