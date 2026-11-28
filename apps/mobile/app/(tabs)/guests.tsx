import { useState } from "react"
import { Alert, FlatList, Text, View } from "react-native"
import { Redirect, Stack, useLocalSearchParams } from "expo-router"
import { GUEST_LIST_FILTERS, RSVP_OPTIONS, guestMatchesFilter, normalizeRsvp, parseBulkGuestNames, rsvpLabel } from "@gettinhitched/types"
import { useApp } from "../../contexts/AppContext"
import { guestsApi, type Guest } from "../../lib/api"
import { Action, EventPicker, Field, FormSheet, Loading, colors, ui, useFocusedData } from "../../components/planning"

const initial = { firstName: "", lastName: "", email: "", phone: "" }
const nameOf = (guest: Pick<Guest, "firstName" | "lastName">) => [guest.firstName, guest.lastName].filter(Boolean).join(" ")

export default function GuestsScreen() {
  const { eventId: scopedId, add, filter: initialFilter } = useLocalSearchParams<{ eventId?: string; add?: string; filter?: string }>()
  const { user, isLoading, events, activeEventId, setActiveEventId, role } = useApp()
  const eventId = scopedId ?? activeEventId
  const current = events.find(event => event.id === eventId)
  const { data, error, loading, refreshing, reload } = useFocusedData(user ? eventId : null, guestsApi.list)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState(initialFilter ?? "all")
  const [filterOpen, setFilterOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkNames, setBulkNames] = useState("")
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
  const filtered = guests.filter(guest => nameOf(guest).toLowerCase().includes(search.trim().toLowerCase()) && guestMatchesFilter(guest, filter))
  const canEdit = Boolean(role && role !== "VIEWER")

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  function openForm(guest: Guest | null) {
    setEditing(guest)
    setForm(guest ? { firstName: guest.firstName, lastName: guest.lastName, email: guest.email ?? "", phone: guest.phone ?? "" } : initial)
    setDetails(Boolean(guest))
    setFormError("")
    setOpen(true)
  }

  function change(field: keyof typeof initial, value: string) {
    setForm(currentForm => ({ ...currentForm, [field]: value }))
  }

  async function save() {
    if (!eventId || busy) return
    if (!form.firstName.trim()) { setFormError("Enter a first name."); return }
    setBusy(true)
    setFormError("")
    try {
      const payload = { firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), phone: form.phone.trim() }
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
      const { created } = await guestsApi.bulkAddNames(eventId, bulkNames)
      setMessage(`${created} guest${created === 1 ? "" : "s"} added.`)
      setBulkOpen(false)
      setBulkNames("")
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
      <FlatList data={filtered} keyExtractor={guest => guest.id} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={ui.hero}>
              <Text accessibilityRole="header" style={ui.heading}>Guest list</Text>
              {current && <Text style={ui.text}>{current.name}</Text>}
              {data && <Text style={ui.text}>{guests.length} guests</Text>}
            </View>
            {!scopedId && <EventPicker events={events} selected={eventId} onSelect={id => { setActiveEventId(id); setMessage(""); setSearch(""); setFilter("all") }} />}
            {canEdit && eventId && (
              <View style={[ui.row, { alignItems: "stretch" }]}>
                <View style={{ flex: 1 }}><Action title="Add guest" onPress={() => openForm(null)} /></View>
                <View style={{ flex: 1 }}><Action title="Bulk add guests" variant="secondary" onPress={() => { setFormError(""); setBulkOpen(true) }} /></View>
              </View>
            )}
            {message ? <Text accessibilityLiveRegion="polite" style={[ui.text, { color: colors.green }]}>{message}</Text> : null}
            {eventId && <>
              <Field label="Search guests" value={search} onChangeText={setSearch} placeholder="Type a guest’s name" />
              <Action title={`Show: ${GUEST_LIST_FILTERS.find(option => option.value === filter)?.label ?? "All guests"}`} variant="secondary" onPress={() => setFilterOpen(true)} />
            </>}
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
            <Text style={ui.text}>RSVP · {rsvpLabel(guest.rsvpStatus)}</Text>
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
      <FormSheet open={open && canEdit && Boolean(eventId)} title={editing ? "Edit guest" : "Add guest"} busy={busy} onCancel={() => setOpen(false)}>
        <Field label="First name" autoFocus={!editing} value={form.firstName} onChangeText={value => change("firstName", value)} autoCapitalize="words" />
        <Field label="Last name (optional)" value={form.lastName} onChangeText={value => change("lastName", value)} autoCapitalize="words" />
        <Action title={details ? "Hide details" : "More details"} variant="secondary" selected={details} onPress={() => setDetails(current => !current)} />
        {details && <>
          <Field label="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={value => change("phone", value)} />
          <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={value => change("email", value)} />
        </>}
        {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
        <Action title={busy ? "Saving…" : "Save guest"} onPress={save} disabled={busy} />
      </FormSheet>
      <FormSheet open={bulkOpen && canEdit && Boolean(eventId)} title="Bulk add guests" busy={busy} onCancel={() => setBulkOpen(false)}>
        <Text style={ui.text}>Type or paste one guest per line. A single name is fine.</Text>
        <Field label="Guest names" multiline value={bulkNames} editable={!busy}
          placeholder={"Anita Rao\nSameer Shah\nLeela"} style={{ minHeight: 180, textAlignVertical: "top" }}
          onChangeText={value => { setBulkNames(value); setFormError("") }} />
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
      </FormSheet>
    </View>
  )
}
