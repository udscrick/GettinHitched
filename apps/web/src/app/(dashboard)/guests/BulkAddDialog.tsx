"use client"

import { useState, useRef } from "react"
import { toast } from "sonner"
import Papa from "papaparse"
import { GUEST_RELATIONSHIPS, parseBulkGuestNames } from "@gettinhitched/types"
import { bulkAddGuestNames, bulkCreateGuests } from "@/actions/guests"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  SheetContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Download, Upload } from "lucide-react"

type RowData = {
  _id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  side: string
  relationship: string
  rsvpStatus: string
  isChild: boolean
}

let _nextId = 1

function makeRow(): RowData {
  return {
    _id: _nextId++,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    side: "BOTH",
    relationship: "",
    rsvpStatus: "PENDING",
    isChild: false,
  }
}

function makeRows(n: number): RowData[] {
  return Array.from({ length: n }, makeRow)
}

function mapSide(v: string): string {
  const u = (v ?? "").toUpperCase()
  if (u.includes("ONE") || u === "1" || u === "PARTNER_ONE" || u === "PARTNER1") return "PARTNER_ONE"
  if (u.includes("TWO") || u === "2" || u === "PARTNER_TWO" || u === "PARTNER2") return "PARTNER_TWO"
  return "BOTH"
}

function mapRelationship(v: string): string {
  const u = (v ?? "").trim().toUpperCase()
  if (u === "FAMILY" || u === "RELATIVE" || u === "RELATIVES") return "FAMILY"
  if (u === "FRIEND" || u === "FRIENDS") return "FRIENDS"
  return ""
}

function mapRsvp(v: string): string {
  const u = (v ?? "").toUpperCase()
  if (u === "ATTENDING" || u === "YES" || u === "CONFIRMED") return "ATTENDING"
  if (u === "DECLINED" || u === "NO") return "DECLINED"
  if (u === "MAYBE") return "MAYBE"
  return "PENDING"
}

function parseRows(text: string): RowData[] {
  if (!text.trim()) return []
  const result = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: true,
  })
  return result.data.map((row): RowData => ({
    _id: _nextId++,
    firstName: row.firstName ?? row.first_name ?? row["First Name"] ?? "",
    lastName: row.lastName ?? row.last_name ?? row["Last Name"] ?? "",
    email: row.email ?? row.Email ?? "",
    phone: row.phone ?? row.Phone ?? "",
    side: mapSide(row.side ?? row.Side ?? ""),
    relationship: mapRelationship(row.relationship ?? row.label ?? row.Label ?? row.Relationship ?? ""),
    rsvpStatus: mapRsvp(row.rsvpStatus ?? row.rsvp ?? row.RSVP ?? ""),
    isChild:
      (row.isChild ?? row.child ?? "").toLowerCase() === "true" ||
      (row.isChild ?? row.child ?? "") === "1",
  }))
}

const TEMPLATE_CSV =
  "firstName,lastName,email,phone,side,relationship,rsvpStatus,isChild\n" +
  "Jane,Smith,jane@example.com,+15550123,Both,Family,Pending,false\n" +
  "John,Doe,,,Partner1,Friends,Pending,false"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  eventId: string
  sideLabels: Record<string, string>
}

export function BulkAddDialog({ open, onOpenChange, eventId, sideLabels }: Props) {
  const [tab, setTab] = useState<"names" | "grid" | "csv">("names")
  const [names, setNames] = useState("")
  const [namesSide, setNamesSide] = useState("BOTH")
  const [namesLabel, setNamesLabel] = useState("")
  const [submitError, setSubmitError] = useState("")
  const [rows, setRows] = useState<RowData[]>(() => makeRows(5))
  const [csvText, setCsvText] = useState("")
  const [csvRows, setCsvRows] = useState<RowData[]>([])
  const [loading, setLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function updateRow(id: number, field: keyof RowData, value: string | boolean) {
    setRows((prev) => prev.map((r) => (r._id === id ? { ...r, [field]: value } : r)))
  }

  function addRow() {
    setRows((prev) => [...prev, makeRow()])
  }

  function removeRow(id: number) {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r._id !== id) : prev))
  }

  function handleCsvChange(text: string) {
    setCsvText(text)
    setCsvRows(parseRows(text))
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      handleCsvChange(text)
    }
    reader.readAsText(file)
    e.target.value = ""
  }

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "guests-template.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  const activeRows = tab === "grid" ? rows : csvRows
  const namedRows = activeRows.filter(row => row.firstName.trim())
  const validCount = tab === "names" ? parseBulkGuestNames(names).length : namedRows.length

  async function handleSubmit() {
    if (validCount === 0 || loading) return

    setLoading(true)
    setSubmitError("")
    try {
      const result = tab === "names"
        ? await bulkAddGuestNames(eventId, names, namesSide, namesLabel)
        : await bulkCreateGuests(eventId, namedRows.map(({ _id: _unused, ...row }) => ({
          ...row, email: row.email.trim() || undefined, phone: row.phone.trim() || undefined,
        })))
      if (!("created" in result)) { setSubmitError(result.error); return }

      toast.success(`${result.created} guest${result.created === 1 ? "" : "s"} added`)
      if (result.errors?.length) toast.warning(`${result.errors.length} invalid row${result.errors.length === 1 ? " was" : "s were"} skipped`)
      onOpenChange(false)
      setNames("")
      setNamesSide("BOTH")
      setNamesLabel("")
      setTab("names")
      setRows(makeRows(5))
      setCsvText("")
      setCsvRows([])
    } catch {
      setSubmitError("We couldn’t add the guests. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const options = [
    { value: "names", label: "Paste names" },
    { value: "grid", label: "Spreadsheet" },
    { value: "csv", label: "CSV import" },
  ] as const

  const selectClass =
    "h-8 text-sm w-full rounded-md border border-input bg-background px-2 focus:outline-none focus:ring-1 focus:ring-ring"

  return (
    <Dialog open={open} onOpenChange={value => { if (!loading) onOpenChange(value) }}>
      <SheetContent onInteractOutside={event => event.preventDefault()} className={`flex min-w-0 flex-col gap-3 ${tab === "names" ? "sm:max-w-lg" : "sm:max-w-5xl"}`}>
        <DialogHeader className="pr-36">
          <DialogTitle>Bulk add guests</DialogTitle>
          <DialogDescription>Import guests into this event.</DialogDescription>
        </DialogHeader>
        <Button variant="action" onClick={handleSubmit} disabled={loading || validCount === 0}
          className="absolute right-14 top-2.5 h-11 min-h-11 rounded-xl px-4 text-base font-semibold">
          {loading ? "Adding…" : validCount ? `Add ${validCount}` : "Add"}
        </Button>

        <div aria-label="Import method" className="flex flex-wrap gap-1">
          {options.map(option => (
            <Button key={option.value} type="button" size="touch" variant={tab === option.value ? "action" : "ghost"}
              aria-pressed={tab === option.value} disabled={loading} className="px-2 text-sm"
              onClick={() => { setTab(option.value); setSubmitError("") }}>
              {option.label}
            </Button>
          ))}
        </div>

        <div className="min-h-0 min-w-0 flex-1 overflow-auto">
          {tab === "names" ? (
            <div className="space-y-2">
              <label htmlFor="bulk-guest-names" className="block text-base font-semibold">Guest names</label>
              <p id="bulk-guest-note" className="text-base text-muted-foreground">Type or paste one guest per line. A single name is fine.</p>
              <Textarea id="bulk-guest-names" aria-describedby="bulk-guest-note"
                value={names} onChange={event => { setNames(event.target.value); setSubmitError("") }}
                placeholder={"Anita Rao\nSameer Shah\nLeela"} rows={7}
                className="min-h-40 text-base" disabled={loading} />
              <p className="text-sm text-muted-foreground">Add “+ 1” after a name (for example “Anita Rao + 1”) to add a plus-one entry too.</p>
              <label className="block text-base font-semibold">Side
                <select className="mt-1 min-h-12 w-full rounded-md border border-input bg-background px-2 text-base" value={namesSide}
                  disabled={loading} onChange={event => setNamesSide(event.target.value)}>
                  {Object.entries(sideLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="block text-base font-semibold">Label
                <select className="mt-1 min-h-12 w-full rounded-md border border-input bg-background px-2 text-base" value={namesLabel}
                  disabled={loading} onChange={event => setNamesLabel(event.target.value)}>
                  <option value="">No label</option>
                  {GUEST_RELATIONSHIPS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
            </div>
          ) : tab === "grid" ? (
            <div>
              <p className="text-xs text-muted-foreground mb-3">
                Fill in rows directly. A first name is required. Press Enter on the last row to add another.
              </p>
              <div className="overflow-x-auto rounded border">
                <table className="w-full text-sm" style={{ minWidth: 880 }}>
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="p-2 text-left font-medium text-xs w-[130px]">First Name *</th>
                      <th className="p-2 text-left font-medium text-xs w-[130px]">Last Name</th>
                      <th className="p-2 text-left font-medium text-xs w-[180px]">Email</th>
                      <th className="p-2 text-left font-medium text-xs w-[130px]">Phone</th>
                      <th className="p-2 text-left font-medium text-xs w-[130px]">Side</th>
                      <th className="p-2 text-left font-medium text-xs w-[110px]">Label</th>
                      <th className="p-2 text-left font-medium text-xs w-[110px]">RSVP</th>
                      <th className="p-2 text-center font-medium text-xs w-[60px]">Child</th>
                      <th className="p-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map((row, idx) => (
                      <tr key={row._id} className="hover:bg-muted/10">
                        <td className="p-1">
                          <Input
                            value={row.firstName}
                            onChange={(e) => updateRow(row._id, "firstName", e.target.value)}
                            placeholder="Jane"
                            className="h-8 text-xs"
                            onKeyDown={(e) =>
                              e.key === "Enter" && idx === rows.length - 1 && addRow()
                            }
                          />
                        </td>
                        <td className="p-1">
                          <Input
                            value={row.lastName}
                            onChange={(e) => updateRow(row._id, "lastName", e.target.value)}
                            placeholder="Smith"
                            className="h-8 text-xs"
                          />
                        </td>
                        <td className="p-1">
                          <Input
                            value={row.email}
                            onChange={(e) => updateRow(row._id, "email", e.target.value)}
                            placeholder="jane@example.com"
                            className="h-8 text-xs"
                            type="email"
                          />
                        </td>
                        <td className="p-1">
                          <Input
                            value={row.phone}
                            onChange={(e) => updateRow(row._id, "phone", e.target.value)}
                            placeholder="+1 555 0123"
                            className="h-8 text-xs"
                          />
                        </td>
                        <td className="p-1">
                          <select
                            value={row.side}
                            onChange={(e) => updateRow(row._id, "side", e.target.value)}
                            className={selectClass}
                          >
                            <option value="PARTNER_ONE">{sideLabels.PARTNER_ONE}</option>
                            <option value="PARTNER_TWO">{sideLabels.PARTNER_TWO}</option>
                            <option value="BOTH">Both</option>
                          </select>
                        </td>
                        <td className="p-1">
                          <select
                            value={row.relationship}
                            onChange={(e) => updateRow(row._id, "relationship", e.target.value)}
                            className={selectClass}
                          >
                            <option value="">None</option>
                            {GUEST_RELATIONSHIPS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                          </select>
                        </td>
                        <td className="p-1">
                          <select
                            value={row.rsvpStatus}
                            onChange={(e) => updateRow(row._id, "rsvpStatus", e.target.value)}
                            className={selectClass}
                          >
                            <option value="PENDING">Pending</option>
                            <option value="ATTENDING">Attending</option>
                            <option value="DECLINED">Declined</option>
                            <option value="MAYBE">Maybe</option>
                          </select>
                        </td>
                        <td className="p-1 text-center">
                          <input
                            type="checkbox"
                            checked={row.isChild}
                            onChange={(e) => updateRow(row._id, "isChild", e.target.checked)}
                            className="rounded"
                          />
                        </td>
                        <td className="p-1">
                          <button
                            onClick={() => removeRow(row._id)}
                            className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 text-base leading-none"
                            title="Remove row"
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={addRow}
                className="mt-2 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground px-2 py-1 rounded hover:bg-muted/50 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" /> Add Row
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <Button variant="outline" size="sm" onClick={downloadTemplate}>
                  <Download className="h-4 w-4 mr-2" />
                  Download Template
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload CSV File
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <span className="text-muted-foreground text-sm">or paste CSV below</span>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-1.5">
                  Columns: <code className="bg-muted px-1 rounded">firstName, lastName, email, phone, side, relationship, rsvpStatus, isChild</code>
                  {" — "}side accepts Partner1/Partner2/Both; relationship accepts Family/Friends; rsvpStatus accepts Pending/Attending/Declined/Maybe
                </p>
                <Textarea
                  value={csvText}
                  onChange={(e) => handleCsvChange(e.target.value)}
                  placeholder={TEMPLATE_CSV}
                  rows={7}
                  className="font-mono text-xs"
                />
              </div>

              {csvRows.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">
                    Preview —{" "}
                    <span className="text-muted-foreground font-normal">
                      {csvRows.length} row{csvRows.length !== 1 ? "s" : ""} detected
                    </span>
                  </p>
                  <div className="overflow-x-auto rounded border">
                    <table className="w-full text-xs" style={{ minWidth: 480 }}>
                      <thead className="bg-muted/50 border-b">
                        <tr>
                          <th className="p-2 text-left font-medium">First</th>
                          <th className="p-2 text-left font-medium">Last</th>
                          <th className="p-2 text-left font-medium">Email</th>
                          <th className="p-2 text-left font-medium">Phone</th>
                          <th className="p-2 text-left font-medium">Side</th>
                          <th className="p-2 text-left font-medium">Label</th>
                          <th className="p-2 text-left font-medium">RSVP</th>
                          <th className="p-2 text-left font-medium">Child</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {csvRows.map((r) => (
                          <tr
                            key={r._id}
                            className={!r.firstName ? "bg-red-50" : ""}
                          >
                            <td className="p-2">
                              {r.firstName || (
                                <span className="text-red-500 font-medium">missing</span>
                              )}
                            </td>
                            <td className="p-2">
                              {r.lastName || (
                                <span className="text-red-500 font-medium">missing</span>
                              )}
                            </td>
                            <td className="p-2 text-muted-foreground">{r.email}</td>
                            <td className="p-2 text-muted-foreground">{r.phone}</td>
                            <td className="p-2">{r.side}</td>
                            <td className="p-2">{r.relationship ? r.relationship.charAt(0) + r.relationship.slice(1).toLowerCase() : ""}</td>
                            <td className="p-2">{r.rsvpStatus}</td>
                            <td className="p-2">{r.isChild ? "Yes" : ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {submitError && <p role="alert" className="text-base text-destructive">{submitError}</p>}
        <p aria-live="polite" className="text-base text-muted-foreground">
          {validCount > 0 ? `${validCount} guest${validCount === 1 ? "" : "s"} ready to add` : "No guest names entered"}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" size="touch" onClick={() => onOpenChange(false)} disabled={loading}>Cancel</Button>
          <Button variant="action" size="touch" onClick={handleSubmit} disabled={loading || validCount === 0}>
            {loading ? "Adding…" : validCount ? `Add ${validCount} guest${validCount === 1 ? "" : "s"}` : "Add guests"}
          </Button>
        </div>
      </SheetContent>
    </Dialog>
  )
}
