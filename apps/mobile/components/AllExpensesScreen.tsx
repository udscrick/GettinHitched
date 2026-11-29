import { useState } from "react"
import { FlatList, Pressable, Text, View } from "react-native"
import { Redirect, useRouter } from "expo-router"
import { Check, ChevronDown, Receipt } from "lucide-react-native"
import {
  EXPENSE_PAYMENT_LABELS, expenseEventFilterLabel, expenseFamilyLabels, expenseFamilySummary, expensePayerName,
  expenseTotalsByCurrency, expenseTotalsByFamily, filterExpensesByEvents, hasRecordedPayment, paidTotalsByPerson, searchWeddingExpenses,
} from "@gettinhitched/types"
import { useApp } from "../contexts/AppContext"
import { expensesApi } from "../lib/api"
import { Action, Field, FormSheet, Loading, Tile, colors, ui, useFocusedData } from "./planning"

function money(value: string | number, currency: string) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number.parseFloat(String(value)) || 0)
}

export function AllExpensesScreen() {
  const { user, wedding, isLoading } = useApp()
  const router = useRouter()
  const { data, error, loading, refreshing, reload } = useFocusedData(user?.id ?? null, expensesApi.list)
  const [search, setSearch] = useState("")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [selectedEvents, setSelectedEvents] = useState<string[]>([])
  const expenses = data?.expenses ?? []
  const events = data?.events ?? []
  const eventIds = selectedEvents.filter(id => events.some(event => event.id === id))
  const filtered = filterExpensesByEvents(expenses, eventIds)
  const paidEntries = filtered.filter(expense => hasRecordedPayment(expense.paymentStatus))
  const byPerson = paidTotalsByPerson(filtered)
  const families = data?.families ?? expenseFamilyLabels(wedding?.partnerOneName, wedding?.partnerTwoName)
  const familyTotals = expenseTotalsByFamily(filtered)
  const visible = searchWeddingExpenses(filtered, search)
  const eventForAdd = events.length === 1 ? events[0].id : eventIds.length === 1 ? eventIds[0] : null

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  function formatTotals(totals: ReturnType<typeof expenseTotalsByCurrency>) {
    return totals.length ? totals.map(total => money(total.amount, total.currency)).join(" · ") : money(0, data?.currency ?? "INR")
  }

  function openEvent(eventId: string, options: { add?: string; edit?: string } = {}) {
    setPickerOpen(false)
    router.push({ pathname: "/events/[eventId]/expenses", params: { eventId, ...options } })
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
              <Action title="Add expense" onPress={() => eventForAdd ? openEvent(eventForAdd, { add: "1" }) : setPickerOpen(true)} />
            )}
            <Loading loading={isLoading || loading} error={error} retry={reload} refreshing={refreshing} label="Loading all expenses…" />
            {data && (
              <>
                {events.length > 1 && (
                  <View style={ui.card}>
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: filterOpen }} onPress={() => setFilterOpen(current => !current)}
                      style={[ui.row, { minHeight: 50 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={ui.label}>Filter by event</Text>
                        <Text style={ui.text}>{expenseEventFilterLabel(eventIds.length)}</Text>
                      </View>
                      <ChevronDown color={colors.accent} size={22} style={{ transform: [{ rotate: filterOpen ? "180deg" : "0deg" }] }} />
                    </Pressable>
                    {filterOpen && (
                      <>
                        <Action title="All events" variant="secondary" selected={!eventIds.length} onPress={() => setSelectedEvents([])} />
                        {events.map(event => {
                          const checked = eventIds.includes(event.id)
                          return <Pressable key={event.id} accessibilityRole="checkbox" accessibilityState={{ checked }}
                            onPress={() => setSelectedEvents(current => checked ? current.filter(id => id !== event.id) : [...current, event.id])}
                            style={[ui.row, { minHeight: 50, paddingHorizontal: 8 }]}>
                            <View style={{ borderWidth: 1, borderRadius: 4, borderColor: colors.accent, backgroundColor: checked ? colors.accent : colors.card, width: 23, height: 23, alignItems: "center", justifyContent: "center" }}>
                              {checked && <Check color={colors.card} size={18} />}
                            </View>
                            <Text style={[ui.label, { flex: 1 }]}>{event.name}</Text>
                          </Pressable>
                        })}
                        <Action title="Done" variant="secondary" onPress={() => setFilterOpen(false)} />
                      </>
                    )}
                  </View>
                )}
                <View style={ui.card}>
                  <Text style={ui.text}>Total recorded</Text>
                  <Text style={ui.heading}>{formatTotals(expenseTotalsByCurrency(filtered))}</Text>
                  <Text style={ui.text}>Paid, including advances</Text>
                  <Text style={ui.heading}>{formatTotals(expenseTotalsByCurrency(paidEntries))}</Text>
                </View>
                {filtered.length > 0 && (
                  <View style={ui.card}>
                    <Text accessibilityRole="header" style={ui.heading}>Family expense summary</Text>
                    <Text style={ui.text}>Each cost share includes pending expenses. Paid includes recorded advances.</Text>
                    {familyTotals.families.map(({ family, paid, share }) => (
                      <View key={family} style={ui.card}>
                        <Text style={ui.label}>{families[family]}</Text>
                        <Text style={ui.text}>Paid {formatTotals(paid)}</Text>
                        <Text style={ui.text}>Cost share {formatTotals(share)}</Text>
                      </View>
                    ))}
                    {familyTotals.unassigned.length > 0 && <Text style={ui.text}>Unassigned costs {formatTotals(familyTotals.unassigned)}</Text>}
                  </View>
                )}
                <View style={ui.card}>
                  <Text accessibilityRole="header" style={ui.heading}>Who paid how much</Text>
                  {byPerson.length > 0 ? byPerson.map(entry => (
                    <View key={entry.payer ?? ""} style={[ui.row, { justifyContent: "space-between", minHeight: 48 }]}>
                      <Text style={[ui.label, { flexShrink: 1 }]}>{entry.payer ?? "Payer name not recorded"}</Text>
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
        ListEmptyComponent={data ? <View style={ui.card}><Text style={ui.text}>{expenses.length ? "No expenses match your filters." : "No expenses recorded yet."}</Text></View> : null}
        renderItem={({ item }) => (
          <View style={ui.card}>
            <View style={[ui.row, { justifyContent: "space-between" }]}>
              <Text style={[ui.label, { flexShrink: 1 }]}>{item.title}</Text>
              <Text style={[ui.label, { flexShrink: 1 }]}>{money(item.amount, item.currency)}</Text>
            </View>
            <Text style={ui.text}>{[expensePayerName(item.paidBy), EXPENSE_PAYMENT_LABELS[item.paymentStatus] ?? item.paymentStatus].filter(Boolean).join(" · ")}</Text>
            {expenseFamilySummary(item, families) && <Text style={ui.text}>{expenseFamilySummary(item, families)}</Text>}
            <Text style={ui.text}>{[item.category, new Date(item.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })].filter(Boolean).join(" · ")}</Text>
            <View style={ui.row}>
              <Action title={item.eventName} variant="secondary" onPress={() => openEvent(item.eventId)} />
              {data?.role && data.role !== "VIEWER" && <Action title="Edit expense" variant="secondary" onPress={() => openEvent(item.eventId, { edit: item.id })} />}
            </View>
          </View>
        )}
      />
      <FormSheet open={pickerOpen} title="Choose an event" onCancel={() => setPickerOpen(false)}>
        <Text style={ui.text}>Pick the event this expense belongs to.</Text>
        {events.map(event => <Tile key={event.id} title={event.name} icon={<Receipt size={24} color={colors.accent} />} onPress={() => openEvent(event.id, { add: "1" })} />)}
      </FormSheet>
    </View>
  )
}
