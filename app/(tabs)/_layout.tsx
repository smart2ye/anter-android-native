import { Tabs } from "expo-router";
import { View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/src/theme";

const labels: Record<string, string> = { index: "الرئيسية", explore: "استكشاف", messages: "الرسائل", notifications: "الإشعارات", profile: "حسابي" };
const symbols: Record<string, string> = { index: "⌂", explore: "⌕", messages: "▤", notifications: "♧", profile: "◎" };

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false,
    tabBarStyle: {
      backgroundColor: theme.colors.surface,
      borderTopColor: theme.colors.border,
      borderTopWidth: 1,
      height: 58 + insets.bottom,
      paddingTop: 5,
      paddingBottom: Math.max(insets.bottom, 7),
      elevation: 12,
    },
    tabBarActiveTintColor: theme.colors.primary,
    tabBarInactiveTintColor: theme.colors.muted,
    tabBarLabel: ({ color }) => <Text style={{ color, fontSize: 10, fontWeight: "800", marginTop: 1 }}>{labels[route.name] ?? route.name}</Text>,
    tabBarIcon: ({ color, focused }) => <View style={{ minWidth: 44, height: 29, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: focused ? theme.colors.primarySoft : "transparent" }}>
      <Text style={{ color, fontSize: 21, fontWeight: "800", lineHeight: 25 }}>{symbols[route.name] ?? "•"}</Text>
    </View>,
  })}>
    <Tabs.Screen name="index" options={{ title: "الرئيسية" }} />
    <Tabs.Screen name="explore" options={{ title: "استكشاف" }} />
    <Tabs.Screen name="messages" options={{ title: "الرسائل" }} />
    <Tabs.Screen name="notifications" options={{ title: "الإشعارات" }} />
    <Tabs.Screen name="profile" options={{ title: "حسابي" }} />
  </Tabs>;
}
