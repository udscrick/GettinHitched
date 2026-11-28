import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { BudgetClient } from "@/app/(dashboard)/budget/BudgetClient"
import { getEventMember } from "@/lib/event-overview"

export default async function EventBudgetPage({ params, searchParams }: {
  params: { eventId: string }
  searchParams: { add?: string }
}) {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const member = await getEventMember(params.eventId, session.user.id)
  if (!member) notFound()

  const [event, categories] = await Promise.all([
    db.event.findUnique({
      where: { id: params.eventId },
      select: {
        eventBudget: true,
        expenses: { include: { category: true, vendor: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    }),
    db.expenseCategory.findMany({ where: { weddingId: member.weddingId }, orderBy: { sortOrder: "asc" } }),
  ])
  if (!event) notFound()

  return (
    <BudgetClient
      key={`${params.eventId}:${searchParams.add ?? ""}`}
      eventId={params.eventId}
      currency={member.wedding.currency}
      budget={event.eventBudget}
      categories={categories}
      expenses={event.expenses}
      role={member.role}
      startAdding={searchParams.add === "1"}
    />
  )
}
