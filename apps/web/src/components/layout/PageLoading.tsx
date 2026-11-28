import { LoaderCircle } from "lucide-react"

export function PageLoading({ label = "Loading page…" }: { label?: string }) {
  return (
    <section className="mx-auto max-w-5xl space-y-4">
      <div role="status" className="inline-flex min-h-12 items-center gap-2 rounded-xl border bg-card px-4 text-base font-semibold text-[#642f39]">
        <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
        {label}
      </div>
      <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
        <div className="h-24 rounded-2xl border bg-muted/60 motion-safe:animate-pulse" />
        <div className="h-24 rounded-2xl border bg-muted/60 motion-safe:animate-pulse" />
      </div>
    </section>
  )
}
