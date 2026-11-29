"use client"

import { useState } from "react"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { ChevronDown, ChevronRight, Pencil, Plus, Search } from "lucide-react"
import {
  EXPENSE_PAYMENT_LABELS, expenseEventFilterLabel, expenseFamilySummary, expensePayerName, expenseTotalsByCurrency,
  expenseTotalsByFamily, filterExpensesByEvents, hasRecordedPayment, paidTotalsByPerson, searchWeddingExpenses, type WeddingExpenses,
} from "@gettinhitched/types"
import { Button } from "@/components/ui/button"
import { Dialog, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { formatCurrency, formatDateShort } from "@/lib/utils"

export function AllExpensesClient({ data }: { data: WeddingExpenses }) {
  const [search, setSearch] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedEvents, setSelectedEvents] = useState<string[]>([])
  const eventIds = selectedEvents.filter(id => data.events.some(event => event.id === id))
  const filtered = filterExpensesByEvents(data.expenses, eventIds)
  const paidBy = paidTotalsByPerson(filtered)
  const totals = expenseTotalsByCurrency(filtered)
  const paid = expenseTotalsByCurrency(filtered.filter(expense => hasRecordedPayment(expense.paymentStatus)))
  const familyTotals = expenseTotalsByFamily(filtered)
  const expenses = searchWeddingExpenses(filtered, search)
  const formatTotals = (amounts: typeof totals) => amounts.length
    ? amounts.map(total => formatCurrency(total.amount, total.currency)).join(" · ")
    : formatCurrency(0, data.currency)
  const addHref = (eventId: string) => `/events/${eventId}/budget?add=1`
  const eventForAdd = data.events.length === 1 ? data.events[0].id : eventIds.length === 1 ? eventIds[0] : null

  return (
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      <header className="rounded-3xl bg-[#f2e7e2] p-5 text-[#392623] sm:p-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">All expenses</h1>
        <p className="mt-2 text-base text-[#594340]">Expenses from every wedding event.</p>
      </header>

      {data.role !== "VIEWER" && data.events.length > 0 && (
        eventForAdd ? (
          <Button asChild size="touch" variant="action"><Link href={addHref(eventForAdd)}><Plus /> Add expense</Link></Button>
        ) : (
          <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
            <DialogTrigger asChild><Button size="touch" variant="action"><Plus /> Add expense</Button></DialogTrigger>
            <SheetContent>
              <DialogHeader>
                <DialogTitle>Choose an event</DialogTitle>
                <DialogDescription>Pick the event this expense belongs to.</DialogDescription>
              </DialogHeader>
              <ul className="grid gap-2">
                {data.events.map(event => (
                  <li key={event.id}>
                    <Link href={addHref(event.id)} onClick={() => setPickerOpen(false)}
                      className="flex min-h-12 items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 text-base font-semibold hover:bg-muted">
                      <span className="min-w-0 break-words">{event.name}</span><ChevronRight className="size-5 shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Dialog>
        )
      )}

      {data.events.length > 1 && (
        <details className="group rounded-2xl border bg-card px-4">
          <summary className="flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 py-2 text-base font-semibold">
            Filter by event <span className="font-normal text-muted-foreground">{expenseEventFilterLabel(eventIds.length)}</span>
            <ChevronDown className="ml-auto size-5 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <fieldset className="max-h-72 space-y-1 overflow-y-auto border-t py-2">
            <legend className="sr-only">Choose one or more events</legend>
            <Button type="button" variant="ghost" size="touch" aria-pressed={!eventIds.length} onClick={() => setSelectedEvents([])}>All events</Button>
            {data.events.map(event => (
              <label key={event.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 text-base hover:bg-muted">
                <input type="checkbox" className="size-5 shrink-0 accent-[#642f39]" checked={eventIds.includes(event.id)} onChange={e => {
                  const checked = e.target.checked
                  setSelectedEvents(current => checked ? [...current, event.id] : current.filter(id => id !== event.id))
                }} />
                <span className="min-w-0 break-words">{event.name}</span>
              </label>
            ))}
          </fieldset>
        </details>
      )}

      <section aria-label="Expense totals" className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-2xl border bg-card p-4">
          <p className="text-base text-muted-foreground">Total recorded</p>
          <p className="break-words text-2xl font-bold">{formatTotals(totals)}</p>
        </div>
        <div className="min-w-0 rounded-2xl border bg-card p-4">
          <p className="text-base text-muted-foreground">Paid, including advances</p>
          <p className="break-words text-2xl font-bold">{formatTotals(paid)}</p>
        </div>
      </section>

      {filtered.length > 0 && (
        <section aria-labelledby="family-expense-heading" className="space-y-3 rounded-2xl border bg-card p-4">
          <h2 id="family-expense-heading" className="text-2xl font-bold">Family expense summary</h2>
          <p className="text-base text-muted-foreground">Each cost share includes pending expenses. Paid includes recorded advances.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {familyTotals.families.map(({ family, paid, share }) => (
              <div key={family} className="min-w-0 space-y-1 rounded-xl border p-3">
                <h3 className="break-words text-lg font-bold">{data.families[family]}</h3>
                <p className="break-words">Paid <strong>{formatTotals(paid)}</strong></p>
                <p className="break-words">Cost share <strong>{formatTotals(share)}</strong></p>
              </div>
            ))}
          </div>
          {familyTotals.unassigned.length > 0 && <p className="break-words text-base text-muted-foreground">Unassigned costs <strong>{formatTotals(familyTotals.unassigned)}</strong></p>}
        </section>
      )}

      <section aria-labelledby="paid-by-heading" className="space-y-2 rounded-2xl border bg-card p-4">
        <h2 id="paid-by-heading" className="text-2xl font-bold">Who paid how much</h2>
        {paidBy.length ? (
          <ul className="divide-y">
            {paidBy.map(({ payer, totals }) => (
              <li key={payer ?? ""} className="flex min-h-12 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                <span className="min-w-0 break-words text-lg font-semibold">{payer ?? "Payer name not recorded"}</span>
                <span className="min-w-0 break-words text-lg font-bold tabular-nums">{formatTotals(totals)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-base text-muted-foreground">No payments recorded yet.</p>}
      </section>

      <section aria-labelledby="expense-list-heading" className="space-y-3">
        <h2 id="expense-list-heading" className="text-2xl font-bold">Expense list</h2>
        {data.expenses.length > 0 && (
          <div className="relative max-w-lg">
            <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground" aria-hidden="true" />
            <Input type="search" aria-label="Search expenses" placeholder="Search by expense, payer, or event"
              className="h-12 pl-10 text-base" value={search} onChange={event => setSearch(event.target.value)} />
          </div>
        )}
        {expenses.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {expenses.map(expense => (
              <li key={expense.id} className="min-w-0 space-y-1 rounded-2xl border bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="min-w-0 break-words text-lg font-bold">{expense.title}</p>
                  <p className="min-w-0 break-words text-lg font-bold">{formatCurrency(expense.amount, expense.currency)}</p>
                </div>
                <p className="break-words text-base text-muted-foreground">
                  {[expensePayerName(expense.paidBy), EXPENSE_PAYMENT_LABELS[expense.paymentStatus] ?? expense.paymentStatus].filter(Boolean).join(" · ")}
                </p>
                {expenseFamilySummary(expense, data.families) && <p className="break-words text-base text-muted-foreground">{expenseFamilySummary(expense, data.families)}</p>}
                <p className="break-words text-base text-muted-foreground">
                  {[expense.category, formatDateShort(expense.date)].filter(Boolean).join(" · ")}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                  <Link href={`/events/${expense.eventId}/budget`} className="inline-flex min-h-12 items-center gap-1 font-semibold text-[#642f39] hover:underline">
                    <span className="min-w-0 break-words">{expense.eventName}</span><ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                  </Link>
                  {data.role !== "VIEWER" && <Button asChild size="touch" variant="ghost"><Link href={`/events/${expense.eventId}/budget?edit=${expense.id}`} aria-label={`Edit ${expense.title}`}><Pencil /> Edit</Link></Button>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="rounded-2xl border border-dashed bg-card p-5 text-base text-muted-foreground">{data.expenses.length ? "No expenses match your filters." : "No expenses recorded yet."}</p>}
      </section>
    </div>
  )
}
