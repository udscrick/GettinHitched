import { useState } from "react"
import { ScrollView, Text, View } from "react-native"
import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router"
import { CalendarDays, ClipboardList, Mail, MapPin, Receipt, Store, UserCheck, Users } from "lucide-react-native"
import { useApp } from "../../../contexts/AppContext"
import { eventsApi } from "../../../lib/api"
import { Action, Loading, Tile, colors, ui, useFocusedData } from "../../../components/planning"
import { EventFormSheet } from "../../../components/EventFormSheet"

export default function EventScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>()
  const { user, wedding, events, role, isLoading, refreshEvents } = useApp()
  const router = useRouter()
  const current = events.find(event => event.id === eventId)
  const { data, error, loading, refreshing, reload } = useFocusedData(user && eventId ? eventId : null, eventsApi.overview)
  const [editing, setEditing] = useState(false)
  const overview = data?.overview
  const details = data?.details ?? current
  const name = details?.name ?? overview?.name ?? "Event"
  const canEdit = role === "OWNER" || role === "ADMIN" || role === "EDITOR"

  if (isLoading) return <View style={[ui.screen, ui.content]}><Loading loading retry={reload} error="" /></View>
  if (!user) return <Redirect href="/(auth)/sign-in" />
  if (!wedding) return <Redirect href="/onboarding" />

  const date = details?.date ? new Date(details.date).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "UTC" }) : null
  const time = [details?.startTime, details?.endTime].filter(Boolean).join("–")
  const schedule = [date, time].filter(Boolean).join(" · ")

  function open(section: "expenses" | "guests" | "vendors" | "venues" | "tasks", options: { add?: string; filter?: string } = {}) {
    router.push({ pathname: `/events/[eventId]/${section}`, params: { eventId, ...options } })
  }

  const sections = [
    { title: "Expenses", description: overview && `${overview.expenseCount} recorded`, icon: Receipt, tint: "#efe2d8", action: () => open("expenses") },
    { title: "Guest list", description: overview && `${overview.guestCount} guests`, icon: Users, tint: "#e6e8f4", action: () => open("guests") },
    { title: "Invitations", description: overview && `${overview.invitedCount} sent · ${overview.guestCount - overview.invitedCount} not sent`, icon: Mail, tint: "#f3e3eb", action: () => open("guests", { filter: "invite-pending" }) },
    { title: "RSVPs", description: overview && `${overview.repliedCount} received · ${overview.guestCount - overview.repliedCount} awaiting reply`, icon: UserCheck, tint: "#e1ece3", action: () => open("guests", { filter: "rsvp-pending" }) },
    { title: "Vendors", description: overview && `${overview.vendorCount} vendors`, icon: Store, tint: "#f2e8cd", action: () => open("vendors") },
    { title: "Functions", description: "View all wedding functions", icon: CalendarDays, tint: "#e9e1f0", action: () => router.dismissTo("/(tabs)/") },
    { title: "Venue", description: overview && `${overview.venueCount} saved`, icon: MapPin, tint: "#e2ebe9", action: () => open("venues") },
    { title: "Tasks", description: overview && `${overview.taskCount} tasks`, icon: ClipboardList, tint: "#f2e8cd", action: () => open("tasks") },
  ]

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <Stack.Screen options={{ title: "Event plan", headerBackTitle: "Events" }} />
      <View style={ui.hero}>
        <Text accessibilityRole="header" style={ui.title}>{name}</Text>
        {schedule ? <Text style={ui.text}>{schedule}</Text> : null}
        {details?.location ? <Text style={ui.text}>{details.location}</Text> : null}
        {details?.description ? <Text style={ui.text}>{details.description}</Text> : null}
        {canEdit && details && <View style={[ui.row, { marginTop: 5 }]}>
          <Action title="Edit event" variant="secondary" onPress={() => setEditing(true)} />
        </View>}
      </View>
      {canEdit && (
        <View style={[ui.row, { alignItems: "stretch" }]}>
          <View style={{ flex: 1 }}><Action title="Add expense" onPress={() => open("expenses", { add: "1" })} /></View>
          <View style={{ flex: 1 }}><Action title="Add guest" variant="secondary" onPress={() => open("guests", { add: "1" })} /></View>
        </View>
      )}
      <Loading loading={loading} error={error} retry={reload} refreshing={refreshing} label="Loading event plan…" />
      {sections.map(({ title, description, icon: Icon, tint, action }) => (
        <Tile key={title} title={title} description={description} tint={tint} icon={<Icon color={colors.accent} size={24} />} onPress={action} />
      ))}
      {editing && canEdit && details && <EventFormSheet key={details.id} event={details} onClose={() => setEditing(false)} onSaved={() => {
        reload()
        // The next focus retries the list if an automatic refresh fails.
        void refreshEvents(true).catch(() => {})
      }} />}
    </ScrollView>
  )
}
