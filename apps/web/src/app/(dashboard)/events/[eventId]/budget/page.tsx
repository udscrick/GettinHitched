import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { BudgetClient } from "@/app/(dashboard)/budget/BudgetClient"
import { getEventMember } from "@/lib/event-overview"
import { expenseFamilyLabels } from "@gettinhitched/types"

export default async function EventBudgetPage({ params, searchParams }: {
  params: { eventId: string }
  searchParams: { add?: string; edit?: string }
}) {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const userId = session.user.id
  const weddingScope = { members: { some: { userId } } }
  const [member, event, categories] = await Promise.all([
    getEventMember(params.eventId, userId),
    db.event.findUnique({
      where: { id: params.eventId, wedding: weddingScope },
      select: {
        eventBudget: true,
        expenses: { include: { category: true, vendor: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    }),
    db.expenseCategory.findMany({
      where: { wedding: { ...weddingScope, events: { some: { id: params.eventId } } } },
      orderBy: { sortOrder: "asc" },
    }),
  ])
  if (!member || !event) notFound()

  return (
    <BudgetClient
      key={`${params.eventId}:${searchParams.add ?? ""}:${searchParams.edit ?? ""}`}
      eventId={params.eventId}
      currency={member.wedding.currency}
      budget={event.eventBudget}
      categories={categories}
      expenses={event.expenses}
      role={member.role}
      startAdding={searchParams.add === "1"}
      editExpenseId={searchParams.edit}
      families={expenseFamilyLabels(member.wedding.partnerOneName, member.wedding.partnerTwoName)}
    />
  )
}
