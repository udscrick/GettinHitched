import NextAuth from "next-auth"
import { NextResponse } from "next/server"
import { authConfig } from "@/lib/auth.config"

const { auth } = NextAuth(authConfig)

export default auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth

  const isAuthRoute = nextUrl.pathname.startsWith("/sign-in") ||
    nextUrl.pathname.startsWith("/sign-up")
  const isPublicRoute = nextUrl.pathname.startsWith("/w/") ||
    nextUrl.pathname.startsWith("/api/public") ||
    nextUrl.pathname.startsWith("/invite/") ||
    nextUrl.pathname === "/api/register"
  const isMobileAuthRoute = ["/api/mobile/auth/login", "/api/mobile/auth/register", "/api/mobile/auth/options"].includes(nextUrl.pathname)
  const isApiRoute = nextUrl.pathname.startsWith("/api/")
  const isOnboarding = nextUrl.pathname.startsWith("/onboarding")

  if (isPublicRoute || isMobileAuthRoute || isAuthRoute) return NextResponse.next()
  if (nextUrl.pathname === "/" && isLoggedIn) return NextResponse.redirect(new URL("/events", nextUrl))

  // API handlers validate native bearer credentials through the shared auth helper.
  if (isApiRoute) {
    if (isLoggedIn || req.headers.get("authorization")?.startsWith("Bearer ")) return NextResponse.next()
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
  }

  if (!isLoggedIn && !isOnboarding) {
    return NextResponse.redirect(new URL("/sign-in", nextUrl))
  }

  return NextResponse.next()
})

export const config = {
  // Auth.js owns the cookies on these routes. Running session middleware there adds a second CSRF cookie.
  matcher: ["/((?!api/auth/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
}
