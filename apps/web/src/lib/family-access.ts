import { randomUUID } from "node:crypto"
import { Prisma } from "@prisma/client"
import { normalizeFamilyPhone } from "@gettinhitched/types"
import { db } from "@/lib/db-client"
import { generateAccessCode, hashAccessCode, parseAccessCodeHash } from "@/lib/access-code"

const familyName = "Family access code"

function isCustomFamilyCode(code: string) {
  return /^[A-Za-z0-9]{8,32}$/.test(code)
}

export async function issueFamilyAccessCode(weddingId: string) {
  const code = generateAccessCode()
  const codeHash = hashAccessCode(code)
  try {
    const access = await db.familyAccessCode.upsert({
      where: { weddingId, revokedAt: { not: null } },
      create: { weddingId, codeHash },
      update: { codeHash, revokedAt: null, version: { increment: 1 } },
      select: { id: true },
    })
    return { id: access.id, name: familyName, code }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null
    throw error
  }
}

export async function replaceFamilyAccessCode(weddingId: string, code: string) {
  if (!isCustomFamilyCode(code)) throw new Error("Enter 8 to 32 letters or numbers for the family code.")

  const codeHash = hashAccessCode(code)
  try {
    const result = await db.familyAccessCode.updateMany({
      where: { weddingId, OR: [{ codeHash: { not: codeHash } }, { revokedAt: { not: null } }] },
      data: { codeHash, revokedAt: null, version: { increment: 1 } },
    })
    if (result.count === 1) return true

    const existing = await db.familyAccessCode.findUnique({ where: { weddingId, codeHash, revokedAt: null }, select: { id: true } })
    return Boolean(existing)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new Error("That family code is already used by another wedding.")
    }
    throw error
  }
}

export async function getFamilyCode(weddingId: string) {
  const code = await db.familyAccessCode.findUnique({
    where: { weddingId, revokedAt: null },
    select: { id: true },
  })
  return code ? { id: code.id, name: familyName } : null
}

export async function revokeFamilyCode(weddingId: string, id: string) {
  const result = await db.familyAccessCode.updateMany({
    where: { id, weddingId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
  return result.count === 1
}

export async function findActiveFamilyMember(userId: string, accessCodeId: string, familyCodeVersion: number) {
  const [actor] = await db.$queryRaw<{ id: string; name: string | null; weddingId: string }[]>`
    SELECT profile."userId" AS "id", person."name", code."weddingId"
    FROM "FamilyAccessProfile" profile
    JOIN "FamilyAccessCode" code ON code."id" = profile."codeId"
    JOIN "User" person ON person."id" = profile."userId"
    JOIN "WeddingMember" member ON member."weddingId" = code."weddingId" AND member."userId" = profile."userId"
    WHERE profile."userId" = ${userId} AND code."id" = ${accessCodeId}
      AND code."version" = ${familyCodeVersion} AND code."revokedAt" IS NULL
  `
  return actor?.name ? { ...actor, name: actor.name } : null
}

export async function authenticateFamilyAccess(phone: unknown, code: unknown, name: unknown) {
  const number = typeof phone === "string" && phone.length <= 40 ? normalizeFamilyPhone(phone) : null
  const customCode = typeof code === "string" && code.length <= 40 ? code.trim() : ""
  const codeHash = parseAccessCodeHash(code) ?? (isCustomFamilyCode(customCode) ? hashAccessCode(customCode) : null)
  if (!number || !codeHash) return { status: "invalid" } as const

  const family = await db.familyAccessCode.findUnique({
    where: { codeHash, revokedAt: null },
    select: { id: true, version: true, weddingId: true },
  })
  if (!family) return { status: "invalid" } as const

  const where = { codeId_phone: { codeId: family.id, phone: number } }
  let profile = await db.familyAccessProfile.findUnique({ where, select: { userId: true } })

  if (!profile) {
    const displayName = typeof name === "string" && name.length <= 100 ? name.normalize("NFKC").trim().replace(/\s+/g, " ") : ""
    if (!displayName || displayName.length > 100) return { status: "name-required" } as const

    try {
      profile = await db.familyAccessProfile.create({
        data: {
          phone: number,
          code: { connect: { id: family.id, version: family.version, revokedAt: null } },
          user: {
            create: {
              name: displayName,
              email: `${randomUUID()}@access.gettinhitched.invalid`,
              weddingMembers: { create: { weddingId: family.weddingId, role: "EDITOR", joinedAt: new Date() } },
            },
          },
        },
        select: { userId: true },
      })
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error
      if (error.code === "P2025") return { status: "invalid" } as const
      if (error.code !== "P2002") throw error
      profile = await db.familyAccessProfile.findUnique({ where, select: { userId: true } })
      if (!profile) throw error
    }
  }

  const actor = await findActiveFamilyMember(profile.userId, family.id, family.version)
  return actor
    ? { status: "signed-in", user: { id: actor.id, name: actor.name, accessCodeId: family.id, familyCodeVersion: family.version } } as const
    : { status: "invalid" } as const
}
