import { useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Platform, Pressable, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { registerPushDevice } from "@/src/lib/push";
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
      void registerPushDevice();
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
        <Image source={{ uri: "https://anter-1.onrender.com/static/img/logo.png" }} resizeMode="contain" style={{ width: 88, height: 88, marginBottom: 16 }} />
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
      <Pressable onPress={() => router.push('/register')} style={{ padding: 15, alignItems: 'center', marginTop: 8 }}>
        <Text style={{ color: theme.colors.primary, fontWeight: '800' }}>ليس لديك حساب؟ إنشاء حساب جديد</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL("https://anter-1.onrender.com/auth/reset_password_request")} style={{ padding: 8, alignItems: "center" }}><Text style={{ color: theme.colors.muted, fontWeight: "700" }}>نسيت كلمة المرور؟ استعادتها</Text></Pressable>
    </KeyboardAvoidingView>
  );
}
