import { Heart } from "lucide-react"
import Link from "next/link"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh justify-center bg-[#fbf5f0] px-4 py-5 sm:items-center sm:py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-3 inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-xl font-semibold text-[#642f39]">
          <Heart className="size-6" aria-hidden="true" /> GettinHitched
        </Link>
        <div className="rounded-3xl border bg-card p-5 shadow-sm sm:p-8">{children}</div>
      </div>
    </main>
  )
}
