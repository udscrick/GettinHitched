import { Stack } from "expo-router"
import { Redirect } from "expo-router"
import { useApp } from "../../contexts/AppContext"
import { OpeningApp } from "../../components/planning"

export default function AuthLayout() {
  const { user, isLoading } = useApp()

  if (isLoading) return <OpeningApp />

  if (user) {
    return <Redirect href="/(tabs)/" />
  }

  return (
    <Stack screenOptions={{ headerShown: false }} />
  )
}
