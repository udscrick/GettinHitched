import { getWeddingWorkspace } from "@/lib/wedding-workspace"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect } from "next/navigation"
import { EventsClient } from "./EventsClient"

export default async function EventsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")

  const member = await getWeddingWorkspace(session.user.id)
  if (!member) redirect("/onboarding")
  const events = await db.event.findMany({
    where: { weddingId: member.weddingId },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true, name: true, type: true, date: true, startTime: true, endTime: true, location: true, description: true,
      _count: { select: { guests: true, tasks: true, vendors: true } },
    },
  })

  return (
    <EventsClient
      events={events}
      weddingId={member.wedding.id}
      partnerOneName={member.wedding.partnerOneName}
      partnerTwoName={member.wedding.partnerTwoName}
      role={member.role}
    />
  )
}
