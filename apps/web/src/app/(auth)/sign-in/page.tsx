import { Suspense } from "react"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { isRegistrationOpen } from "@/lib/registration"
import { SignInForm } from "./SignInForm"

export default async function SignInPage() {
  const session = await auth()
  if (session?.user.id) redirect("/events")
  return (
    <Suspense fallback={<p>Loading sign-in…</p>}>
      <SignInForm registrationOpen={isRegistrationOpen()} />
    </Suspense>
  )
}
