import type { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface User {
    accessCodeId?: string
    familyCodeVersion?: number
  }

  interface Session {
    accessCodeId?: string
    familyCodeVersion?: number
    user: {
      id: string
    } & DefaultSession["user"]
  }
}
