"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Plus, Receipt, Pencil, Trash2, SlidersHorizontal } from "lucide-react"
import { toast } from "sonner"
import { EXPENSE_FAMILIES, EXPENSE_PAYMENT_LABELS, expenseFamilySummary, expenseTotalsByCurrency, hasRecordedPayment, normalizeExpenseAmount, type ExpenseFamily, type ExpenseFamilyFields, type ExpenseFamilyLabels } from "@gettinhitched/types"
import { createExpense, updateExpense, deleteExpense, createCategory } from "@/actions/budget"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogDescription, DialogHeader, DialogTitle, SheetContent } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { formatCurrency, formatDateShort, parseAmount } from "@/lib/utils"

const statuses = EXPENSE_PAYMENT_LABELS

type Category = { id: string; name: string; color: string }
type Expense = ExpenseFamilyFields & {
  id: string
  title: string
  amount: string
  currency: string
  description: string | null
  categoryId: string | null
  category: Category | null
  vendorName: string | null
  vendor: { name: string } | null
  paidBy: string | null
  notes: string | null
  expenseDate: Date | null
  paymentStatus: string
}

const fieldClass = "mt-1 h-12 text-base"
const selectClass = "mt-1 min-h-12 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline focus-visible:outline-[#642f39]"
const defaultFamily: ExpenseFamilyFields = { payingFamily: null, splitBetweenFamilies: false }
const initialExpense = { title: "", amount: "", categoryId: "", vendorName: "", paidBy: "", notes: "", expenseDate: "", paymentStatus: "PENDING", ...defaultFamily }

function expenseForm(expense: Expense | null) {
  return expense ? {
    title: expense.title,
    amount: expense.amount,
    categoryId: expense.categoryId ?? "",
    vendorName: expense.vendorName ?? "",
    paidBy: expense.paidBy ?? "",
    payingFamily: expense.payingFamily,
    splitBetweenFamilies: expense.splitBetweenFamilies,
    notes: expense.notes ?? "",
    expenseDate: expense.expenseDate ? new Date(expense.expenseDate).toISOString().slice(0, 10) : "",
    paymentStatus: expense.paymentStatus,
  } : initialExpense
}

export function BudgetClient({ eventId, currency, budget, categories, expenses, role, startAdding, editExpenseId, families }: {
  eventId: string
  currency: string
  budget: string | null
  categories: Category[]
  expenses: Expense[]
  role: string
  startAdding: boolean
  editExpenseId?: string
  families: ExpenseFamilyLabels
}) {
  const router = useRouter()
  const canEdit = role !== "VIEWER"
  const [editing, setEditing] = useState<Expense | null>(() => canEdit ? expenses.find(expense => expense.id === editExpenseId) ?? null : null)
  const [formOpen, setFormOpen] = useState(canEdit && (startAdding || editing !== null))
  const [removing, setRemoving] = useState<Expense | null>(null)
  const [form, setForm] = useState(() => expenseForm(editing))
  const [formError, setFormError] = useState("")
  const [busy, setBusy] = useState(false)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categoryName, setCategoryName] = useState("")
  const [categoryColor, setCategoryColor] = useState("#C9A96E")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [paymentFilter, setPaymentFilter] = useState("")
  const totals = expenseTotalsByCurrency(expenses)
  const paid = expenseTotalsByCurrency(expenses.filter(expense => hasRecordedPayment(expense.paymentStatus)))
  const eventBudget = parseAmount(budget)
  const amountInBudgetCurrency = totals.find(total => total.currency === currency)?.amount ?? 0
  const filtered = expenses.filter(expense => (!categoryFilter || expense.categoryId === categoryFilter) && (!paymentFilter || expense.paymentStatus === paymentFilter))

  function closeForm() {
    setFormOpen(false)
    if (startAdding || editExpenseId) router.replace(`/events/${eventId}/budget`, { scroll: false })
  }

  function openForm(expense: Expense | null) {
    setEditing(expense)
    setForm(expenseForm(expense))
    setFormError("")
    setFormOpen(true)
  }

  function change<Field extends keyof typeof initialExpense>(field: Field, value: (typeof initialExpense)[Field]) {
    setForm(current => ({ ...current, [field]: value }))
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const amount = normalizeExpenseAmount(form.amount)
    if (!amount) { setFormError("Enter an amount greater than 0."); return }
    setFormError("")
    setBusy(true)
    try {
      const data = { ...form, amount, categoryId: form.categoryId || null, expenseDate: form.expenseDate || null }
      const result = editing ? await updateExpense(editing.id, eventId, data) : await createExpense(eventId, data)
      if (result.error) { setFormError(result.error); return }
      closeForm()
      toast.success(editing ? "Expense updated" : "Expense added")
    } catch {
      setFormError("We couldn’t save the expense. Please try again.")
    } finally { setBusy(false) }
  }

  async function remove() {
    if (!removing || busy) return
    setBusy(true)
    try {
      const result = await deleteExpense(removing.id, eventId)
      if (result.error) { toast.error(result.error); return }
      setRemoving(null)
      toast.success("Expense removed")
    } catch { toast.error("We couldn’t remove the expense. Please try again.") }
    finally { setBusy(false) }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const result = await createCategory(eventId, { name: categoryName, color: categoryColor })
      if (result.error) { toast.error(result.error); return }
      setCategoryOpen(false)
      setCategoryName("")
      toast.success("Category added")
    } catch { toast.error("We couldn’t add the category. Please try again.") }
    finally { setBusy(false) }
  }

  return (
    <section aria-labelledby="expenses-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="expenses-heading" className="text-2xl font-bold">Expenses</h2>
        {canEdit && <Button size="touch" variant="action" onClick={() => openForm(null)}><Plus /> Add expense</Button>}
      </div>

      <div className="rounded-2xl border bg-card p-4">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <div>
            <p className="text-base text-muted-foreground">Total recorded</p>
            <p className="break-words text-2xl font-bold">{totals.length ? totals.map(total => formatCurrency(total.amount, total.currency)).join(" · ") : formatCurrency(0, currency)}</p>
          </div>
          {paid.length > 0 && <div><p className="text-base text-muted-foreground">Paid</p><p className="break-words text-xl font-bold">{paid.map(total => formatCurrency(total.amount, total.currency)).join(" · ")}</p></div>}
        </div>
        {eventBudget > 0 && (
          <div className="mt-4 space-y-2 border-t pt-3">
            <p className="text-base">Budget {formatCurrency(eventBudget, currency)} · Remaining {formatCurrency(eventBudget - amountInBudgetCurrency, currency)}</p>
            <Progress aria-label="Event budget used" value={Math.min(amountInBudgetCurrency / eventBudget * 100, 100)} />
          </div>
        )}
      </div>

      {(expenses.length > 0 || canEdit) && (
        <details className="rounded-2xl border bg-card px-4">
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-semibold"><SlidersHorizontal className="size-5" aria-hidden="true" /> Filters and categories</summary>
          <div className="grid gap-3 pb-4 sm:grid-cols-2">
            <label className="text-base font-semibold">Category
              <select className={selectClass} value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}>
                <option value="">All categories</option>
                {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="text-base font-semibold">Payment status
              <select className={selectClass} value={paymentFilter} onChange={event => setPaymentFilter(event.target.value)}>
                <option value="">All statuses</option>
                {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {canEdit && <Button size="touch" variant="outline" onClick={() => setCategoryOpen(true)}>Add category</Button>}
            {categories.some(category => expenses.some(expense => expense.categoryId === category.id)) && (
              <div className="space-y-2 sm:col-span-2">
                <p className="font-semibold">Spending by category</p>
                {categories.map(category => {
                  const categoryTotals = expenseTotalsByCurrency(expenses.filter(expense => expense.categoryId === category.id))
                  return categoryTotals.length > 0 && <p key={category.id} className="break-words">{category.name} · {categoryTotals.map(total => formatCurrency(total.amount, total.currency)).join(" · ")}</p>
                })}
              </div>
            )}
          </div>
        </details>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-6 text-center">
          <Receipt className="mx-auto mb-2 size-7 text-[#642f39]" aria-hidden="true" />
          <p className="text-lg font-bold">{expenses.length ? "No matching expenses" : "No expenses yet"}</p>
          {!expenses.length && canEdit && <p className="mt-1 text-base text-muted-foreground">Use Add expense to record your first cost.</p>}
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {filtered.map(expense => {
            const details = [expense.category?.name, expense.vendorName || expense.vendor?.name, expense.paidBy, expenseFamilySummary(expense, families), expense.expenseDate && formatDateShort(expense.expenseDate)].filter(Boolean)
            return (
              <li key={expense.id} className="min-w-0 rounded-2xl border bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="min-w-0 break-words text-lg font-bold">{expense.title}</p>
                  <p className="min-w-0 break-words text-lg font-bold">{formatCurrency(expense.amount, expense.currency)}</p>
                </div>
                <p className="mt-1 text-base text-[#594340]">{statuses[expense.paymentStatus as keyof typeof statuses] ?? expense.paymentStatus}</p>
                {details.length > 0 && <p className="mt-1 break-words text-base text-muted-foreground">{details.join(" · ")}</p>}
                {canEdit && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="touch" variant="ghost" onClick={() => openForm(expense)} aria-label={`Edit ${expense.title}`}><Pencil /> Edit</Button>
                    <Button size="touch" variant="ghost" className="text-destructive" onClick={() => setRemoving(expense)} aria-label={`Remove ${expense.title}`}><Trash2 /> Remove</Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={formOpen} onOpenChange={open => { if (!open && !busy) closeForm() }}>
        <SheetContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit expense" : "Add expense"}</DialogTitle>
            <DialogDescription>Enter the expense name and amount.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label htmlFor="expense-name" className="text-base">Expense name</Label>
              <Input id="expense-name" className={fieldClass} required placeholder="Venue deposit" value={form.title} onChange={event => change("title", event.target.value)} />
            </div>
            <div>
              <Label htmlFor="expense-amount" className="text-base">Amount ({editing?.currency ?? currency})</Label>
              <Input id="expense-amount" className={fieldClass} required inputMode="decimal" placeholder="0.00" value={form.amount} onChange={event => change("amount", event.target.value)} />
            </div>
            <details open={editing ? true : undefined} className="rounded-xl border px-3">
              <summary className="min-h-12 cursor-pointer py-3 font-semibold">Family payment and split</summary>
              <div className="space-y-3 pb-3">
                <label className="block font-medium">Which family paid?
                  <select className={selectClass} value={form.payingFamily ?? ""} onChange={event => change("payingFamily", (event.target.value || null) as ExpenseFamily | null)}>
                    <option value="">Family not recorded</option>
                    {EXPENSE_FAMILIES.map(family => <option key={family} value={family}>{families[family]}</option>)}
                  </select>
                </label>
                <label className="block font-medium">How should this cost be shared?
                  <select className={selectClass} value={form.splitBetweenFamilies ? "split" : "single"} onChange={event => change("splitBetweenFamilies", event.target.value === "split")}>
                    <option value="single">Do not split</option>
                    <option value="split">Split 50/50</option>
                  </select>
                </label>
              </div>
            </details>
            <details open={editing ? true : undefined} className="rounded-xl border px-3">
              <summary className="min-h-12 cursor-pointer py-3 font-semibold">More details</summary>
              <div className="grid gap-3 pb-3 sm:grid-cols-2">
                <label className="font-medium">Payment status
                  <select className={selectClass} value={form.paymentStatus} onChange={event => change("paymentStatus", event.target.value)}>
                    {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <label className="font-medium">Category
                  <select className={selectClass} value={form.categoryId} onChange={event => change("categoryId", event.target.value)}>
                    <option value="">Choose a category</option>
                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
                <label className="font-medium">Vendor<Input className={fieldClass} value={form.vendorName} onChange={event => change("vendorName", event.target.value)} /></label>
                <label className="font-medium">Who paid<Input className={fieldClass} value={form.paidBy} onChange={event => change("paidBy", event.target.value)} /></label>
                <label className="font-medium">Date<Input type="date" className={fieldClass} value={form.expenseDate} onChange={event => change("expenseDate", event.target.value)} /></label>
                <label className="font-medium sm:col-span-2">Notes<Textarea className="mt-1 text-base" value={form.notes} onChange={event => change("notes", event.target.value)} /></label>
              </div>
            </details>
            {formError && <p role="alert" className="text-base text-destructive">{formError}</p>}
            <Button type="submit" variant="action" size="touch" className="w-full" disabled={busy}>{busy ? "Saving…" : "Save expense"}</Button>
          </form>
        </SheetContent>
      </Dialog>

      <Dialog open={!!removing} onOpenChange={open => { if (!open && !busy) setRemoving(null) }}>
        <SheetContent>
          <DialogHeader>
            <DialogTitle>Remove expense?</DialogTitle>
            <DialogDescription>{removing?.title} will be removed from this event.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <Button size="touch" variant="outline" disabled={busy} onClick={() => setRemoving(null)}>Cancel</Button>
            <Button size="touch" variant="destructive" disabled={busy} onClick={remove}>Remove</Button>
          </div>
        </SheetContent>
      </Dialog>

      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <SheetContent>
          <DialogHeader><DialogTitle>Add category</DialogTitle></DialogHeader>
          <form onSubmit={addCategory} className="space-y-3">
            <label className="font-medium">Category name<Input className={fieldClass} required value={categoryName} onChange={event => setCategoryName(event.target.value)} /></label>
            <label className="block font-medium">Color<Input type="color" className={fieldClass} value={categoryColor} onChange={event => setCategoryColor(event.target.value)} /></label>
            <Button size="touch" variant="action" className="w-full" disabled={busy}>Save category</Button>
          </form>
        </SheetContent>
      </Dialog>
    </section>
  )
}
