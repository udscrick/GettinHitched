import { createHash, randomInt } from "node:crypto"
import { db } from "@/lib/db-client"

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"

function normalizeName(name: string) {
  return name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase()
}

export function hashAccessCode(code: string) {
  const normalized = code.toUpperCase().replace(/[\s-]/g, "")
  return createHash("sha256").update(normalized).digest("hex")
}

export function parseAccessCodeHash(code: unknown) {
  if (typeof code !== "string" || code.length > 40) return null
  const normalized = code.toUpperCase().replace(/[\s-]/g, "")
  return new RegExp(`^[${ALPHABET}]{12}$`).test(normalized) ? hashAccessCode(normalized) : null
}

export function generateAccessCode() {
  return Array.from({ length: 3 }, () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")
  ).join("-")
}

export async function findActiveAccessCode(userId: string, codeId: string) {
  const access = await db.accessCode.findFirst({
    where: {
      id: codeId,
      userId,
      revokedAt: null,
      wedding: { members: { some: { userId } } },
    },
    select: { weddingId: true, user: { select: { name: true } } },
  })
  return access?.user.name ? { id: userId, name: access.user.name, weddingId: access.weddingId } : null
}

export async function authenticateAccessCode(name: unknown, code: unknown) {
  const codeHash = parseAccessCodeHash(code)
  if (typeof name !== "string" || name.length > 100 || !codeHash) return null

  const access = await db.accessCode.findUnique({
    where: { codeHash },
    select: { id: true, userId: true },
  })
  if (!access) return null

  const actor = await findActiveAccessCode(access.userId, access.id)
  if (!actor || normalizeName(actor.name) !== normalizeName(name)) return null
  return { id: actor.id, name: actor.name, accessCodeId: access.id }
}
