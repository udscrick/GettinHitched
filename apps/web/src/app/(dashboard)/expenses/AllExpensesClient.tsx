"use client"

import { useState } from "react"
import { NavigationLink as Link } from "@/components/layout/PageNavigation"
import { ChevronRight, Plus, Search } from "lucide-react"
import {
  EXPENSE_PAYMENT_LABELS, expensePayerName, expenseTotalsByCurrency, hasRecordedPayment,
  paidTotalsByPerson, searchWeddingExpenses, type WeddingExpenses,
} from "@gettinhitched/types"
import { Button } from "@/components/ui/button"
import { Dialog, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, SheetContent } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { formatCurrency, formatDateShort } from "@/lib/utils"

export function AllExpensesClient({ data }: { data: WeddingExpenses }) {
  const [search, setSearch] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const paidBy = paidTotalsByPerson(data.expenses)
  const totals = expenseTotalsByCurrency(data.expenses)
  const paid = expenseTotalsByCurrency(data.expenses.filter(expense => hasRecordedPayment(expense.paymentStatus)))
  const expenses = searchWeddingExpenses(data.expenses, search)
  const formatTotals = (amounts: typeof totals) => amounts.length
    ? amounts.map(total => formatCurrency(total.amount, total.currency)).join(" · ")
    : formatCurrency(0, data.currency)
  const addHref = (eventId: string) => `/events/${eventId}/budget?add=1`

  return (
    <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
      <header className="rounded-3xl bg-[#f2e7e2] p-5 text-[#392623] sm:p-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">All expenses</h1>
        <p className="mt-2 text-base text-[#594340]">Expenses from every wedding event.</p>
      </header>

      {data.role !== "VIEWER" && data.events.length > 0 && (
        data.events.length === 1 ? (
          <Button asChild size="touch" variant="action"><Link href={addHref(data.events[0].id)}><Plus /> Add expense</Link></Button>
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

      <section aria-label="Wedding expense totals" className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-2xl border bg-card p-4">
          <p className="text-base text-muted-foreground">Total recorded</p>
          <p className="break-words text-2xl font-bold">{formatTotals(totals)}</p>
        </div>
        <div className="min-w-0 rounded-2xl border bg-card p-4">
          <p className="text-base text-muted-foreground">Paid, including advances</p>
          <p className="break-words text-2xl font-bold">{formatTotals(paid)}</p>
        </div>
      </section>

      <section aria-labelledby="paid-by-heading" className="space-y-2 rounded-2xl border bg-card p-4">
        <h2 id="paid-by-heading" className="text-2xl font-bold">Who paid how much</h2>
        {paidBy.length ? (
          <ul className="divide-y">
            {paidBy.map(({ payer, totals }) => (
              <li key={payer ?? ""} className="flex min-h-12 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                <span className="min-w-0 break-words text-lg font-semibold">{payer ?? "Payer not recorded"}</span>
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
                  {expensePayerName(expense.paidBy) ?? "Payer not recorded"} · {EXPENSE_PAYMENT_LABELS[expense.paymentStatus] ?? expense.paymentStatus}
                </p>
                <p className="break-words text-base text-muted-foreground">
                  {[expense.category, formatDateShort(expense.date)].filter(Boolean).join(" · ")}
                </p>
                <Link href={`/events/${expense.eventId}/budget`} className="inline-flex min-h-12 items-center gap-1 font-semibold text-[#642f39] hover:underline">
                  <span className="min-w-0 break-words">{expense.eventName}</span><ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="rounded-2xl border border-dashed bg-card p-5 text-base text-muted-foreground">{data.expenses.length ? "No expenses match your search." : "No expenses recorded yet."}</p>}
      </section>
    </div>
  )
}
