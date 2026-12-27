import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";
import { API_ORIGIN } from "@/src/lib/config";

export default function ProfileScreen() {
  const [user, setUser] = useState<AnterUser | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ user: AnterUser }>("/me").then(r => setUser(r.user)).catch(e => setError(e instanceof Error ? e.message : "تعذر تحميل الحساب."));
  }, []);

  async function requestVerification() {
    try {
      const result = await apiRequest<{ message: string }>("/settings/email/verify/request", { method: "POST" });
      Alert.alert("تأكيد الحساب", result.message);
    } catch (e) { Alert.alert("تأكيد الحساب", e instanceof Error ? e.message : "تعذر إرسال الطلب."); }
  }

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
        <View style={{ alignItems: "center", marginBottom: 18 }}>
          <View style={{ width: 92, height: 92, borderRadius: 46, overflow: "hidden", backgroundColor: theme.colors.primarySoft, borderWidth: 2, borderColor: theme.colors.primary, alignItems: "center", justifyContent: "center" }}>
            {user.avatar ? <Image source={{ uri: user.avatar.startsWith("http") ? user.avatar : API_ORIGIN + user.avatar }} style={{ width: 92, height: 92 }} /> : <Text style={{ color: theme.colors.primary, fontSize: 34, fontWeight: "900" }}>{(user.name || user.username).slice(0, 1)}</Text>}
          </View>
        </View>
        <Text style={{ color: theme.colors.text, textAlign: "right", fontSize: 22, fontWeight: "800" }}>{user.name}</Text>
        <Text style={{ color: theme.colors.primary, textAlign: "right", marginTop: 6 }}>@{user.username}</Text>
        <Text style={{ color: user.emailVerified ? theme.colors.success : theme.colors.muted, textAlign: "right", marginTop: 8, fontSize: 12 }}>{user.emailVerified ? "البريد الإلكتروني مؤكّد" : "البريد الإلكتروني بانتظار التأكيد"}</Text>
        {!user.emailVerified ? <Pressable onPress={requestVerification} style={{ alignSelf: "flex-end", paddingVertical: 8 }}><Text style={{ color: theme.colors.primary, fontWeight: "800", fontSize: 12 }}>طلب تأكيد الحساب</Text></Pressable> : null}
        {!!user.bio && <Text style={{ color: theme.colors.muted, textAlign: "right", marginTop: 14 }}>{user.bio}</Text>}
      </> : null}
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right" }}>{error}</Text>}
      {user ? <Pressable onPress={() => router.push("/edit-profile")} style={{ marginTop: 18, backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.border, borderWidth: 1, padding: 14, borderRadius: 13, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>تعديل الملف الشخصي</Text></Pressable> : null}
      <Pressable onPress={() => router.push("/settings")} style={{ marginTop: 10, backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.border, borderWidth: 1, padding: 14, borderRadius: 13, alignItems: "center" }}><Text style={{ color: theme.colors.text, fontWeight: "900" }}>الإعدادات والخصوصية والأمان</Text></Pressable>
      <Pressable onPress={logout} disabled={busy} style={{ marginTop: 30, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.border, padding: 15, borderRadius: 14, alignItems: "center" }}>
        <Text style={{ color: theme.colors.text, fontWeight: "800" }}>{busy ? "جارٍ تسجيل الخروج..." : "تسجيل الخروج"}</Text>
      </Pressable>
    </View>
  );
}
