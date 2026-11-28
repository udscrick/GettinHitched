import type { Viewport } from "next"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { getWeddingWorkspace } from "@/lib/wedding-workspace"
import { PageNavigation } from "@/components/layout/PageNavigation"
import { Sidebar } from "@/components/layout/Sidebar"
import { MobileNav } from "@/components/layout/MobileNav"
import { Topbar } from "@/components/layout/Topbar"
import { WeddingProvider } from "@/contexts/WeddingContext"

export const viewport: Viewport = { viewportFit: "cover" }

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")

  const weddingMember = await getWeddingWorkspace(session.user.id)

  if (!weddingMember) redirect("/onboarding")

  const { wedding, role } = weddingMember

  return (
    <WeddingProvider
      value={{
        wedding: {
          id: wedding.id,
          slug: wedding.slug,
          partnerOneName: wedding.partnerOneName,
          partnerTwoName: wedding.partnerTwoName,
          weddingDate: wedding.weddingDate,
          city: wedding.city,
          state: wedding.state,
          coverPhotoUrl: wedding.coverPhotoUrl,
          websiteEnabled: wedding.websiteEnabled,
          websiteTheme: wedding.websiteTheme,
          story: wedding.story,
          currency: wedding.currency ?? "INR",
          totalBudget: wedding.totalBudget ?? null,
        },
        memberRole: role,
      }}
    >
      <PageNavigation>
        <div className="flex h-dvh overflow-hidden bg-background">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <Topbar user={{ name: session.user.name, email: session.user.email, image: session.user.image }} />
            <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain scrollbar-thin">
              <div className="mx-auto w-full max-w-7xl px-3 py-4 sm:p-5 lg:p-6">
                {children}
              </div>
            </main>
            <MobileNav />
          </div>
        </div>
      </PageNavigation>
    </WeddingProvider>
  )
}
