import { ScrollView, Text, View } from "react-native"
import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router"
import { CalendarDays, ClipboardList, Mail, MapPin, Receipt, Store, UserCheck, Users } from "lucide-react-native"
import { useApp } from "../../../contexts/AppContext"
import { eventsApi } from "../../../lib/api"
import { Action, Loading, Tile, colors, ui, useFocusedData } from "../../../components/planning"

export default function EventScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>()
  const { user, wedding, events, role, isLoading } = useApp()
  const router = useRouter()
  const current = events.find(event => event.id === eventId)
  const { data, error, loading, refreshing, reload } = useFocusedData(user && eventId ? eventId : null, eventsApi.overview)
  const overview = data?.overview
  const name = overview?.name ?? current?.name ?? "Event"

  if (isLoading) return <View style={[ui.screen, ui.content]}><Loading loading retry={reload} error="" /></View>
  if (!user) return <Redirect href="/(auth)/sign-in" />
  if (!wedding) return <Redirect href="/onboarding" />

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
        {current?.date ? <Text style={ui.text}>{new Date(current.date).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "UTC" })}{current.startTime ? ` · ${current.startTime}` : ""}</Text> : null}
        {current?.location ? <Text style={ui.text}>{current.location}</Text> : null}
      </View>
      {role && role !== "VIEWER" && (
        <View style={[ui.row, { alignItems: "stretch" }]}>
          <View style={{ flex: 1 }}><Action title="Add expense" onPress={() => open("expenses", { add: "1" })} /></View>
          <View style={{ flex: 1 }}><Action title="Add guest" variant="secondary" onPress={() => open("guests", { add: "1" })} /></View>
        </View>
      )}
      <Loading loading={loading} error={error} retry={reload} refreshing={refreshing} label="Loading event plan…" />
      {sections.map(({ title, description, icon: Icon, tint, action }) => (
        <Tile key={title} title={title} description={description} tint={tint} icon={<Icon color={colors.accent} size={24} />} onPress={action} />
      ))}
    </ScrollView>
  )
}
