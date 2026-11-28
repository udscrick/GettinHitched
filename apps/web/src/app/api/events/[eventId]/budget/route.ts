import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { getEventMember } from "@/lib/event-overview"
import { createExpense, updateExpense, deleteExpense, createCategory, updateCategory, deleteCategory } from "@/actions/budget"

type RouteContext = { params: { eventId: string } }

async function getAccess(eventId: string) {
  const session = await auth()
  return session?.user.id ? getEventMember(eventId, session.user.id) : null
}

function resultResponse(result: { error?: string }) {
  return NextResponse.json(result, { status: result.error ? 400 : 200 })
}

export async function GET(_request: Request, { params }: RouteContext) {
  const member = await getAccess(params.eventId)
  if (!member) return NextResponse.json({ error: "Event not found." }, { status: 404 })

  const [categories, expenses] = await Promise.all([
    db.expenseCategory.findMany({ where: { weddingId: member.weddingId }, orderBy: { sortOrder: "asc" } }),
    db.expense.findMany({
      where: { eventId: params.eventId },
      include: { category: true, vendor: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ])
  return NextResponse.json({ categories, expenses })
}

export async function POST(request: Request, { params }: RouteContext) {
  const body = await request.json()
  return resultResponse(body.type === "category"
    ? await createCategory(params.eventId, body)
    : await createExpense(params.eventId, { ...body, amount: body.amount ?? body.totalAmount }))
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { id, type, ...data } = await request.json()
  if (typeof id !== "string" || !id) return NextResponse.json({ error: "Choose an expense or category." }, { status: 400 })
  return resultResponse(type === "category"
    ? await updateCategory(id, params.eventId, data)
    : await updateExpense(id, params.eventId, { ...data, amount: data.amount ?? data.totalAmount }))
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Choose an expense or category." }, { status: 400 })
  return resultResponse(searchParams.get("type") === "category"
    ? await deleteCategory(id, params.eventId)
    : await deleteExpense(id, params.eventId))
}
