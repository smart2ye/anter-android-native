import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";

export default function ProfileScreen() {
  const [user, setUser] = useState<AnterUser | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ user: AnterUser }>("/me").then(r => setUser(r.user)).catch(e => setError(e instanceof Error ? e.message : "تعذر تحميل الحساب."));
  }, []);

  async function logout() {
    setBusy(true);
    try { await apiRequest("/auth/logout", { method: "POST" }); } catch { /* clear local session even if network is unavailable */ }
    await session.clear();
    router.replace("/login");
    setBusy(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 22, paddingTop: 60 }}>
      <Text style={{ color: theme.colors.text, fontSize: 28, fontWeight: "900", textAlign: "right", marginBottom: 24 }}>حسابي</Text>
      {!user && !error ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {user ? <>
        <Text style={{ color: theme.colors.text, textAlign: "right", fontSize: 22, fontWeight: "800" }}>{user.name}</Text>
        <Text style={{ color: theme.colors.primary, textAlign: "right", marginTop: 6 }}>@{user.username}</Text>
        {!!user.bio && <Text style={{ color: theme.colors.muted, textAlign: "right", marginTop: 14 }}>{user.bio}</Text>}
      </> : null}
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right" }}>{error}</Text>}
      <Pressable onPress={logout} disabled={busy} style={{ marginTop: 30, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.border, padding: 15, borderRadius: 14, alignItems: "center" }}>
        <Text style={{ color: theme.colors.text, fontWeight: "800" }}>{busy ? "جارٍ تسجيل الخروج..." : "تسجيل الخروج"}</Text>
      </Pressable>
    </View>
  );
}
