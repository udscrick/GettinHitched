import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { getWeddingTravel } from "@/lib/wedding-travel"
import { TravelClient } from "./TravelClient"

export default async function TravelPage() {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const data = await getWeddingTravel(session.user.id)
  if (!data) redirect("/onboarding")

  return <TravelClient data={data} />
}
