import { useState } from "react"
import { Alert, ScrollView, Share, Text, View } from "react-native"
import { Redirect, Stack } from "expo-router"
import type { AccessCodeSummary, NewAccessCode } from "@gettinhitched/types"
import { useApp } from "../contexts/AppContext"
import { collaboratorApi } from "../lib/api"
import { Action, Field, Loading, colors, ui, useFocusedData } from "../components/planning"

export default function AccessCodesScreen() {
  const { user, role, isLoading } = useApp()
  const canManage = role === "OWNER" || role === "ADMIN"
  const { data, error, loading, refreshing, reload } = useFocusedData(canManage && user ? user.id : null, collaboratorApi.list)
  const [name, setName] = useState("")
  const [issued, setIssued] = useState<(NewAccessCode & { family?: boolean }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState("")
  const [message, setMessage] = useState("")

  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  async function create(family = false) {
    if (busy) return
    if (!family && !name.trim()) { setFormError("Enter the collaborator’s name."); return }
    setBusy(true)
    setFormError("")
    setMessage("")
    try {
      const code = family ? await collaboratorApi.createFamily() : await collaboratorApi.create(name)
      setIssued({ ...code, family })
      if (!family) setName("")
      reload()
    } catch (failure) { setFormError((failure as Error).message) }
    finally { setBusy(false) }
  }

  function revoke(code: AccessCodeSummary, family = false) {
    Alert.alert("Revoke access?", family ? "This will sign out family members using this code." : `${code.name} will need a new code to sign in.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Revoke", style: "destructive", onPress: async () => {
        setBusy(true)
        setFormError("")
        try {
          await collaboratorApi.revoke(code.id, family)
          if (issued?.id === code.id) setIssued(null)
          setMessage(family ? "Family code revoked." : `Access revoked for ${code.name}.`)
          reload()
        } catch (failure) { setFormError((failure as Error).message) }
        finally { setBusy(false) }
      } },
    ])
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Access codes", headerBackTitle: "Settings" }} />
      <View style={ui.hero}>
        <Text style={ui.title}>Access codes</Text>
        <Text style={ui.text}>Share one family code or create a personal code for someone.</Text>
      </View>
      {!isLoading && !canManage && <Text style={ui.text}>Only wedding owners and admins can manage access codes.</Text>}
      {canManage && (
        <>
          <View style={ui.card}>
            <Text style={ui.label}>Family code</Text>
            <Text style={ui.text}>Family members use this code with their own mobile number and name.</Text>
            {data?.familyCode
              ? <Action title="Revoke family code" variant="danger" disabled={busy} onPress={() => { if (data.familyCode) revoke(data.familyCode, true) }} />
              : data && <Action title="Generate family code" disabled={busy} onPress={() => create(true)} />}
          </View>
          <Field label="Collaborator name" value={name} onChangeText={setName} maxLength={100} autoCapitalize="words" onSubmitEditing={() => create()} />
          <Action title={busy ? "Please wait…" : "Generate code"} onPress={() => create()} disabled={busy} />
          {issued && (
            <View style={ui.card}>
              <Text selectable style={ui.label}>{issued.name}</Text>
              <Text selectable style={[ui.heading, { color: colors.accent, letterSpacing: 1 }]}>{issued.code}</Text>
              <Text style={ui.text}>{issued.family ? "Share this code privately with your family. The code is shown once." : "Share this name and code privately. The code is shown once."}</Text>
              <Action title={issued.family ? "Share family code" : "Share name and code"} variant="secondary" onPress={async () => {
                try { await Share.share({ message: issued.family ? `GettinHitched family code: ${issued.code}` : `GettinHitched\nName: ${issued.name}\nAccess code: ${issued.code}` }) }
                catch { setFormError("You can select the name and code above to copy them.") }
              }} />
            </View>
          )}
          {formError ? <Text accessibilityRole="alert" style={ui.error}>{formError}</Text> : null}
          {message ? <Text accessibilityLiveRegion="polite" style={ui.text}>{message}</Text> : null}
          <Loading loading={loading} error={error} retry={reload} refreshing={refreshing} label="Loading access codes…" />
          {data?.codes.map(code => (
            <View key={code.id} style={[ui.card, ui.row, { justifyContent: "space-between" }]}>
              <Text style={[ui.label, { flexShrink: 1 }]}>{code.name}</Text>
              <Action title="Revoke" variant="danger" disabled={busy} onPress={() => revoke(code)} />
            </View>
          ))}
        </>
      )}
    </ScrollView>
  )
}
