import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";

export default function IndexScreen() {
  useEffect(() => {
    let alive = true;
    session.getToken().then(token => {
      if (!alive) return;
      router.replace(token ? "/(tabs)" : "/login");
    }).catch(() => router.replace("/login"));
    return () => { alive = false; };
  }, []);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.background }}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
}
