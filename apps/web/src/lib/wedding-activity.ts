import { db } from "@/lib/db"

export async function getWeddingActivity(userId: string) {
  const member = await db.weddingMember.findFirst({ where: { userId }, orderBy: { joinedAt: "asc" } })
  if (!member) return null
  return db.weddingActivity.findMany({
    where: { weddingId: member.weddingId },
    select: { id: true, actorName: true, resource: true, action: true, target: true, fields: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  })
}
