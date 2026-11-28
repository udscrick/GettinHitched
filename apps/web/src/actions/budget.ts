"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { revalidatePath } from "next/cache"
import { expenseSchema, categorySchema, type ExpenseInput } from "@/lib/validations/budget"
import { getEventMember } from "@/lib/event-overview"
import { Prisma } from "@prisma/client"

async function getEditor(eventId: string) {
  const session = await auth()
  if (!session?.user.id) return null
  const member = await getEventMember(eventId, session.user.id)
  return member?.role === "VIEWER" ? null : member
}

async function expenseLinksValid(eventId: string, weddingId: string, data: Partial<ExpenseInput>) {
  const [category, vendor] = await Promise.all([
    data.categoryId ? db.expenseCategory.findUnique({ where: { id: data.categoryId, weddingId }, select: { id: true } }) : true,
    data.vendorId ? db.vendor.findUnique({ where: { id: data.vendorId, eventId }, select: { id: true } }) : true,
  ])
  return Boolean(category && vendor)
}

function expenseData({ expenseDate, categoryId, vendorId, ...data }: Partial<ExpenseInput>) {
  return {
    ...data,
    ...(expenseDate !== undefined && { expenseDate: expenseDate ? new Date(expenseDate) : null }),
    ...(categoryId !== undefined && { categoryId: categoryId || null }),
    ...(vendorId !== undefined && { vendorId: vendorId || null }),
  }
}

function refreshExpenses(eventId: string) {
  revalidatePath(`/events/${eventId}`)
  revalidatePath(`/events/${eventId}/budget`)
  revalidatePath("/expenses")
  revalidatePath("/activity")
}

export async function createExpense(eventId: string, data: unknown) {
  const member = await getEditor(eventId)
  if (!member) return { error: "You do not have permission to edit this event." }

  const parsed = expenseSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.errors[0].message }
  if (!await expenseLinksValid(eventId, member.weddingId, parsed.data)) return { error: "Choose a category or vendor for this wedding." }

  const expense = await db.expense.create({
    data: {
      ...expenseData(parsed.data),
      eventId,
      title: parsed.data.title,
      amount: parsed.data.amount,
      currency: parsed.data.currency ?? member.wedding.currency,
    },
    include: { category: true, vendor: { select: { id: true, name: true } } },
  })

  refreshExpenses(eventId)
  return { success: true, expense }
}

export async function updateExpense(expenseId: string, eventId: string, data: unknown) {
  const member = await getEditor(eventId)
  if (!member) return { error: "You do not have permission to edit this event." }
  const parsed = expenseSchema.partial().safeParse(data)
  if (!parsed.success) return { error: parsed.error.errors[0].message }
  if (!await expenseLinksValid(eventId, member.weddingId, parsed.data)) return { error: "Choose a category or vendor for this wedding." }

  try {
    const expense = await db.expense.update({
      where: { id: expenseId, eventId },
      data: expenseData(parsed.data),
      include: { category: true, vendor: { select: { id: true, name: true } } },
    })
    refreshExpenses(eventId)
    return { success: true, expense }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { error: "Expense not found." }
    throw error
  }
}

export async function deleteExpense(expenseId: string, eventId: string) {
  if (!await getEditor(eventId)) return { error: "You do not have permission to edit this event." }
  try {
    await db.expense.delete({ where: { id: expenseId, eventId } })
    refreshExpenses(eventId)
    return { success: true }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return { error: "Expense not found." }
    throw error
  }
}

export async function createCategory(eventId: string, data: unknown) {
  const member = await getEditor(eventId)
  if (!member) return { error: "You do not have permission to edit this event." }
  const parsed = categorySchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.errors[0].message }

  const category = await db.expenseCategory.create({ data: { weddingId: member.weddingId, ...parsed.data } })
  refreshExpenses(eventId)
  return { success: true, category }
}

export async function updateCategory(categoryId: string, eventId: string, data: unknown) {
  const member = await getEditor(eventId)
  if (!member) return { error: "You do not have permission to edit this event." }
  const parsed = categorySchema.partial().safeParse(data)
  if (!parsed.success) return { error: parsed.error.errors[0].message }
  const category = await db.expenseCategory.update({ where: { id: categoryId, weddingId: member.weddingId }, data: parsed.data })
  refreshExpenses(eventId)
  return { success: true, category }
}

export async function deleteCategory(categoryId: string, eventId: string) {
  const member = await getEditor(eventId)
  if (!member) return { error: "You do not have permission to edit this event." }
  await db.expenseCategory.delete({ where: { id: categoryId, weddingId: member.weddingId } })
  refreshExpenses(eventId)
  return { success: true }
}
