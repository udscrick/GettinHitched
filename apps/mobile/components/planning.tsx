import { useCallback, useState, type ReactNode } from "react"
import { useFocusEffect } from "expo-router"
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, type TextInputProps,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { ChevronRight } from "lucide-react-native"

export const colors = {
  background: "#fbf5f0",
  card: "#ffffff",
  border: "#e1d4ce",
  ink: "#392623",
  muted: "#594340",
  accent: "#642f39",
  accentLight: "#f2e7e2",
  red: "#a32131",
  green: "#365743",
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 28, gap: 12 },
  hero: { backgroundColor: colors.accentLight, borderRadius: 22, padding: 18, gap: 5 },
  title: { color: colors.ink, fontSize: 32, fontWeight: "800" },
  heading: { color: colors.ink, fontSize: 23, fontWeight: "700" },
  label: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  text: { color: colors.muted, fontSize: 16, lineHeight: 22 },
  error: { color: colors.red, fontSize: 16 },
  card: { backgroundColor: colors.card, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.border, gap: 6 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  field: { gap: 6 },
  input: { color: colors.ink, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 10, minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 10, fontSize: 17 },
  button: { minHeight: 50, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  tile: { minHeight: 82, flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 48, height: 48, borderRadius: 13, backgroundColor: colors.accentLight, alignItems: "center", justifyContent: "center" },
})

export function Action({ title, onPress, variant = "primary", disabled = false, selected }: {
  title: string; onPress: () => void; variant?: "primary" | "secondary" | "danger"; disabled?: boolean; selected?: boolean
}) {
  const backgroundColor = variant === "primary" ? colors.accent : colors.card
  const color = variant === "primary" ? colors.card : variant === "danger" ? colors.red : colors.accent
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [ui.button, { backgroundColor, borderColor: variant === "primary" ? colors.accent : colors.border, opacity: disabled ? 0.6 : pressed ? 0.78 : 1 }]}>
      <Text style={[ui.buttonText, { color }]}>{title}</Text>
    </Pressable>
  )
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} style={[ui.input, style]} {...props} />
    </View>
  )
}

export function Tile({ title, description, icon, onPress, tint }: {
  title: string; description?: string; icon: ReactNode; onPress: () => void; tint?: string
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, description].filter(Boolean).join(". ")}
      onPress={onPress} style={({ pressed }) => [ui.card, ui.tile, { opacity: pressed ? 0.8 : 1 }]}>
      <View style={[ui.icon, { backgroundColor: tint ?? colors.accentLight }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[ui.label, { fontSize: 19 }]}>{title}</Text>
        {description ? <Text style={ui.text}>{description}</Text> : null}
      </View>
      <ChevronRight color={colors.accent} size={22} />
    </Pressable>
  )
}

export function FormSheet({ open, title, busy, onCancel, headerAction, children }: {
  open: boolean; title: string; busy?: boolean; onCancel: () => void; children: ReactNode
  headerAction?: { title: string; onPress: () => void; disabled?: boolean }
}) {
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!busy) onCancel() }}>
      <SafeAreaView style={ui.screen}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <Text accessibilityRole="header" style={[ui.heading, { flex: 1 }]}>{title}</Text>
              {headerAction ? (
                <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(headerAction.disabled) }}
                  disabled={headerAction.disabled} onPress={headerAction.onPress}
                  style={({ pressed }) => [ui.button, { backgroundColor: colors.accent, borderColor: colors.accent, minHeight: 44, paddingHorizontal: 18, opacity: headerAction.disabled ? 0.6 : pressed ? 0.78 : 1 }]}>
                  <Text style={[ui.buttonText, { color: colors.card }]}>{headerAction.title}</Text>
                </Pressable>
              ) : null}
            </View>
            {children}
            <Action title="Cancel" variant="secondary" onPress={onCancel} disabled={busy} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

export function Loading({ error, loading, refreshing = false, retry, label = "Loading…" }: {
  error: string; loading: boolean; refreshing?: boolean; retry: () => void; label?: string
}) {
  if (loading || refreshing) {
    return (
      <View style={ui.row} accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={colors.accent} accessible={false} />
        <Text style={ui.text}>{refreshing ? "Updating…" : label}</Text>
      </View>
    )
  }
  if (!error) return null
  return <View style={ui.card}><Text accessibilityRole="alert" style={ui.error}>{error}</Text><Action title="Try again" variant="secondary" onPress={retry} /></View>
}

export function OpeningApp() {
  return (
    <View style={[ui.screen, { alignItems: "center", justifyContent: "center" }]}>
      <Loading loading error="" retry={() => {}} label="Opening your wedding plan…" />
    </View>
  )
}

export function useFocusedData<T>(key: string | null, load: (key: string) => Promise<T>) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string; refreshing?: boolean } | null>(null)
  const [version, setVersion] = useState(0)
  useFocusEffect(useCallback(() => {
    if (!key) return
    let current = true
    setResult(previous => ({
      key,
      data: previous?.key === key ? previous.data : undefined,
      refreshing: true,
    }))
    load(key)
      .then(data => { if (current) setResult({ key, data }) })
      .catch((error: Error) => {
        if (current) setResult(previous => ({ key, data: previous?.key === key ? previous.data : undefined, error: error.message }))
      })
    return () => { current = false }
  }, [key, load, version]))

  const current = result?.key === key ? result : null
  return {
    data: current?.data,
    error: current?.error ?? "",
    loading: Boolean(key && current?.data === undefined && !current?.error),
    refreshing: Boolean(current?.data !== undefined && current.refreshing),
    reload: () => setVersion(value => value + 1),
  }
}

export function EventPicker({ events, selected, onSelect }: {
  events: { id: string; name: string }[]; selected: string | null; onSelect: (id: string) => void
}) {
  if (events.length < 2) return null
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={ui.row}>
      {events.map(event => <Action key={event.id} title={event.name} variant={selected === event.id ? "primary" : "secondary"} selected={selected === event.id} onPress={() => onSelect(event.id)} />)}
    </ScrollView>
  )
}
