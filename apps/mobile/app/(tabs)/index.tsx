import { useCallback, useState } from "react"
import { Alert, ScrollView, Text, View } from "react-native"
import { useFocusEffect, useRouter } from "expo-router"
import { CalendarDays } from "lucide-react-native"
import { useApp } from "../../contexts/AppContext"
import { eventsApi, type WeddingEvent } from "../../lib/api"
import { Action, Loading, Tile, colors, ui } from "../../components/planning"
import { EventFormSheet } from "../../components/EventFormSheet"

export default function EventsScreen() {
  const { wedding, events, role, setActiveEventId, refreshEvents } = useApp()
  const router = useRouter()
  const canDelete = role === "OWNER" || role === "ADMIN"
  const canEdit = canDelete || role === "EDITOR"
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<WeddingEvent | null>(null)
  const [listError, setListError] = useState("")

  const [listLoading, setListLoading] = useState(false)
  const load = useCallback((force = false) => {
    if (force) setListLoading(true)
    refreshEvents(force).then(() => setListError("")).catch((failure: Error) => setListError(failure.message))
      .finally(() => { if (force) setListLoading(false) })
  }, [refreshEvents])
  useFocusEffect(useCallback(() => { load() }, [load]))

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
      {canEdit && <Action title="Add event" variant="secondary" onPress={() => setCreating(true)} />}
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
            <Action title="Edit event" variant="secondary" onPress={() => setEditing(event)} />
            {canDelete && <Action title="Delete event" variant="danger" onPress={() => remove(event)} />}
          </View>}
        </View>
      ))}
      {creating && <EventFormSheet onClose={() => setCreating(false)} onSaved={() => load(true)} />}
      {editing && <EventFormSheet event={editing} onClose={() => setEditing(null)} onSaved={() => load(true)} />}
    </ScrollView>
  )
}
