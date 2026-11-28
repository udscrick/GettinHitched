import { randomUUID } from "node:crypto"
import { Prisma } from "@prisma/client"
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { getFamilyCode, issueFamilyAccessCode, revokeFamilyCode } from "@/lib/family-access"
import { generateAccessCode, hashAccessCode } from "@/lib/access-code"

async function getManager() {
  const session = await auth()
  if (!session?.user.id) return null
  const member = await db.weddingMember.findFirst({
    where: { userId: session.user.id },
    orderBy: { joinedAt: "asc" },
  })
  return member && ["OWNER", "ADMIN"].includes(member.role) ? member : null
}

function forbidden() {
  return NextResponse.json({ error: "Only wedding owners and admins can manage access codes." }, { status: 403 })
}

export async function GET() {
  const manager = await getManager()
  if (!manager) return forbidden()
  const codes = await db.accessCode.findMany({
    where: { weddingId: manager.weddingId, revokedAt: null, user: { weddingMembers: { some: { weddingId: manager.weddingId } } } },
    select: { id: true, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  })
  const familyCode = await getFamilyCode(manager.weddingId)
  return NextResponse.json({ codes: codes.map(({ id, user }) => ({ id, name: user.name })), familyCode })
}

export async function POST(request: Request) {
  const manager = await getManager()
  if (!manager) return forbidden()
  const body = await request.json().catch(() => null)
  if (body?.kind === "family") {
    const familyCode = await issueFamilyAccessCode(manager.weddingId)
    if (!familyCode) return NextResponse.json({ error: "This wedding already has an active family code." }, { status: 409 })
    return NextResponse.json(familyCode, { status: 201, headers: { "Cache-Control": "no-store" } })
  }
  const name = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : ""
  if (!name || name.length > 100) {
    return NextResponse.json({ error: "Enter the collaborator’s name (up to 100 characters)." }, { status: 400 })
  }

  const code = generateAccessCode()
  const access = await db.accessCode.create({
    data: {
      codeHash: hashAccessCode(code),
      wedding: { connect: { id: manager.weddingId } },
      user: {
        create: {
          name,
          email: `${randomUUID()}@access.gettinhitched.invalid`,
          weddingMembers: {
            create: { weddingId: manager.weddingId, role: "EDITOR", joinedAt: new Date() },
          },
        },
      },
    },
    select: { id: true },
  })
  return NextResponse.json({ id: access.id, name, code }, { status: 201, headers: { "Cache-Control": "no-store" } })
}

export async function DELETE(request: Request) {
  const manager = await getManager()
  if (!manager) return forbidden()
  const params = new URL(request.url).searchParams
  const id = params.get("id")
  if (!id) return NextResponse.json({ error: "Choose an access code." }, { status: 400 })
  if (params.get("kind") === "family") {
    if (!await revokeFamilyCode(manager.weddingId, id)) return NextResponse.json({ error: "This family code is already inactive." }, { status: 404 })
    return NextResponse.json({ success: true })
  }
  try {
    await db.accessCode.update({
      where: { id, weddingId: manager.weddingId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        user: { update: { weddingMembers: { deleteMany: { weddingId: manager.weddingId } } } },
      },
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "This access code is already inactive." }, { status: 404 })
    }
    throw error
  }
}
