import { Tabs } from "expo-router";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppText as Text } from "@/src/components/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/src/theme";

const labels: Record<string, string> = {
  index: "الرئيسية",
  explore: "استكشاف",
  messages: "الرسائل",
  notifications: "الإشعارات",
  profile: "حسابي",
};

const icons: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
  index: { active: "home", inactive: "home-outline" },
  explore: { active: "compass", inactive: "compass-outline" },
  messages: { active: "chatbubble-ellipses", inactive: "chatbubble-ellipses-outline" },
  notifications: { active: "notifications", inactive: "notifications-outline" },
  profile: { active: "person-circle", inactive: "person-circle-outline" },
};

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={({ route }) => {
        const tabIcons = icons[route.name] ?? icons.index;
        return {
          headerShown: false,
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            borderTopWidth: 1,
            height: 62 + insets.bottom,
            paddingTop: 6,
            paddingBottom: Math.max(insets.bottom, 7),
            elevation: 12,
          },
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.muted,
          tabBarLabel: ({ color }) => (
            <Text style={{ color, fontSize: 10, fontWeight: "800", marginTop: 2 }}>
              {labels[route.name] ?? route.name}
            </Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 48,
                height: 31,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: focused ? theme.colors.primarySoft : "transparent",
              }}
            >
              <Ionicons
                name={focused ? tabIcons.active : tabIcons.inactive}
                size={22}
                color={String(color ?? theme.colors.muted)}
              />
            </View>
          ),
          tabBarAccessibilityLabel: labels[route.name] ?? route.name,
        };
      }}
    >
      <Tabs.Screen name="index" options={{ title: "الرئيسية" }} />
      <Tabs.Screen name="explore" options={{ title: "استكشاف" }} />
      <Tabs.Screen name="messages" options={{ title: "الرسائل" }} />
      <Tabs.Screen name="notifications" options={{ title: "الإشعارات" }} />
      <Tabs.Screen name="profile" options={{ title: "حسابي" }} />
    </Tabs>
  );
}
