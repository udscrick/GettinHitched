import { useState } from "react"
import { Pressable, ScrollView, Text, View } from "react-native"
import { Redirect, useRouter } from "expo-router"
import { buildTravelPlan, formatTravelDate, formatTravelTime, travelModeLabel, type TravelDay } from "@gettinhitched/types"
import { useApp } from "../../contexts/AppContext"
import { travelApi } from "../../lib/api"
import { Action, FormSheet, Loading, colors, ui, useFocusedData } from "../../components/planning"

export default function TravelPlansScreen() {
  const { user, isLoading, role } = useApp()
  const router = useRouter()
  const { data, error, loading, refreshing, reload } = useFocusedData(user ? "wedding" : null, travelApi.get)
  const [eventId, setEventId] = useState("")
  const [pickingEvent, setPickingEvent] = useState(false)
  const canEdit = Boolean(role && role !== "VIEWER")

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  const guests = data ? (eventId ? data.guests.filter(guest => guest.eventId === eventId) : data.guests) : []
  const plan = data ? buildTravelPlan(guests) : null
  const events = data?.events ?? []
  const selectedEvent = events.find(event => event.id === eventId)
  // Name the event on each row whenever more than one event is in view.
  const showEvent = !eventId && events.length > 1

  const edit = (guestId: string, guestEventId: string | null) => {
    if (canEdit && guestEventId) router.push({ pathname: "/events/[eventId]/guests", params: { eventId: guestEventId, edit: guestId } })
  }
  const person = (name: string, guestId: string, guestEventId: string | null, eventName: string | null) => (
    <View style={{ gap: 2 }}>
      <Pressable accessibilityRole={canEdit ? "button" : undefined} disabled={!canEdit} onPress={() => edit(guestId, guestEventId)}>
        <Text style={[ui.label, canEdit && { textDecorationLine: "underline" }]}>{name}</Text>
      </Pressable>
      {showEvent && eventName ? <Text style={[ui.text, { color: colors.accent }]}>{eventName}</Text> : null}
    </View>
  )

  const days = (list: TravelDay[]) => list.map(day => (
    <View key={day.date || "unset"} style={ui.card}>
      <Text style={ui.label}>{day.label} · {day.entries.length} {day.entries.length === 1 ? "guest" : "guests"}</Text>
      {day.entries.map(entry => (
        <View key={`${entry.guestId}-${entry.time ?? ""}`} style={{ gap: 2, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={[ui.text, { fontWeight: "700", color: colors.ink }]}>{formatTravelTime(entry.time) ?? "Time not set"}</Text>
          {person(entry.name, entry.guestId, entry.eventId, entry.eventName)}
          {[travelModeLabel(entry.mode), entry.details].filter(Boolean).length > 0 && <Text style={ui.text}>{[travelModeLabel(entry.mode), entry.details].filter(Boolean).join(" · ")}</Text>}
          {entry.needsPickup && <Text style={[ui.text, { color: colors.accent, fontWeight: "700" }]}>Pickup needed</Text>}
        </View>
      ))}
    </View>
  ))

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <View style={ui.hero}>
        <Text accessibilityRole="header" style={ui.heading}>Travel plans</Text>
        {plan && <Text style={ui.text}>{plan.totals.planned} of {plan.totals.guests} guests have travel or hotel details</Text>}
      </View>
      {events.length > 1 && <Action title={`Event: ${selectedEvent?.name ?? "All events"}`} variant="secondary" onPress={() => setPickingEvent(true)} />}
      <Loading loading={loading} error={error} retry={reload} refreshing={refreshing} label="Loading travel plans…" />
      {plan && <>
        <View style={[ui.row, { alignItems: "stretch" }]}>
          {[["Arriving", plan.totals.arriving], ["Departing", plan.totals.departing], ["Need pickup", plan.totals.pickups], ["In hotel", plan.totals.staying]].map(([label, value]) => (
            <View key={label as string} style={[ui.card, { flexGrow: 1, flexBasis: 140 }]}>
              <Text style={[ui.title, { fontSize: 28 }]}>{value}</Text>
              <Text style={ui.text}>{label}</Text>
            </View>
          ))}
        </View>
        {plan.totals.planned === 0 && (
          <View style={ui.card}>
            <Text style={ui.label}>No travel details yet</Text>
            <Text style={ui.text}>{canEdit ? "Open a guest in any event and add Travel & stay to see arrivals, departures and hotel rooms here." : "Arrivals, departures and hotel rooms will appear here once they are added."}</Text>
          </View>
        )}
        {plan.arrivals.length > 0 && <><Text accessibilityRole="header" style={ui.heading}>Arrivals</Text>{days(plan.arrivals)}</>}
        {plan.departures.length > 0 && <><Text accessibilityRole="header" style={ui.heading}>Departures</Text>{days(plan.departures)}</>}
        {plan.hotels.length > 0 && <>
          <Text accessibilityRole="header" style={ui.heading}>Hotel stays</Text>
          {plan.hotels.map(hotel => (
            <View key={hotel.hotelName} style={ui.card}>
              <Text style={ui.label}>{hotel.hotelName} · {hotel.stays.length} {hotel.stays.length === 1 ? "guest" : "guests"}</Text>
              {hotel.stays.map(stay => (
                <View key={stay.guestId} style={{ gap: 2, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <Text style={[ui.text, { fontWeight: "700", color: colors.ink }]}>{stay.room ? `Room ${stay.room}` : "Room not set"}</Text>
                  {person(stay.name, stay.guestId, stay.eventId, stay.eventName)}
                  <Text style={ui.text}>{[stay.checkIn && `In ${formatTravelDate(stay.checkIn)}`, stay.checkOut && `Out ${formatTravelDate(stay.checkOut)}`].filter(Boolean).join(" → ") || "Dates not set"}</Text>
                  {stay.sharedWith ? <Text style={ui.text}>Sharing with {stay.sharedWith}</Text> : null}
                </View>
              ))}
            </View>
          ))}
        </>}
        {plan.notPlanned.length > 0 && plan.totals.planned > 0 && (
          <View style={ui.card}>
            <Text style={ui.label}>No details yet ({plan.notPlanned.length})</Text>
            {plan.notPlanned.map(guest => <View key={guest.guestId} style={{ paddingTop: 6 }}>{person(guest.name, guest.guestId, guest.eventId, guest.eventName)}</View>)}
          </View>
        )}
      </>}
      <FormSheet open={pickingEvent} title="Show event" onCancel={() => setPickingEvent(false)}>
        {[{ id: "", name: "All events" }, ...events].map(event => (
          <Action key={event.id || "all"} title={event.name} selected={eventId === event.id} variant={eventId === event.id ? "primary" : "secondary"}
            onPress={() => { setEventId(event.id); setPickingEvent(false) }} />
        ))}
      </FormSheet>
    </ScrollView>
  )
}
