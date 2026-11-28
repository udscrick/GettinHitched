import { cache } from "react"
import { db } from "@/lib/db"

export const getWeddingWorkspace = cache((userId: string) =>
  db.weddingMember.findFirst({
    where: { userId },
    orderBy: { joinedAt: "asc" },
    select: {
      weddingId: true,
      role: true,
      wedding: { select: {
        id: true, slug: true, partnerOneName: true, partnerTwoName: true, weddingDate: true, city: true,
        state: true, coverPhotoUrl: true, websiteEnabled: true, websiteTheme: true, story: true,
        currency: true, totalBudget: true,
      } },
    },
  })
)
