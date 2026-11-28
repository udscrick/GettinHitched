import { redirect } from "next/navigation"
import { isRegistrationOpen } from "@/lib/registration"

export const dynamic = "force-dynamic"

export default function SignUpLayout({ children }: { children: React.ReactNode }) {
  if (!isRegistrationOpen()) redirect("/sign-in")
  return children
}
