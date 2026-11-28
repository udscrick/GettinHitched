import { decode, encode } from "next-auth/jwt"

const salt = "authjs.session-token"

export function encodeMobileSession(user: { id: string; name: string | null; email?: string; accessCodeId?: string; familyCodeVersion?: number }) {
  return encode({
    token: { sub: user.id, id: user.id, email: user.email, name: user.name, accessCodeId: user.accessCodeId, familyCodeVersion: user.familyCodeVersion },
    secret: process.env.AUTH_SECRET!,
    salt,
  })
}

export function readMobileSession(headers: Headers) {
  const bearer = headers.get("authorization")
  if (!bearer?.startsWith("Bearer ") || !process.env.AUTH_SECRET) return null
  return decode({ token: bearer.slice(7), secret: process.env.AUTH_SECRET, salt }).catch(() => null)
}
