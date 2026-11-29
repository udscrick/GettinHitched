import { useCallback, useEffect, useRef, useState } from "react"
import { Alert, ScrollView, Text, View } from "react-native"
import { Redirect, Stack, useLocalSearchParams } from "expo-router"
import { EXPENSE_FAMILIES, EXPENSE_PAYMENT_LABELS, expenseFamilyLabels, expenseFamilySummary, expenseTotalsByCurrency, hasRecordedPayment, normalizeExpenseAmount, type ExpenseFamilyFields } from "@gettinhitched/types"
import { useApp } from "../../contexts/AppContext"
import { budgetApi, type Expense } from "../../lib/api"
import { Action, Field, FormSheet, Loading, colors, ui, useFocusedData } from "../../components/planning"
import { AllExpensesScreen } from "../../components/AllExpensesScreen"

const statuses = EXPENSE_PAYMENT_LABELS
const defaultFamily: ExpenseFamilyFields = { payingFamily: null, splitBetweenFamilies: false }
const initial = { title: "", amount: "", categoryId: "", paidBy: "", vendorName: "", expenseDate: "", notes: "", paymentStatus: "PENDING", ...defaultFamily }

function money(amount: string | number, currency: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number.parseFloat(String(amount)) || 0)
}

export default function ExpensesScreen() {
  const { eventId, add, edit } = useLocalSearchParams<{ eventId?: string; add?: string; edit?: string }>()
  return eventId ? <EventExpensesScreen key={`${eventId}:${add ?? ""}:${edit ?? ""}`} eventId={eventId} startAdding={add === "1"} editExpenseId={edit} /> : <AllExpensesScreen />
}

function EventExpensesScreen({ eventId, startAdding, editExpenseId }: { eventId: string; startAdding: boolean; editExpenseId?: string }) {
  const { user, isLoading, wedding, events, role } = useApp()
  const event = events.find(item => item.id === eventId)
  const { data, error, loading, refreshing, reload } = useFocusedData(user ? eventId : null, budgetApi.get)
  const [edit, setEdit] = useState<Expense | null>(null)
  const [open, setOpen] = useState(startAdding)
  const [details, setDetails] = useState(false)
  const [familyOpen, setFamilyOpen] = useState(false)
  const [form, setForm] = useState(initial)
  const [formError, setFormError] = useState("")
  const [busy, setBusy] = useState(false)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const [categoryName, setCategoryName] = useState("")
  const [message, setMessage] = useState("")
  const openedLinkedExpense = useRef(false)
  const canEdit = Boolean(role && role !== "VIEWER")
  const expenses = data?.expenses ?? []
  const categories = data?.categories ?? []
  const currency = wedding?.currency ?? "INR"
  const families = expenseFamilyLabels(wedding?.partnerOneName, wedding?.partnerTwoName)
  const totals = expenseTotalsByCurrency(expenses)
  const paid = expenseTotalsByCurrency(expenses.filter(expense => hasRecordedPayment(expense.paymentStatus)))
  const budget = Number.parseFloat(event?.eventBudget ?? "") || 0
  const used = totals.find(total => total.currency === currency)?.amount ?? 0

  const selectExpense = useCallback((expense: Expense | null) => {
    setEdit(expense)
    setForm(expense ? {
      title: expense.title, amount: expense.amount, categoryId: expense.categoryId ?? "",
      paidBy: expense.paidBy ?? "", vendorName: expense.vendorName ?? "",
      payingFamily: expense.payingFamily ?? null, splitBetweenFamilies: expense.splitBetweenFamilies ?? false,
      expenseDate: expense.expenseDate?.slice(0, 10) ?? "", notes: expense.notes ?? "", paymentStatus: expense.paymentStatus,
    } : initial)
    setDetails(Boolean(expense))
    setFamilyOpen(Boolean(expense))
    setFormError("")
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!canEdit || !editExpenseId || openedLinkedExpense.current) return
    const expense = data?.expenses.find(item => item.id === editExpenseId)
    if (!expense) return
    openedLinkedExpense.current = true
    selectExpense(expense)
  }, [canEdit, data, editExpenseId, selectExpense])

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  function change<Field extends keyof typeof initial>(field: Field, value: (typeof initial)[Field]) {
    setForm(current => ({ ...current, [field]: value }))
  }

  async function save() {
    if (busy) return
    if (!form.title.trim()) { setFormError("Enter an expense name."); return }
    const amount = normalizeExpenseAmount(form.amount)
    if (!amount) { setFormError("Enter an amount greater than 0."); return }
    setBusy(true)
    setFormError("")
    try {
      const payload = {
        ...form, title: form.title.trim(), amount, categoryId: form.categoryId || null,
        expenseDate: form.expenseDate.trim() || null,
      }
      if (edit) await budgetApi.updateExpense(eventId, edit.id, payload)
      else await budgetApi.createExpense(eventId, payload)
      setMessage(edit ? "Expense updated." : "Expense added.")
      setOpen(false)
      reload()
    } catch (failure) { setFormError((failure as Error).message) }
    finally { setBusy(false) }
  }

  function remove(expense: Expense) {
    Alert.alert("Remove expense?", `${expense.title} will be removed from this event.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => {
        try { await budgetApi.deleteExpense(eventId, expense.id); setMessage("Expense removed."); reload() }
        catch (failure) { Alert.alert("Couldn’t remove expense", (failure as Error).message) }
      } },
    ])
  }

  async function saveCategory() {
    if (busy) return
    if (!categoryName.trim()) { setFormError("Enter a category name."); return }
    setBusy(true)
    setFormError("")
    try {
      await budgetApi.createCategory(eventId, { name: categoryName.trim() })
      setCategoryOpen(false)
      setMessage("Category added.")
      reload()
    } catch (failure) { setFormError((failure as Error).message) }
    finally { setBusy(false) }
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Expenses", headerBackTitle: "Event plan" }} />
      <View style={ui.hero}>
        <Text accessibilityRole="header" style={ui.heading}>Expenses</Text>
        {event && <Text style={ui.text}>{event.name}</Text>}
      </View>
      {canEdit && <Action title="Add expense" onPress={() => selectExpense(null)} />}
      {message ? <Text accessibilityLiveRegion="polite" style={[ui.text, { color: colors.green }]}>{message}</Text> : null}
      <Loading loading={loading} error={error} retry={reload} refreshing={refreshing} label="Loading expenses…" />
      {data && (
        <View style={ui.card}>
          <Text style={ui.text}>Total recorded</Text>
          <Text style={ui.heading}>{totals.length ? totals.map(total => money(total.amount, total.currency)).join(" · ") : money(0, currency)}</Text>
          {paid.length > 0 && <Text style={ui.text}>Paid {paid.map(total => money(total.amount, total.currency)).join(" · ")}</Text>}
          {budget > 0 && <Text style={ui.text}>Budget {money(budget, currency)} · Remaining {money(budget - used, currency)}</Text>}
        </View>
      )}
      {data && expenses.length === 0 && <View style={ui.card}><Text style={ui.label}>No expenses yet</Text>{canEdit && <Text style={ui.text}>Use Add expense to record your first cost.</Text>}</View>}
      {expenses.map(expense => (
        <View key={expense.id} style={ui.card}>
          <View style={[ui.row, { justifyContent: "space-between" }]}>
            <Text style={[ui.label, { flexShrink: 1 }]}>{expense.title}</Text>
            <Text style={ui.label}>{money(expense.amount, expense.currency)}</Text>
          </View>
          <Text style={ui.text}>{statuses[expense.paymentStatus as keyof typeof statuses] ?? expense.paymentStatus}</Text>
          {expenseFamilySummary(expense, families) && <Text style={ui.text}>{expenseFamilySummary(expense, families)}</Text>}
          {[expense.category?.name, expense.vendorName || expense.vendor?.name, expense.paidBy, expense.expenseDate?.slice(0, 10)].filter(Boolean).length > 0 && (
            <Text style={ui.text}>{[expense.category?.name, expense.vendorName || expense.vendor?.name, expense.paidBy, expense.expenseDate?.slice(0, 10)].filter(Boolean).join(" · ")}</Text>
          )}
          {canEdit && <View style={ui.row}><Action title="Edit expense" variant="secondary" onPress={() => selectExpense(expense)} /><Action title="Remove" variant="danger" onPress={() => remove(expense)} /></View>}
        </View>
      ))}
      {canEdit && <Action title="Add category" variant="secondary" onPress={() => { setFormError(""); setCategoryName(""); setCategoryOpen(true) }} />}
      <FormSheet open={open && canEdit} title={edit ? "Edit expense" : "Add expense"} busy={busy} onCancel={() => setOpen(false)}>
        <Field label="Expense name" autoFocus={!edit} placeholder="Venue deposit" value={form.title} onChangeText={value => change("title", value)} />
        <Field label={`Amount (${edit?.currency ?? currency})`} placeholder="0.00" keyboardType="decimal-pad" value={form.amount} onChangeText={value => change("amount", value)} />
        <Action title="Family payment and split" variant="secondary" selected={familyOpen} onPress={() => setFamilyOpen(current => !current)} />
        {familyOpen && (
          <View style={ui.card}>
            <Text style={ui.label}>Which family paid?</Text>
            {[null, ...EXPENSE_FAMILIES].map(family => (
              <Action key={family ?? "unassigned"} title={family ? families[family] : "Family not recorded"}
                variant={form.payingFamily === family ? "primary" : "secondary"} selected={form.payingFamily === family} onPress={() => change("payingFamily", family)} />
            ))}
            <Text style={ui.label}>How should this cost be shared?</Text>
            <View style={ui.row}>
              <Action title="Do not split" variant={!form.splitBetweenFamilies ? "primary" : "secondary"} selected={!form.splitBetweenFamilies} onPress={() => change("splitBetweenFamilies", false)} />
              <Action title="Split 50/50" variant={form.splitBetweenFamilies ? "primary" : "secondary"} selected={form.splitBetweenFamilies} onPress={() => change("splitBetweenFamilies", true)} />
            </View>
          </View>
        )}
        <Action title={details ? "Hide details" : "More details"} variant="secondary" selected={details} onPress={() => setDetails(current => !current)} />
        {details && (
          <>
            <Text style={ui.label}>Payment status</Text>
            <View style={ui.row}>{Object.entries(statuses).map(([value, label]) => <Action key={value} title={label} selected={form.paymentStatus === value} variant={form.paymentStatus === value ? "primary" : "secondary"} onPress={() => change("paymentStatus", value)} />)}</View>
            {categories.length > 0 && <>
              <Text style={ui.label}>Category</Text>
              <View style={ui.row}>
                {[{ id: "", name: "No category" }, ...categories].map(category => <Action key={category.id} title={category.name} selected={form.categoryId === category.id} variant={form.categoryId === category.id ? "primary" : "secondary"} onPress={() => change("categoryId", category.id)} />)}
              </View>
            </>}
            <Field label="Vendor" value={form.vendorName} onChangeText={value => change("vendorName", value)} />
            <Field label="Who paid" value={form.paidBy} onChangeText={value => change("paidBy", value)} />
            <Field label="Date" placeholder="YYYY-MM-DD" value={form.expenseDate} onChangeText={value => change("expenseDate", value)} />
            <Field label="Notes" value={form.notes} onChangeText={value => change("notes", value)} multiline />
          </>
        )}
        {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
        <Action title={busy ? "Saving…" : "Save expense"} onPress={save} disabled={busy} />
      </FormSheet>
      <FormSheet open={categoryOpen && canEdit} title="Add category" busy={busy} onCancel={() => setCategoryOpen(false)}>
        <Field label="Category name" value={categoryName} onChangeText={setCategoryName} />
        {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
        <Action title={busy ? "Saving…" : "Save category"} onPress={saveCategory} disabled={busy} />
      </FormSheet>
    </ScrollView>
  )
}
