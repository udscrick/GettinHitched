import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { redirect, notFound } from "next/navigation"
import { GuestsClient } from "@/app/(dashboard)/guests/GuestsClient"
import { getEventMember, guestInviteFields, guestInviteState } from "@/lib/event-overview"
import { GUEST_LIST_FILTERS } from "@gettinhitched/types"

export default async function EventGuestsPage({ params, searchParams }: {
  params: { eventId: string }
  searchParams: { add?: string; filter?: string }
}) {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const member = await getEventMember(params.eventId, session.user.id)
  if (!member) notFound()

  const guests = await db.guest.findMany({
    where: { eventId: params.eventId },
    include: { table: { select: { name: true } }, invitations: guestInviteFields.invitations },
    orderBy: { createdAt: "desc" },
  })
  const filter = GUEST_LIST_FILTERS.find(option => option.value === searchParams.filter)?.value ?? "all"

  return (
    <GuestsClient
      key={`${params.eventId}:${searchParams.add ?? ""}:${filter}`}
      eventId={params.eventId}
      guests={guests.map(({ invitations, ...guest }) => ({ ...guest, ...guestInviteState({ ...guest, invitations }) }))}
      role={member.role}
      startAdding={searchParams.add === "1"}
      startFilter={filter}
    />
  )
}
