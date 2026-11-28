import { useEffect, useState } from "react"
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { Link, useRouter } from "expo-router"
import { KeyRound } from "lucide-react-native"
import { normalizeFamilyPhone } from "@gettinhitched/types"
import { useApp } from "../../contexts/AppContext"
import { authApi } from "../../lib/api"
import { Action, Field, colors, ui } from "../../components/planning"

type Method = "family" | "personal" | "email"
type FamilyStep = "phone" | "code" | "name"

export default function SignInScreen() {
  const { signIn, signInWithCode, signInWithFamilyCode } = useApp()
  const router = useRouter()
  const [method, setMethod] = useState<Method>("family")
  const [step, setStep] = useState<FamilyStep>("phone")
  const [otherOptions, setOtherOptions] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const [registrationOpen, setRegistrationOpen] = useState(false)
  const [phone, setPhone] = useState("")
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const family = method === "family"

  useEffect(() => {
    let current = true
    if (method === "email") {
      authApi.options().then(options => { if (current) setRegistrationOpen(options.registrationOpen) }).catch(() => {})
    }
    return () => { current = false }
  }, [method])

  function selectMethod(value: Method) {
    setMethod(value)
    setStep("phone")
    setCode("")
    setPhone("")
    setName("")
    setShowCode(false)
    setOtherOptions(false)
    setError("")
  }

  async function submit() {
    if (busy) return
    setError("")
    if (family && step === "phone") {
      if (!normalizeFamilyPhone(phone)) { setError("Enter a valid mobile number. Include + and the country code if it’s outside India."); return }
      setStep("code")
      return
    }
    if (family && !code.trim()) { setError("Enter your family code."); return }
    if (family && step === "name" && !name.trim()) { setError("Enter your name."); return }
    if (method === "personal" && (!name.trim() || !code.trim())) { setError("Enter your name and personal access code."); return }
    if (method === "email" && (!email.trim() || !password)) { setError("Enter your email and password."); return }
    setBusy(true)
    try {
      if (family) {
        const signedIn = await signInWithFamilyCode(phone, code, step === "name" ? name : undefined)
        if (!signedIn) { setStep("name"); return }
      } else if (method === "personal") {
        await signInWithCode(name, code)
      } else {
        await signIn(email.trim().toLowerCase(), password)
      }
      router.replace("/(tabs)/")
    } catch (failure) { setError((failure as Error).message) }
    finally { setBusy(false) }
  }

  const helper = family
    ? step === "phone" ? "Start with your mobile number." : step === "code" ? "Enter the family code you were given." : "Enter the name we should show next to your edits."
    : method === "personal" ? "Enter the name and personal code you were given." : "Use your existing GettinHitched account."

  return (
    <SafeAreaView style={ui.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={[ui.content, { gap: 16 }]} keyboardShouldPersistTaps="handled">
          <Text style={[ui.label, { color: colors.accent, paddingVertical: 8 }]}>GettinHitched</Text>
          <View style={[ui.card, { padding: 18, gap: 16 }]}>
            <View style={ui.icon}><KeyRound color={colors.accent} size={24} /></View>
            <Text accessibilityRole="header" style={ui.title}>Sign in</Text>
            <Text style={ui.text}>{helper}</Text>
            {family && step === "phone" && <Field label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" maxLength={40} />}
            {(method === "personal" || family && step === "name") && <Field label="Your name" value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" maxLength={100} onSubmitEditing={family ? submit : undefined} />}
            {(method === "personal" || family && step === "code") && (
              <>
                <Field label={family ? "Family access code" : "Personal access code"} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} secureTextEntry={!showCode} maxLength={40} onSubmitEditing={submit} />
                <Action title={showCode ? "Hide access code" : "Show access code"} variant="secondary" onPress={() => setShowCode(current => !current)} />
              </>
            )}
            {method === "email" && (
              <>
                <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
                <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={submit} />
              </>
            )}
            {error ? <Text accessibilityRole="alert" style={ui.error}>{error}</Text> : null}
            <Action title={busy ? "Signing in…" : family && step !== "name" ? "Continue" : "Sign in"} onPress={submit} disabled={busy} />
            {family && step !== "phone" && <Action title={step === "name" ? "Back to family code" : "Change mobile number"} variant="secondary" disabled={busy} onPress={() => { setStep(step === "name" ? "code" : "phone"); setError("") }} />}
            {family && step === "phone" && <Action title={otherOptions ? "Hide other sign-in options" : "Other sign-in options"} variant="secondary" onPress={() => setOtherOptions(value => !value)} />}
            {family && step === "phone" && otherOptions && (
              <>
                <Action title="Use a personal access code" variant="secondary" onPress={() => selectMethod("personal")} />
                <Action title="Use email and password" variant="secondary" onPress={() => selectMethod("email")} />
              </>
            )}
            {!family && <Action title="Use the family code" variant="secondary" disabled={busy} onPress={() => selectMethod("family")} />}
            {method === "email" && registrationOpen && <Link href="/(auth)/sign-up" style={[ui.label, { paddingVertical: 12, textAlign: "center", color: colors.accent }]}>Create an account</Link>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
