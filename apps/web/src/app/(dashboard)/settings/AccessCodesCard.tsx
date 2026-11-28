"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Copy, KeyRound } from "lucide-react"
import type { AccessCodeSummary, AccessCodesList, NewAccessCode } from "@gettinhitched/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogDescription, DialogHeader, DialogTitle, SheetContent } from "@/components/ui/dialog"

export function AccessCodesCard() {
  const [codes, setCodes] = useState<AccessCodeSummary[]>([])
  const [family, setFamily] = useState<AccessCodeSummary | null>(null)
  const [issued, setIssued] = useState<(NewAccessCode & { family?: boolean }) | null>(null)
  const [revoke, setRevoke] = useState<(AccessCodeSummary & { family?: boolean }) | null>(null)
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    fetch("/api/settings/access-codes")
      .then(async response => {
        if (!response.ok) throw new Error("We couldn’t load access codes.")
        const data: AccessCodesList = await response.json()
        setCodes(data.codes)
        setFamily(data.familyCode)
      })
      .catch((failure: Error) => setError(failure.message))
      .finally(() => setLoading(false))
  }, [])

  async function create(kind: "family" | "personal") {
    if (busy) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const response = await fetch("/api/settings/access-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kind === "family" ? { kind } : { name }),
      })
      const data = await response.json()
      if (!response.ok) { setError(data.error); return }
      const entry = { id: data.id, name: data.name }
      setIssued({ ...data, family: kind === "family" })
      if (kind === "family") setFamily(entry)
      else { setCodes(current => [entry, ...current]); setName("") }
    } catch { setError("We couldn’t create an access code. Please try again.") }
    finally { setBusy(false) }
  }

  async function remove() {
    if (!revoke || busy) return
    setBusy(true)
    try {
      const response = await fetch(`/api/settings/access-codes?id=${encodeURIComponent(revoke.id)}${revoke.family ? "&kind=family" : ""}`, { method: "DELETE" })
      if (!response.ok) throw new Error("We couldn’t revoke this code. Please try again.")
      if (revoke.family) setFamily(null)
      else setCodes(current => current.filter(code => code.id !== revoke.id))
      if (issued?.id === revoke.id) setIssued(null)
      setMessage(revoke.family ? "Family code revoked." : `Access revoked for ${revoke.name}.`)
      setRevoke(null)
    } catch (failure) { setError((failure as Error).message) }
    finally { setBusy(false) }
  }

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6" aria-labelledby="codes-heading">
      <div className="flex gap-3">
        <KeyRound className="mt-1 size-6 shrink-0 text-[#642f39]" aria-hidden="true" />
        <div>
          <h2 id="codes-heading" className="text-2xl font-bold">Access codes</h2>
          <p className="mt-1 text-base text-muted-foreground">Share one family code or create a personal code for someone.</p>
        </div>
      </div>
      <div className="space-y-2 rounded-xl border p-3">
        <p className="text-lg font-bold">Family code</p>
        <p className="text-base text-muted-foreground">Family members use this code with their own mobile number and name.</p>
        {!loading && (family
          ? <Button variant="outline" size="touch" disabled={busy} onClick={() => { setError(""); setRevoke({ ...family, family: true }) }}>Revoke family code</Button>
          : <Button variant="action" size="touch" disabled={busy} onClick={() => create("family")}>Generate family code</Button>)}
      </div>
      <form onSubmit={(event: FormEvent) => { event.preventDefault(); create("personal") }} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="max-w-sm flex-1 font-semibold">Collaborator name
          <Input className="mt-1 h-12 text-base" value={name} onChange={event => setName(event.target.value)} required maxLength={100} />
        </label>
        <Button variant="action" size="touch" type="submit" disabled={busy}>{busy ? "Please wait…" : "Generate code"}</Button>
      </form>

      {issued && (
        <div className="space-y-2 rounded-xl bg-[#f2e7e2] p-4 text-[#392623]">
          <p className="font-bold">{issued.name}</p>
          <p className="break-words font-mono text-xl font-bold tracking-wide">{issued.code}</p>
          <p className="text-base">{issued.family ? "Share this code privately with your family. The code is shown once." : "Share this name and code privately. The code is shown once."}</p>
          <Button size="touch" variant="outline" onClick={async () => {
            try { await navigator.clipboard.writeText(issued.family ? issued.code : `${issued.name}\n${issued.code}`); setMessage(issued.family ? "Code copied." : "Name and code copied.") }
            catch { setError("You can select the name and code above to copy them.") }
          }}><Copy /> {issued.family ? "Copy family code" : "Copy name and code"}</Button>
        </div>
      )}

      {error && <p role="alert" className="text-base text-destructive">{error}</p>}
      {message && <p role="status" className="text-base">{message}</p>}
      {loading ? <p className="text-base">Loading access codes…</p> : codes.length > 0 && (
        <ul className="divide-y rounded-xl border px-3">
          {codes.map(code => (
            <li key={code.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
              <span className="min-w-0 break-words text-base font-semibold">{code.name}</span>
              <Button variant="ghost" size="touch" className="text-destructive" aria-label={`Revoke access for ${code.name}`} onClick={() => { setError(""); setRevoke(code) }}>Revoke</Button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={!!revoke} onOpenChange={open => { if (!open && !busy) setRevoke(null) }}>
        <SheetContent>
          <DialogHeader>
            <DialogTitle>Revoke access?</DialogTitle>
            <DialogDescription>{revoke?.family ? "This will sign out family members using this code." : `${revoke?.name} will need a new code to sign in.`}</DialogDescription>
          </DialogHeader>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="touch" disabled={busy} onClick={() => setRevoke(null)}>Cancel</Button>
            <Button variant="destructive" size="touch" disabled={busy} onClick={remove}>Revoke</Button>
          </div>
        </SheetContent>
      </Dialog>
    </section>
  )
}
