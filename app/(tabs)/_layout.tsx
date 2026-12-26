import { Tabs } from "expo-router";
import { Text } from "react-native";
import { theme } from "@/src/theme";

const labels: Record<string, string> = {
  index: "الرئيسية",
  messages: "الرسائل",
  profile: "حسابي",
};

export default function TabsLayout() {
  return (
    <Tabs screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border, height: 64, paddingTop: 8, paddingBottom: 8 },
      tabBarActiveTintColor: theme.colors.primary,
      tabBarInactiveTintColor: theme.colors.muted,
      tabBarLabel: ({ color }) => <Text style={{ color, fontSize: 11, fontWeight: "700" }}>{labels[route.name] ?? route.name}</Text>,
    })}>
      <Tabs.Screen name="index" options={{ title: "الرئيسية" }} />
      <Tabs.Screen name="messages" options={{ title: "الرسائل" }} />
      <Tabs.Screen name="profile" options={{ title: "حسابي" }} />
    </Tabs>
  );
}
