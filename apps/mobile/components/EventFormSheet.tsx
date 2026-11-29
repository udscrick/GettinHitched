import { useState } from "react"
import { Text, View } from "react-native"
import { EVENT_TYPES, eventFormValues, type EventDetails } from "@gettinhitched/types"
import { eventsApi } from "../lib/api"
import { Action, Field, FormSheet, ui } from "./planning"

export function EventFormSheet({ event, onClose, onSaved }: {
  event?: EventDetails
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState(() => eventFormValues(event))
  const [showDetails, setShowDetails] = useState(false)
  const [chooseType, setChooseType] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  function change(field: keyof typeof form, value: string) {
    setForm(current => ({ ...current, [field]: value }))
  }

  async function save() {
    if (busy) return
    if (!form.name.trim()) { setError("Enter an event name."); return }

    const date = form.date.trim()
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
      setError("Enter a date in YYYY-MM-DD format.")
      return
    }

    const startTime = form.startTime.trim()
    const endTime = form.endTime.trim()
    const timeFormat = /^([01]\d|2[0-3]):[0-5]\d$/
    if ((startTime && form.startTime !== event?.startTime && !timeFormat.test(startTime)) ||
        (endTime && form.endTime !== event?.endTime && !timeFormat.test(endTime))) {
      setError("Enter times in 24-hour format, such as 17:30.")
      return
    }

    const data = { ...form, name: form.name.trim(), date: date || null, location: form.location.trim() || null, startTime, endTime }
    setBusy(true)
    setError("")
    try {
      if (event) await eventsApi.update(event.id, data)
      else await eventsApi.create(data)
      onSaved()
      onClose()
    } catch (failure) {
      setError((failure as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const typeLabel = EVENT_TYPES.find(option => option.value === form.type)?.label ?? form.type

  return (
    <FormSheet open title={event ? "Edit event" : "Add event"} busy={busy} onCancel={onClose}>
      <Field label="Event name" value={form.name} onChangeText={value => change("name", value)} />
      <Field label="Date" placeholder="YYYY-MM-DD" value={form.date} onChangeText={value => change("date", value)} />
      <Field label="Location" value={form.location} onChangeText={value => change("location", value)} />
      <Action title={showDetails ? "Hide more details" : "More details"} variant="secondary" onPress={() => setShowDetails(current => !current)} />
      {showDetails && (
        <>
          <Text style={ui.label}>Event type</Text>
          <Action title={typeLabel} variant="secondary" onPress={() => setChooseType(current => !current)} />
          {chooseType && <View style={ui.row}>
            {EVENT_TYPES.map(option => (
              <Action key={option.value} title={option.label} variant="secondary" selected={option.value === form.type} onPress={() => {
                change("type", option.value)
                setChooseType(false)
              }} />
            ))}
          </View>}
          <Field label="Start time" placeholder="e.g. 17:30" value={form.startTime} onChangeText={value => change("startTime", value)} />
          <Field label="End time" placeholder="e.g. 21:00" value={form.endTime} onChangeText={value => change("endTime", value)} />
          <Field label="Description" value={form.description} onChangeText={value => change("description", value)} multiline />
        </>
      )}
      {error ? <Text accessibilityRole="alert" style={ui.error}>{error}</Text> : null}
      <Action title={busy ? "Saving…" : "Save event"} onPress={save} disabled={busy} />
    </FormSheet>
  )
}
