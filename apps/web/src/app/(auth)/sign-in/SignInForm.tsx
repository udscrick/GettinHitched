"use client"

import { useState, type FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { signIn } from "next-auth/react"
import { ArrowRight, KeyRound } from "lucide-react"
import { normalizeFamilyPhone } from "@gettinhitched/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const fieldClass = "mt-1 h-12 text-base"
type Method = "family" | "personal" | "email"
type FamilyStep = "phone" | "code" | "name"

export function SignInForm({ registrationOpen }: { registrationOpen: boolean }) {
  const searchParams = useSearchParams()
  const callback = searchParams.get("callbackUrl") ?? "/events"
  const destination = callback.startsWith("/") && !callback.startsWith("//") && !callback.includes("\\") ? callback : "/events"
  const [method, setMethod] = useState<Method>("family")
  const [step, setStep] = useState<FamilyStep>("phone")
  const [phone, setPhone] = useState("")
  const [familyCode, setFamilyCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [showCode, setShowCode] = useState(false)
  const family = method === "family"

  function selectMethod(value: Method) {
    setMethod(value)
    setStep("phone")
    setPhone("")
    setFamilyCode("")
    setShowCode(false)
    setError("")
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError("")
    if (family && step === "phone") {
      if (!normalizeFamilyPhone(phone)) { setError("Enter a valid mobile number. Include + and the country code if it’s outside India."); return }
      setStep("code")
      return
    }

    const form = new FormData(event.currentTarget)
    if (family) {
      form.set("phone", phone)
      form.set("code", familyCode)
    }
    const provider = family ? "family-code" : method === "personal" ? "access-code" : "credentials"
    setBusy(true)
    try {
      const result = await signIn(provider, { ...Object.fromEntries(form), redirect: false, callbackUrl: destination })
      if (result?.ok && !result.error) { window.location.assign(destination); return }
      if (family && step === "code" && result?.code === "family_name_required") {
        setStep("name")
        return
      }
      setError(family ? "Check your mobile number and family code, then try again." : method === "personal" ? "Check your name and access code, then try again." : "Check your email and password, then try again.")
    } catch { setError("We couldn’t sign you in. Please try again.") }
    finally { setBusy(false) }
  }

  function codeField(name: string, controlled: boolean) {
    return (
      <div>
        <label htmlFor="sign-in-code" className="text-base font-semibold">{name}</label>
        <div className="mt-1 flex gap-2">
          <Input
            id="sign-in-code" name="code" type={showCode ? "text" : "password"} autoComplete="off" autoCapitalize="characters"
            spellCheck={false} required maxLength={40} className="h-12 min-w-0 text-base tracking-wide"
            value={controlled ? familyCode : undefined} onChange={controlled ? event => setFamilyCode(event.target.value) : undefined}
          />
          <Button type="button" variant="outline" size="touch" aria-pressed={showCode} onClick={() => setShowCode(current => !current)}>{showCode ? "Hide" : "Show"}</Button>
        </div>
      </div>
    )
  }

  const helper = family
    ? step === "phone" ? "Start with your mobile number." : step === "code" ? "Enter the family code you were given." : "Enter the name we should show next to your edits."
    : method === "personal" ? "Enter the name and personal code you were given." : "Use your existing GettinHitched account."

  return (
    <div>
      <div className="mb-6">
        <div className="mb-4 grid size-12 place-items-center rounded-xl bg-[#f2e7e2] text-[#642f39]"><KeyRound className="size-6" aria-hidden="true" /></div>
        <h1 className="text-4xl font-bold tracking-tight">Sign in</h1>
        <p className="mt-2 text-base text-[#594340]">{helper}</p>
      </div>

      <form key={`${method}-${step}`} onSubmit={submit} className="space-y-4">
        {family && step === "phone" && (
          <label className="block text-base font-semibold">Mobile number
            <Input type="tel" name="phone" autoComplete="tel" maxLength={40} required value={phone} onChange={event => setPhone(event.target.value)} className={fieldClass} />
          </label>
        )}
        {family && step === "code" && codeField("Family access code", true)}
        {(method === "personal" || family && step === "name") && (
          <label className="block text-base font-semibold">Your name
            <Input name="name" autoComplete="name" autoCapitalize="words" required maxLength={100} className={fieldClass} />
          </label>
        )}
        {method === "personal" && codeField("Personal access code", false)}
        {method === "email" && (
          <>
            <label className="block text-base font-semibold">Email
              <Input type="email" name="email" autoComplete="email" required className={fieldClass} />
            </label>
            <label className="block text-base font-semibold">Password
              <Input type="password" name="password" autoComplete="current-password" required className={fieldClass} />
            </label>
          </>
        )}
        {error && <p role="alert" className="text-base text-destructive">{error}</p>}
        <Button type="submit" variant="action" size="touch" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : family && step !== "name" ? "Continue" : "Sign in"}<ArrowRight />
        </Button>
      </form>

      <div className="mt-3 flex flex-col gap-1">
        {family && step !== "phone" && (
          <Button variant="ghost" size="touch" disabled={busy} onClick={() => {
            setStep(step === "name" ? "code" : "phone")
            setError("")
          }}>{step === "name" ? "Back to family code" : "Change mobile number"}</Button>
        )}
        {family && step === "phone" && (
          <details>
            <summary className="min-h-12 cursor-pointer py-3 text-center font-semibold text-[#642f39]">Other sign-in options</summary>
            <div className="grid">
              <Button variant="ghost" size="touch" onClick={() => selectMethod("personal")}>Use a personal access code</Button>
              <Button variant="ghost" size="touch" onClick={() => selectMethod("email")}>Use email or Google</Button>
            </div>
          </details>
        )}
        {method === "email" && (
          <Button variant="outline" size="touch" disabled={busy} onClick={async () => {
            setBusy(true)
            try { await signIn("google", { callbackUrl: destination }) }
            catch { setError("Google sign-in is unavailable. Please try again.") }
            finally { setBusy(false) }
          }}>Continue with Google</Button>
        )}
        {!family && <Button variant="ghost" size="touch" disabled={busy} onClick={() => selectMethod("family")}>Use the family code</Button>}
        {method === "email" && registrationOpen && <Button asChild variant="ghost" size="touch"><Link href="/sign-up">Create an account</Link></Button>}
      </div>
    </div>
  )
}
