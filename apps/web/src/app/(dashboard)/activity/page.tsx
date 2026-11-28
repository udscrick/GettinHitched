import { Activity } from "lucide-react"
import { redirect } from "next/navigation"
import { activityResourceLabel } from "@gettinhitched/types"
import { auth } from "@/lib/auth"
import { getWeddingActivity } from "@/lib/wedding-activity"

export default async function ActivityPage() {
  const session = await auth()
  if (!session?.user.id) redirect("/sign-in")
  const activity = await getWeddingActivity(session.user.id)
  if (!activity) redirect("/onboarding")

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <header className="rounded-3xl bg-[#f2e7e2] p-5 text-[#392623]">
        <h1 className="text-3xl font-bold">Activity log</h1>
        <p className="mt-1 text-base text-[#594340]">Recent changes made by collaborators using an access code.</p>
      </header>
      {activity.length ? (
        <ol className="space-y-2">
          {activity.map(item => (
            <li key={item.id} className="flex gap-3 rounded-2xl border bg-card p-4">
              <Activity className="mt-1 size-5 shrink-0 text-[#642f39]" aria-hidden="true" />
              <div className="min-w-0 break-words">
                <p className="text-lg font-bold">{item.actorName}</p>
                <p className="text-base">{item.action} {activityResourceLabel(item.resource)}{item.target ? ` · ${item.target}` : ""}</p>
                {item.fields.length > 0 && <p className="text-base text-muted-foreground">{item.fields.map(activityResourceLabel).join(", ")}</p>}
                <time className="text-sm text-muted-foreground" dateTime={item.createdAt.toISOString()}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(item.createdAt)}</time>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="rounded-2xl border bg-card p-5 text-base">No changes from access-code collaborators yet.</p>}
    </section>
  )
}
