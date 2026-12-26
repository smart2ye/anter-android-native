import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";

type LoginResponse = { accessToken: string; user: { username: string } };

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function login() {
    if (!identifier.trim() || !password) {
      setError("أدخل اسم المستخدم أو البريد أو الهاتف وكلمة المرور.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        authenticated: false,
        body: JSON.stringify({ identifier: identifier.trim(), password, deviceName: "ANTER Android" }),
      });
      await session.saveToken(result.accessToken);
      router.replace("/(tabs)");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تسجيل الدخول.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: theme.colors.background }}>
      <View style={{ alignItems: "center", marginBottom: 38 }}>
        <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 18 }}>
          <Text style={{ color: theme.colors.primary, fontSize: 34, fontWeight: "900" }}>A</Text>
        </View>
        <Text style={{ color: theme.colors.text, fontSize: 34, fontWeight: "900" }}>أنتر</Text>
        <Text style={{ color: theme.colors.muted, fontSize: 14, marginTop: 8 }}>أكثر من مجرد شبكة اجتماعية</Text>
      </View>
      <Text style={{ color: theme.colors.text, fontSize: 23, fontWeight: "800", textAlign: "right", marginBottom: 18 }}>مرحباً بعودتك</Text>
      <TextInput value={identifier} onChangeText={setIdentifier} placeholder="اسم المستخدم أو البريد أو الهاتف" placeholderTextColor={theme.colors.muted} autoCapitalize="none" textAlign="right" style={{ color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 12 }} />
      <TextInput value={password} onChangeText={setPassword} placeholder="كلمة المرور" placeholderTextColor={theme.colors.muted} secureTextEntry textAlign="right" onSubmitEditing={login} style={{ color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 14 }} />
      {!!error && <Text accessibilityRole="alert" style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 12 }}>{error}</Text>}
      <Pressable disabled={busy} onPress={login} style={{ backgroundColor: theme.colors.primary, borderRadius: 14, padding: 16, alignItems: "center", opacity: busy ? 0.7 : 1 }}>
        {busy ? <ActivityIndicator color={theme.colors.background} /> : <Text style={{ color: theme.colors.background, fontWeight: "900", fontSize: 16 }}>تسجيل الدخول</Text>}
      </Pressable>
    </KeyboardAvoidingView>
  );
}
