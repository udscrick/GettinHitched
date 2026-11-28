import { useCallback, useState } from "react"
import { Alert, ScrollView, Text, View } from "react-native"
import { useFocusEffect, useRouter } from "expo-router"
import { CalendarDays } from "lucide-react-native"
import { useApp } from "../../contexts/AppContext"
import { eventsApi, type WeddingEvent } from "../../lib/api"
import { Action, Field, FormSheet, Loading, Tile, colors, ui } from "../../components/planning"

const emptyForm = { name: "", date: "", location: "" }

export default function EventsScreen() {
  const { wedding, events, role, setActiveEventId, refreshEvents } = useApp()
  const router = useRouter()
  const canDelete = role === "OWNER" || role === "ADMIN"
  const canEdit = canDelete || role === "EDITOR"
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<WeddingEvent | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [listError, setListError] = useState("")

  const [listLoading, setListLoading] = useState(false)
  const load = useCallback((force = false) => {
    if (force) setListLoading(true)
    refreshEvents(force).then(() => setListError("")).catch((failure: Error) => setListError(failure.message))
      .finally(() => { if (force) setListLoading(false) })
  }, [refreshEvents])
  useFocusEffect(useCallback(() => { load() }, [load]))

  function openForm(event: WeddingEvent | null) {
    setEditing(event)
    setForm(event ? { name: event.name, date: event.date?.slice(0, 10) ?? "", location: event.location ?? "" } : emptyForm)
    setError("")
    setOpen(true)
  }

  async function save() {
    if (busy) return
    if (!form.name.trim()) { setError("Enter an event name."); return }
    const date = form.date.trim()
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
      setError("Enter a date in YYYY-MM-DD format.")
      return
    }
    setBusy(true)
    setError("")
    try {
      const data = { name: form.name.trim(), date: date || null, location: form.location.trim() || null }
      if (editing) await eventsApi.update(editing.id, data)
      else await eventsApi.create(data)
      setOpen(false)
      load(true)
    } catch (failure) { setError((failure as Error).message) }
    finally { setBusy(false) }
  }

  function remove(event: WeddingEvent) {
    Alert.alert("Delete event?", `${event.name} and its event records will be removed.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete event", style: "destructive", onPress: async () => {
        try { await eventsApi.delete(event.id); load(true) }
        catch (failure) { Alert.alert("Couldn’t delete event", (failure as Error).message) }
      } },
    ])
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <View style={ui.hero}>
        {wedding && <Text style={[ui.label, { color: colors.accent }]}>{wedding.partnerOneName} &amp; {wedding.partnerTwoName}</Text>}
        <Text accessibilityRole="header" style={ui.title}>Your events</Text>
        <Text style={ui.text}>Choose a wedding function to open its plan.</Text>
      </View>
      {canEdit && <Action title="Add event" variant="secondary" onPress={() => openForm(null)} />}
      <Loading error={listError} loading={false} refreshing={listLoading} retry={() => load(true)} />
      {events.length === 0 && <View style={ui.card}><Text style={ui.label}>No events yet</Text><Text style={ui.text}>{canEdit ? "Add your first wedding function to get started." : "Events will appear here when they are added."}</Text></View>}
      {events.map(event => (
        <View key={event.id} style={{ gap: 5 }}>
          <Tile
            title={event.name}
            description={[event.date ? new Date(event.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "", event.location].filter(Boolean).join(" · ") || undefined}
            icon={<CalendarDays color={colors.accent} size={24} />}
            onPress={() => {
              setActiveEventId(event.id)
              router.push({ pathname: "/events/[eventId]", params: { eventId: event.id } })
            }}
          />
          {canEdit && <View style={[ui.row, { justifyContent: "flex-end" }]}>
            <Action title="Edit event" variant="secondary" onPress={() => openForm(event)} />
            {canDelete && <Action title="Delete event" variant="danger" onPress={() => remove(event)} />}
          </View>}
        </View>
      ))}
      <FormSheet open={open} title={editing ? "Edit event" : "Add event"} busy={busy} onCancel={() => setOpen(false)}>
        <Field label="Event name" value={form.name} onChangeText={name => setForm(current => ({ ...current, name }))} />
        <Field label="Date (optional)" placeholder="YYYY-MM-DD" value={form.date} onChangeText={date => setForm(current => ({ ...current, date }))} />
        <Field label="Location (optional)" value={form.location} onChangeText={location => setForm(current => ({ ...current, location }))} />
        {error ? <Text accessibilityRole="alert" style={ui.error}>{error}</Text> : null}
        <Action title={busy ? "Saving…" : "Save event"} onPress={save} disabled={busy} />
      </FormSheet>
    </ScrollView>
  )
}
