import { Skeleton } from "@/components/ui/skeleton"

export default function TasksLoading() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-7 w-44 mb-2" />
          <Skeleton className="h-4 w-52" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[0, 1, 2].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}
      </div>
    </div>
  )
}
