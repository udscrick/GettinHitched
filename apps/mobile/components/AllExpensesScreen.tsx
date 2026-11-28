import { useState } from "react"
import { FlatList, Text, View } from "react-native"
import { Redirect, useRouter } from "expo-router"
import { Receipt } from "lucide-react-native"
import {
  EXPENSE_PAYMENT_LABELS, expensePayerName, expenseTotalsByCurrency, hasRecordedPayment,
  paidTotalsByPerson, searchWeddingExpenses,
} from "@gettinhitched/types"
import { useApp } from "../contexts/AppContext"
import { expensesApi } from "../lib/api"
import { Action, Field, FormSheet, Loading, Tile, colors, ui, useFocusedData } from "./planning"

function money(value: string | number, currency: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number.parseFloat(String(value)) || 0)
}

export function AllExpensesScreen() {
  const { user, isLoading } = useApp()
  const router = useRouter()
  const { data, error, loading, refreshing, reload } = useFocusedData(user?.id ?? null, expensesApi.list)
  const [search, setSearch] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const expenses = data?.expenses ?? []
  const events = data?.events ?? []
  const paidEntries = expenses.filter(expense => hasRecordedPayment(expense.paymentStatus))
  const byPerson = paidTotalsByPerson(expenses)
  const visible = searchWeddingExpenses(expenses, search)

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  function formatTotals(totals: ReturnType<typeof expenseTotalsByCurrency>) {
    return totals.length ? totals.map(total => money(total.amount, total.currency)).join(" · ") : money(0, data?.currency ?? "INR")
  }

  function openEvent(eventId: string, add = false) {
    setPickerOpen(false)
    router.push({ pathname: "/events/[eventId]/expenses", params: { eventId, ...(add ? { add: "1" } : {}) } })
  }

  return (
    <View style={ui.screen}>
      <FlatList data={visible} keyExtractor={expense => expense.id} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={ui.hero}>
              <Text accessibilityRole="header" style={ui.heading}>All expenses</Text>
              <Text style={ui.text}>Expenses from every wedding event.</Text>
            </View>
            {data && data.role !== "VIEWER" && events.length > 0 && (
              <Action title="Add expense" onPress={() => events.length === 1 ? openEvent(events[0].id, true) : setPickerOpen(true)} />
            )}
            <Loading loading={isLoading || loading} error={error} retry={reload} refreshing={refreshing} label="Loading all expenses…" />
            {data && (
              <>
                <View style={ui.card}>
                  <Text style={ui.text}>Total recorded</Text>
                  <Text style={ui.heading}>{formatTotals(expenseTotalsByCurrency(expenses))}</Text>
                  <Text style={ui.text}>Paid, including advances</Text>
                  <Text style={ui.heading}>{formatTotals(expenseTotalsByCurrency(paidEntries))}</Text>
                </View>
                <View style={ui.card}>
                  <Text accessibilityRole="header" style={ui.heading}>Who paid how much</Text>
                  {byPerson.length > 0 ? byPerson.map(entry => (
                    <View key={entry.payer ?? ""} style={[ui.row, { justifyContent: "space-between", minHeight: 48 }]}>
                      <Text style={[ui.label, { flexShrink: 1 }]}>{entry.payer ?? "Payer not recorded"}</Text>
                      <Text style={[ui.label, { flexShrink: 1 }]}>{formatTotals(entry.totals)}</Text>
                    </View>
                  )) : <Text style={ui.text}>No payments recorded yet.</Text>}
                </View>
                <Text accessibilityRole="header" style={ui.heading}>Expense list</Text>
                {expenses.length > 0 && <Field label="Search expenses" placeholder="Expense, payer, or event" value={search} onChangeText={setSearch} />}
              </>
            )}
          </View>
        }
        ListEmptyComponent={data ? <View style={ui.card}><Text style={ui.text}>{expenses.length ? "No expenses match your search." : "No expenses recorded yet."}</Text></View> : null}
        renderItem={({ item }) => (
          <View style={ui.card}>
            <View style={[ui.row, { justifyContent: "space-between" }]}>
              <Text style={[ui.label, { flexShrink: 1 }]}>{item.title}</Text>
              <Text style={[ui.label, { flexShrink: 1 }]}>{money(item.amount, item.currency)}</Text>
            </View>
            <Text style={ui.text}>{expensePayerName(item.paidBy) ?? "Payer not recorded"} · {EXPENSE_PAYMENT_LABELS[item.paymentStatus] ?? item.paymentStatus}</Text>
            <Text style={ui.text}>{[item.category, new Date(item.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })].filter(Boolean).join(" · ")}</Text>
            <Action title={item.eventName} variant="secondary" onPress={() => openEvent(item.eventId)} />
          </View>
        )}
      />
      <FormSheet open={pickerOpen} title="Choose an event" onCancel={() => setPickerOpen(false)}>
        <Text style={ui.text}>Pick the event this expense belongs to.</Text>
        {events.map(event => <Tile key={event.id} title={event.name} icon={<Receipt size={24} color={colors.accent} />} onPress={() => openEvent(event.id, true)} />)}
      </FormSheet>
    </View>
  )
}
