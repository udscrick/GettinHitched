import { ScrollView, Text, View } from "react-native"
import { Redirect, Stack } from "expo-router"
import { activityResourceLabel } from "@gettinhitched/types"
import { useApp } from "../contexts/AppContext"
import { collaboratorApi } from "../lib/api"
import { Loading, ui, useFocusedData } from "../components/planning"

export default function ActivityScreen() {
  const { user, isLoading } = useApp()
  const { data, error, loading, refreshing, reload } = useFocusedData(user?.id ?? null, collaboratorApi.activity)
  if (!isLoading && !user) return <Redirect href="/(auth)/sign-in" />

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <Stack.Screen options={{ title: "Activity log" }} />
      <View style={ui.hero}>
        <Text style={ui.title}>Activity log</Text>
        <Text style={ui.text}>Recent changes made by collaborators using an access code.</Text>
      </View>
      <Loading loading={isLoading || loading} error={error} retry={reload} refreshing={refreshing} label="Loading activity…" />
      {data?.activity.length === 0 && <View style={ui.card}><Text style={ui.text}>No changes from access-code collaborators yet.</Text></View>}
      {data?.activity.map(item => (
        <View key={item.id} style={ui.card}>
          <Text style={ui.label}>{item.actorName}</Text>
          <Text style={ui.text}>{item.action} {activityResourceLabel(item.resource)}{item.target ? ` · ${item.target}` : ""}</Text>
          {item.fields.length > 0 && <Text style={ui.text}>{item.fields.map(activityResourceLabel).join(", ")}</Text>}
          <Text style={ui.text}>{new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</Text>
        </View>
      ))}
    </ScrollView>
  )
}
