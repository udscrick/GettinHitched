import { Skeleton } from "@/components/ui/skeleton"

export default function GuestsLoading() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <Skeleton className="h-7 w-52 mb-2" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
      <div className="rounded-xl border overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
        </div>
        <div className="p-4">
          <Skeleton className="h-9 w-full mb-3 rounded-lg" />
          <div className="space-y-2">
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <Skeleton key={i} className="h-12 rounded-lg" />)}
          </div>
        </div>
      </div>
    </div>
  )
}
