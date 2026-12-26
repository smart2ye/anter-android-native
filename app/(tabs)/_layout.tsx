import { Tabs } from "expo-router";
import { Text, View } from "react-native";
import { theme } from "@/src/theme";

const labels: Record<string, string> = {
  index: "الرئيسية",
  messages: "الرسائل",
  profile: "حسابي",
};

const symbols: Record<string, string> = {
  index: "⌂",
  messages: "▤",
  profile: "◎",
};

export default function TabsLayout() {
  return (
    <Tabs screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: {
        backgroundColor: theme.colors.surface,
        borderTopColor: theme.colors.border,
        borderTopWidth: 1,
        height: 70,
        paddingTop: 7,
        paddingBottom: 9,
        elevation: 12,
      },
      tabBarActiveTintColor: theme.colors.primary,
      tabBarInactiveTintColor: theme.colors.muted,
      tabBarLabel: ({ color }) => <Text style={{ color, fontSize: 11, fontWeight: "800", marginTop: 1 }}>{labels[route.name] ?? route.name}</Text>,
      tabBarIcon: ({ color, focused }) => (
        <View style={{
          minWidth: 48,
          height: 32,
          borderRadius: 12,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: focused ? theme.colors.primarySoft : "transparent",
        }}>
          <Text style={{ color, fontSize: 23, fontWeight: "800", lineHeight: 27 }}>{symbols[route.name] ?? "•"}</Text>
        </View>
      ),
    })}>
      <Tabs.Screen name="index" options={{ title: "الرئيسية" }} />
      <Tabs.Screen name="messages" options={{ title: "الرسائل" }} />
      <Tabs.Screen name="profile" options={{ title: "حسابي" }} />
    </Tabs>
  );
}
