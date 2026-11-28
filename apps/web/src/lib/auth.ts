import NextAuth, { CredentialsSignin, type Session } from "next-auth"
import { headers } from "next/headers"
import { cache } from "react"
import Credentials from "next-auth/providers/credentials"
import Google from "next-auth/providers/google"
import bcrypt from "bcryptjs"
import { db } from "@/lib/db-client"
import { authenticateAccessCode, findActiveAccessCode } from "@/lib/access-code"
import { readMobileSession } from "@/lib/mobile-session"
import { authenticateFamilyAccess, findActiveFamilyMember } from "@/lib/family-access"
import { isRegistrationOpen } from "@/lib/registration"

class FamilyNameRequired extends CredentialsSignin {
  code = "family_name_required"
}

const { handlers, auth: readWebSession, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
    Credentials({
      id: "family-code",
      name: "Family access",
      credentials: { phone: { type: "tel" }, code: { type: "password" }, name: { type: "text" } },
      async authorize({ phone, code, name }) {
        const result = await authenticateFamilyAccess(phone, code, name)
        if (result.status === "name-required") throw new FamilyNameRequired()
        return result.status === "signed-in" ? result.user : null
      },
    }),
    Credentials({
      id: "access-code",
      name: "Access code",
      credentials: { name: { type: "text" }, code: { type: "password" } },
      authorize: ({ name, code }) => authenticateAccessCode(name, code),
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const user = await db.user.findUnique({
          where: { email: credentials.email as string },
        })

        if (!user || !user.passwordHash) return null

        const valid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash
        )

        if (!valid) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        try {
          if (isRegistrationOpen()) {
            await db.user.upsert({
              where: { email: user.email },
              create: { email: user.email, name: user.name ?? null, image: user.image ?? null },
              update: { name: user.name ?? undefined, image: user.image ?? undefined },
            })
          } else {
            const existing = await db.user.findUnique({ where: { email: user.email }, select: { id: true } })
            if (!existing) return false
          }
        } catch {
          return false
        }
      }
      return true
    },
    async jwt({ token, user, account }) {
      if (user) {
        if (account?.provider === "google" && user.email) {
          const dbUser = await db.user.findUnique({ where: { email: user.email } })
          token.id = dbUser?.id ?? user.id
        } else {
          token.id = user.id
          token.accessCodeId = user.accessCodeId
          token.familyCodeVersion = user.familyCodeVersion
        }
      }
      return token
    },
    async session({ session, token }) {
      if (token.id) session.user.id = token.id as string
      if (typeof token.accessCodeId === "string") session.accessCodeId = token.accessCodeId
      if (typeof token.familyCodeVersion === "number") session.familyCodeVersion = token.familyCodeVersion
      return session
    },
  },
})

export { handlers, signIn, signOut }

async function readSession(): Promise<Session | null> {
  const requestHeaders = headers()
  if (requestHeaders.has("authorization")) {
    const token = await readMobileSession(requestHeaders)
    if (typeof token?.id === "string" && token.exp) {
      return {
        user: { id: token.id, name: token.name, email: token.email },
        expires: new Date(token.exp * 1000).toISOString(),
        accessCodeId: typeof token.accessCodeId === "string" ? token.accessCodeId : undefined,
        familyCodeVersion: typeof token.familyCodeVersion === "number" ? token.familyCodeVersion : undefined,
      }
    }
  }
  return readWebSession()
}

function getActiveCodeActor(session: Session, accessCodeId: string) {
  return session.familyCodeVersion === undefined
    ? findActiveAccessCode(session.user.id, accessCodeId)
    : findActiveFamilyMember(session.user.id, accessCodeId, session.familyCodeVersion)
}

// React cache shares auth work within a server render. Each request still checks code validity.
export const auth = cache(async function auth() {
  const session = await readSession()
  if (!session?.accessCodeId) return session
  return await getActiveCodeActor(session, session.accessCodeId) ? session : null
})

export async function getCodeAuditActor() {
  // Jobs and build-time database calls have no HTTP request.
  try {
    headers()
  } catch {
    return null
  }
  const session = await readSession()
  if (!session?.accessCodeId) return null
  const actor = await getActiveCodeActor(session, session.accessCodeId)
  if (!actor) throw new Error("This access code has been revoked.")
  return actor
}
