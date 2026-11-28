import type { WeddingExpenses } from "@gettinhitched/types"
import { db } from "@/lib/db"

export async function getWeddingExpenses(userId: string): Promise<WeddingExpenses | null> {
  const member = await db.weddingMember.findFirst({
    where: { userId },
    orderBy: { joinedAt: "asc" },
    select: { weddingId: true, role: true, wedding: { select: { currency: true } } },
  })
  if (!member) return null

  const [events, expenses] = await Promise.all([
    db.event.findMany({
      where: { weddingId: member.weddingId },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    db.expense.findMany({
      where: { event: { weddingId: member.weddingId } },
      orderBy: [{ expenseDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, title: true, amount: true, currency: true, paidBy: true, paymentStatus: true, eventId: true,
        expenseDate: true, createdAt: true, event: { select: { name: true } }, category: { select: { name: true } },
      },
    }),
  ])

  return {
    currency: member.wedding.currency,
    role: member.role,
    events,
    expenses: expenses.map(({ event, category, expenseDate, createdAt, ...expense }) => ({
      ...expense,
      eventName: event.name,
      category: category?.name ?? null,
      date: (expenseDate ?? createdAt).toISOString(),
    })),
  }
}
