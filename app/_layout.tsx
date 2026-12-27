import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { theme } from "@/src/theme";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        animation: "fade",
      }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="permissions" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="user/[username]" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chat/[username]" />
      </Stack>
    </>
  );
}
