import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { getWeddingExpenses } from "@/lib/wedding-expenses"
import { AllExpensesClient } from "./AllExpensesClient"

export default async function AllExpensesPage() {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const data = await getWeddingExpenses(session.user.id)
  if (!data) redirect("/onboarding")

  return <AllExpensesClient data={data} />
}
