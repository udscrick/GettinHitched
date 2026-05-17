import { Skeleton } from "@/components/ui/skeleton"

export default function EngagementLoading() {
  return (
    <div className="space-y-6 p-6 max-w-3xl">
      <div>
        <Skeleton className="h-7 w-48 mb-2" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="rounded-xl border p-6 space-y-5">
        <Skeleton className="h-5 w-36 mb-4" />
        {[0, 1, 2, 3, 4].map(i => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border p-6 space-y-5">
        <Skeleton className="h-5 w-36 mb-4" />
        {[0, 1, 2].map(i => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
