import { useEffect, useRef, useState } from "react"
import { Alert, FlatList, Text, View } from "react-native"
import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router"
import {
  GUEST_LIST_FILTERS, GUEST_RELATIONSHIPS, RSVP_OPTIONS, TRAVEL_MODES, formatTravelDate, formatTravelTime, guestHasTravelPlan,
  guestMatchesFilter, normalizeRsvp, parseBulkGuestNames, relationshipLabel, rsvpLabel, travelModeLabel,
} from "@gettinhitched/types"
import { useApp } from "../../contexts/AppContext"
import { guestsApi, type Guest } from "../../lib/api"
import { Action, EventPicker, Field, FormSheet, Loading, colors, ui, useFocusedData } from "../../components/planning"

const travelFields = [
  "arrivalDate", "arrivalTime", "arrivalMode", "arrivalDetails", "departureDate", "departureTime", "departureMode", "departureDetails",
  "hotelName", "roomNumber", "hotelCheckIn", "hotelCheckOut", "roomSharedWith",
] as const
type TravelTextField = (typeof travelFields)[number]
const initial = {
  firstName: "", lastName: "", email: "", phone: "", relationship: "", needsPickup: false,
  ...(Object.fromEntries(travelFields.map(field => [field, ""])) as Record<TravelTextField, string>),
}

function formFromGuest(guest: Guest): typeof initial {
  return {
    firstName: guest.firstName, lastName: guest.lastName, email: guest.email ?? "", phone: guest.phone ?? "",
    relationship: guest.relationship ?? "", needsPickup: Boolean(guest.needsPickup),
    ...(Object.fromEntries(travelFields.map(field => [field, guest[field] ?? ""])) as Record<TravelTextField, string>),
  }
}

// One short line for the list card, e.g. "Arrives Sun, 20 Dec 2026 · 2:30 PM · Flight AI 505 · Pickup needed".
function travelLine(guest: Guest) {
  if (!guestHasTravelPlan(guest)) return null
  const arrival = [guest.arrivalDate && formatTravelDate(guest.arrivalDate), formatTravelTime(guest.arrivalTime), travelModeLabel(guest.arrivalMode), guest.arrivalDetails].filter(Boolean)
  const parts = [
    arrival.length ? `Arrives ${arrival.join(" · ")}` : null,
    guest.needsPickup ? "Pickup needed" : null,
    guest.hotelName ? `Stay: ${guest.hotelName}${guest.roomNumber ? ` (room ${guest.roomNumber})` : ""}` : null,
  ].filter(Boolean)
  return parts.length ? parts.join(" · ") : "Travel details added"
}

function Choice<T extends string>({ value, options, onChange, disabled }: {
  value: T | ""; options: readonly { value: T; label: string }[]; onChange: (value: T | "") => void; disabled?: boolean
}) {
  return (
    <View style={[ui.row, { alignItems: "stretch" }]}>
      {options.map(option => (
        <View key={option.value} style={{ flexGrow: 1, flexBasis: 90 }}>
          <Action title={option.label} disabled={disabled} selected={value === option.value} variant={value === option.value ? "primary" : "secondary"}
            onPress={() => onChange(value === option.value ? "" : option.value)} />
        </View>
      ))}
    </View>
  )
}
const nameOf = (guest: Pick<Guest, "firstName" | "lastName">) => [guest.firstName, guest.lastName].filter(Boolean).join(" ")
const nameKey = (guest: Pick<Guest, "firstName" | "lastName">) => nameOf(guest).toLowerCase().replace(/\s+/g, " ").trim()

export default function GuestsScreen() {
  const { eventId: scopedId, add, edit, filter: initialFilter } = useLocalSearchParams<{ eventId?: string; add?: string; edit?: string; filter?: string }>()
  const router = useRouter()
  const { user, isLoading, events, activeEventId, setActiveEventId, role, wedding } = useApp()
  const eventId = scopedId ?? activeEventId
  const current = events.find(event => event.id === eventId)
  const { data, error, loading, refreshing, reload } = useFocusedData(user ? eventId : null, guestsApi.list)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState(initialFilter ?? "all")
  const [filterOpen, setFilterOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkNames, setBulkNames] = useState("")
  const [bulkSide, setBulkSide] = useState("BOTH")
  const [duplicatesOnly, setDuplicatesOnly] = useState(false)
  const [labelFilter, setLabelFilter] = useState("")
  const [bulkLabel, setBulkLabel] = useState("")
  const [travelOpen, setTravelOpen] = useState(false)
  const editHandled = useRef(false)
  const bulkCount = parseBulkGuestNames(bulkNames).length
  const [editing, setEditing] = useState<Guest | null>(null)
  const [open, setOpen] = useState(add === "1")
  const [details, setDetails] = useState(false)
  const [form, setForm] = useState(initial)
  const [formError, setFormError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [rsvpGuest, setRsvpGuest] = useState<Guest | null>(null)
  const guests = data?.guests ?? []
  const nameCounts = new Map<string, number>()
  guests.forEach(guest => nameCounts.set(nameKey(guest), (nameCounts.get(nameKey(guest)) ?? 0) + 1))
  const isDuplicate = (guest: Guest) => (nameCounts.get(nameKey(guest)) ?? 0) > 1
  const duplicateCount = guests.filter(isDuplicate).length
  const matching = guests.filter(guest => nameOf(guest).toLowerCase().includes(search.trim().toLowerCase()) && guestMatchesFilter(guest, filter) && (!duplicatesOnly || isDuplicate(guest)) &&
    (!labelFilter || (labelFilter === "NONE" ? !guest.relationship : guest.relationship === labelFilter)))
  const filtered = duplicatesOnly ? matching.slice().sort((a, b) => nameKey(a).localeCompare(nameKey(b))) : matching
  const sideOptions = [
    { value: "PARTNER_ONE", label: wedding?.partnerOneName || "Partner 1" },
    { value: "PARTNER_TWO", label: wedding?.partnerTwoName || "Partner 2" },
    { value: "BOTH", label: "Both" },
  ]
  const canEdit = Boolean(role && role !== "VIEWER")

  // Opened from the Travel plans screen: jump straight to that guest's form once the list has loaded.
  useEffect(() => {
    if (!edit || editHandled.current || !canEdit) return
    const target = guests.find(guest => guest.id === edit)
    if (!target) return
    editHandled.current = true
    openForm(target)
  })

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  function openForm(guest: Guest | null) {
    setEditing(guest)
    setForm(guest ? formFromGuest(guest) : initial)
    setDetails(Boolean(guest))
    setTravelOpen(Boolean(guest && guestHasTravelPlan(guest)))
    setFormError("")
    setOpen(true)
  }

  function change<K extends keyof typeof initial>(field: K, value: (typeof initial)[K]) {
    setForm(currentForm => ({ ...currentForm, [field]: value }))
  }

  async function save() {
    if (!eventId || busy) return
    if (!form.firstName.trim()) { setFormError("Enter a first name."); return }
    setBusy(true)
    setFormError("")
    try {
      const payload = { ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phone: form.phone.trim() }
      if (editing) await guestsApi.update(eventId, editing.id, payload)
      else await guestsApi.create(eventId, payload)
      setMessage(editing ? "Guest updated." : "Guest added.")
      setOpen(false)
      reload()
    } catch (failure) { setFormError((failure as Error).message) }
    finally { setBusy(false) }
  }

  async function saveBulkGuests() {
    if (!eventId || !bulkCount || busy) return
    setBusy(true)
    setFormError("")
    try {
      const { created } = await guestsApi.bulkAddNames(eventId, bulkNames, bulkSide, bulkLabel)
      setMessage(`${created} guest${created === 1 ? "" : "s"} added.`)
      setBulkOpen(false)
      setBulkNames("")
      setBulkSide("BOTH")
      setBulkLabel("")
      reload()
    } catch (failure) { setFormError((failure as Error).message) }
    finally { setBusy(false) }
  }

  async function saveRsvp(status: string) {
    if (!eventId || !rsvpGuest || busy) return
    if (normalizeRsvp(rsvpGuest.rsvpStatus) === status) { setRsvpGuest(null); return }
    setBusy(true)
    setFormError("")
    try {
      await guestsApi.update(eventId, rsvpGuest.id, { rsvpStatus: status })
      setRsvpGuest(null)
      setMessage("RSVP updated.")
      reload()
    } catch (failure) { setFormError((failure as Error).message) }
    finally { setBusy(false) }
  }

  async function updateInvite(guest: Guest) {
    if (!eventId || busy) return
    setBusy(true)
    try {
      const sent = !guest.inviteSent
      await guestsApi.update(eventId, guest.id, { inviteSent: sent })
      setMessage(sent ? "Invitation marked as sent." : "Invitation marked as not sent.")
      reload()
    } catch (failure) { Alert.alert("Couldn’t update invitation", (failure as Error).message) }
    finally { setBusy(false) }
  }

  function remove(guest: Guest) {
    if (!eventId) return
    Alert.alert("Remove guest?", `${nameOf(guest)} will be removed from this event.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => {
        try { await guestsApi.delete(eventId, guest.id); setMessage("Guest removed."); reload() }
        catch (failure) { Alert.alert("Couldn’t remove guest", (failure as Error).message) }
      } },
    ])
  }

  return (
    <View style={ui.screen}>
      {scopedId && <Stack.Screen options={{ title: "Guest list", headerBackTitle: "Event plan" }} />}
      {eventId && (
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, gap: 8, backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Field label="Search guests" value={search} onChangeText={setSearch} placeholder="Type a guest’s name" />
          <View style={[ui.row, { alignItems: "stretch" }]}>
            <View style={{ flex: 1 }}><Action title={`Show: ${GUEST_LIST_FILTERS.find(option => option.value === filter)?.label ?? "All guests"}`} variant="secondary" onPress={() => setFilterOpen(true)} /></View>
            <View style={{ flex: 1 }}><Action title={`Duplicates (${duplicateCount})`} variant={duplicatesOnly ? "primary" : "secondary"} selected={duplicatesOnly} onPress={() => setDuplicatesOnly(current => !current)} /></View>
          </View>
        </View>
      )}
      <FlatList data={filtered} keyExtractor={guest => guest.id} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={ui.hero}>
              <Text accessibilityRole="header" style={ui.heading}>Guest list</Text>
              {current && <Text style={ui.text}>{current.name}</Text>}
              {data && <Text style={ui.text}>{guests.length} guests</Text>}
            </View>
            {!scopedId && <EventPicker events={events} selected={eventId} onSelect={id => { setActiveEventId(id); setMessage(""); setSearch(""); setFilter("all") }} />}
            {eventId && scopedId && <Action title="Travel plans" variant="secondary" onPress={() => router.push("/travel")} />}
            {canEdit && eventId && (
              <View style={[ui.row, { alignItems: "stretch" }]}>
                <View style={{ flex: 1 }}><Action title="Add guest" onPress={() => openForm(null)} /></View>
                <View style={{ flex: 1 }}><Action title="Bulk add guests" variant="secondary" onPress={() => { setFormError(""); setBulkOpen(true) }} /></View>
              </View>
            )}
            {message ? <Text accessibilityLiveRegion="polite" style={[ui.text, { color: colors.green }]}>{message}</Text> : null}
            <Loading loading={loading} error={error} retry={reload} refreshing={refreshing} label="Loading guest list…" />
          </View>
        }
        ListEmptyComponent={!eventId ? <View style={ui.card}><Text style={ui.text}>Open an event to manage its guests.</Text></View> : data ? (
          <View style={ui.card}>
            <Text style={ui.label}>{guests.length ? "No matching guests" : "No guests yet"}</Text>
            {canEdit && !guests.length && <Text style={ui.text}>Use Add guest to start the list.</Text>}
          </View>
        ) : null}
        renderItem={({ item: guest }) => (
          <View style={ui.card}>
            <Text style={ui.label}>{nameOf(guest)}</Text>
            <Text style={[ui.text, { color: guest.inviteSent ? colors.green : colors.accent }]}>{guest.inviteSent ? "Invite sent" : "Invite not sent"}</Text>
            <Text style={ui.text}>RSVP · {rsvpLabel(guest.rsvpStatus)}{relationshipLabel(guest.relationship) ? ` · ${relationshipLabel(guest.relationship)}` : ""}</Text>
            {travelLine(guest) ? <Text style={[ui.text, { color: colors.green }]}>{travelLine(guest)}</Text> : null}
            {guest.email ? <Text style={ui.text}>{guest.email}</Text> : null}
            {guest.phone ? <Text style={ui.text}>{guest.phone}</Text> : null}
            {guest.dietaryRestriction ? <Text style={ui.text}>{guest.dietaryRestriction.replace(/_/g, " ").toLowerCase()}</Text> : null}
            {guest.table?.name ? <Text style={ui.text}>{guest.table.name}</Text> : null}
            {canEdit && <View style={ui.row}>
              <Action title="Update RSVP" variant="secondary" onPress={() => { setFormError(""); setRsvpGuest(guest) }} />
              {guest.inviteSource !== "batch" && <Action title={guest.inviteSent ? "Mark invite not sent" : "Mark invite sent"} variant="secondary" disabled={busy} onPress={() => updateInvite(guest)} />}
              <Action title="Edit guest" variant="secondary" onPress={() => openForm(guest)} />
              <Action title="Remove" variant="danger" onPress={() => remove(guest)} />
            </View>}
          </View>
        )}
      />
      <FormSheet open={open && canEdit && Boolean(eventId)} title={editing ? "Edit guest" : "Add guest"} busy={busy} onCancel={() => setOpen(false)}
        headerAction={{ title: busy ? "Saving…" : "Save", onPress: save, disabled: busy }}>
        <Field label="First name" autoFocus={!editing} value={form.firstName} onChangeText={value => change("firstName", value)} autoCapitalize="words" />
        <Field label="Last name (optional)" value={form.lastName} onChangeText={value => change("lastName", value)} autoCapitalize="words" />
        <Action title={details ? "Hide details" : "More details"} variant="secondary" selected={details} onPress={() => setDetails(current => !current)} />
        {details && <>
          <Field label="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={value => change("phone", value)} />
          <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={value => change("email", value)} />
          <Text style={ui.label}>Label</Text>
          <Choice value={form.relationship as "FAMILY" | "FRIENDS" | ""} options={GUEST_RELATIONSHIPS} onChange={value => change("relationship", value)} />
        </>}
        <Action title={travelOpen ? "Hide travel & stay" : "Travel & stay"} variant="secondary" selected={travelOpen} onPress={() => setTravelOpen(current => !current)} />
        {travelOpen && <>
          <Text style={ui.heading}>Arrival</Text>
          <Field label="Date (YYYY-MM-DD)" placeholder="2026-12-20" keyboardType="numbers-and-punctuation" autoCapitalize="none" value={form.arrivalDate} onChangeText={value => change("arrivalDate", value)} />
          <Field label="Time (24-hour, HH:MM)" placeholder="14:30" keyboardType="numbers-and-punctuation" autoCapitalize="none" value={form.arrivalTime} onChangeText={value => change("arrivalTime", value)} />
          <Text style={ui.label}>Coming by</Text>
          <Choice value={form.arrivalMode as (typeof TRAVEL_MODES)[number]["value"] | ""} options={TRAVEL_MODES} onChange={value => change("arrivalMode", value)} />
          <Field label="Flight / train number, coming from" value={form.arrivalDetails} onChangeText={value => change("arrivalDetails", value)} />
          <Action title={form.needsPickup ? "Pickup needed ✓" : "Needs pickup on arrival"} variant={form.needsPickup ? "primary" : "secondary"} selected={form.needsPickup} onPress={() => change("needsPickup", !form.needsPickup)} />
          <Text style={ui.heading}>Departure</Text>
          <Field label="Date (YYYY-MM-DD)" placeholder="2026-12-23" keyboardType="numbers-and-punctuation" autoCapitalize="none" value={form.departureDate} onChangeText={value => change("departureDate", value)} />
          <Field label="Time (24-hour, HH:MM)" placeholder="11:00" keyboardType="numbers-and-punctuation" autoCapitalize="none" value={form.departureTime} onChangeText={value => change("departureTime", value)} />
          <Text style={ui.label}>Leaving by</Text>
          <Choice value={form.departureMode as (typeof TRAVEL_MODES)[number]["value"] | ""} options={TRAVEL_MODES} onChange={value => change("departureMode", value)} />
          <Field label="Flight / train number, going to" value={form.departureDetails} onChangeText={value => change("departureDetails", value)} />
          <Text style={ui.heading}>Hotel stay</Text>
          <Field label="Hotel" value={form.hotelName} onChangeText={value => change("hotelName", value)} />
          <Field label="Room number" value={form.roomNumber} onChangeText={value => change("roomNumber", value)} />
          <Field label="Check-in (YYYY-MM-DD)" placeholder="2026-12-20" keyboardType="numbers-and-punctuation" autoCapitalize="none" value={form.hotelCheckIn} onChangeText={value => change("hotelCheckIn", value)} />
          <Field label="Check-out (YYYY-MM-DD)" placeholder="2026-12-23" keyboardType="numbers-and-punctuation" autoCapitalize="none" value={form.hotelCheckOut} onChangeText={value => change("hotelCheckOut", value)} />
          <Field label="Sharing the room with" value={form.roomSharedWith} onChangeText={value => change("roomSharedWith", value)} />
        </>}
        {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
        <Action title={busy ? "Saving…" : "Save guest"} onPress={save} disabled={busy} />
      </FormSheet>
      <FormSheet open={bulkOpen && canEdit && Boolean(eventId)} title="Bulk add guests" busy={busy} onCancel={() => setBulkOpen(false)}
        headerAction={{ title: busy ? "Adding…" : bulkCount ? `Add ${bulkCount}` : "Add", onPress: saveBulkGuests, disabled: busy || bulkCount === 0 }}>
        <Text style={ui.text}>Type or paste one guest per line. A single name is fine. Add “+ 1” after a name to add a plus-one entry too.</Text>
        <Field label="Guest names" multiline value={bulkNames} editable={!busy}
          placeholder={"Anita Rao\nSameer Shah\nLeela"} style={{ minHeight: 180, textAlignVertical: "top" }}
          onChangeText={value => { setBulkNames(value); setFormError("") }} />
        <Text style={ui.label}>Label</Text>
        <Choice value={bulkLabel as "FAMILY" | "FRIENDS" | ""} options={GUEST_RELATIONSHIPS} disabled={busy} onChange={setBulkLabel} />
        <Text style={ui.label}>Side</Text>
        <View style={[ui.row, { alignItems: "stretch" }]}>
          {sideOptions.map(option => (
            <View key={option.value} style={{ flexGrow: 1, flexBasis: 100 }}>
              <Action title={option.label} selected={bulkSide === option.value} variant={bulkSide === option.value ? "primary" : "secondary"} disabled={busy} onPress={() => setBulkSide(option.value)} />
            </View>
          ))}
        </View>
        <Text style={ui.text} accessibilityLiveRegion="polite">
          {bulkCount > 0 ? `${bulkCount} guest${bulkCount === 1 ? "" : "s"} ready to add` : "No guest names entered"}
        </Text>
        {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
        <Action title={busy ? "Adding…" : bulkCount ? `Add ${bulkCount} guest${bulkCount === 1 ? "" : "s"}` : "Add guests"}
          onPress={saveBulkGuests} disabled={busy || bulkCount === 0} />
      </FormSheet>
      <FormSheet open={Boolean(rsvpGuest) && canEdit} title="Update RSVP" busy={busy} onCancel={() => setRsvpGuest(null)}>
        {rsvpGuest && <Text style={ui.text}>{nameOf(rsvpGuest)}</Text>}
        {RSVP_OPTIONS.map(option => <Action key={option.value} title={option.label} variant={normalizeRsvp(rsvpGuest?.rsvpStatus ?? "") === option.value ? "primary" : "secondary"} disabled={busy} onPress={() => saveRsvp(option.value)} />)}
        {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
      </FormSheet>
      <FormSheet open={filterOpen} title="Show guests" onCancel={() => setFilterOpen(false)}>
        {GUEST_LIST_FILTERS.map(option => <Action key={option.value} title={option.label} selected={filter === option.value} variant={filter === option.value ? "primary" : "secondary"} onPress={() => { setFilter(option.value); setFilterOpen(false) }} />)}
        <Text style={ui.label}>Label</Text>
        {[{ value: "", label: "All labels" }, ...GUEST_RELATIONSHIPS, { value: "NONE", label: "No label" }].map(option => (
          <Action key={option.value || "all"} title={option.label} selected={labelFilter === option.value} variant={labelFilter === option.value ? "primary" : "secondary"} onPress={() => { setLabelFilter(option.value); setFilterOpen(false) }} />
        ))}
      </FormSheet>
    </View>
  )
}
