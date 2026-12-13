import { Tabs, Redirect } from "expo-router"
import { OpeningApp } from "../../components/planning"
import { CalendarDays, Users, DollarSign, CheckSquare, MoreHorizontal, Plane } from "lucide-react-native"
import { useApp } from "../../contexts/AppContext"

export default function TabLayout() {
  const { user, wedding, isLoading } = useApp()

  if (isLoading) return <OpeningApp />

  if (!user) return <Redirect href="/(auth)/sign-in" />
  if (!wedding) return <Redirect href="/onboarding" />

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#642f39",
        tabBarInactiveTintColor: "#594340",
        tabBarLabelStyle: { fontSize: 13, fontWeight: "600" },
        tabBarItemStyle: { minHeight: 48 },
        tabBarStyle: { backgroundColor: "#FFFFFF", borderTopColor: "#EDE0D4" },
        headerStyle: { backgroundColor: "#FDF8F5" },
        headerTitleStyle: { color: "#3D2B1F", fontWeight: "700" },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Events",
          tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="guests"
        options={{
          title: "Guests",
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: "Expenses",
          tabBarIcon: ({ color, size }) => <DollarSign color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="travel"
        options={{
          title: "Travel",
          tabBarIcon: ({ color, size }) => <Plane color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tasks",
          tabBarIcon: ({ color, size }) => <CheckSquare color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ color, size }) => <MoreHorizontal color={color} size={size} />,
        }}
      />
    </Tabs>
  )
}
