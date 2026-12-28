import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router, useFocusEffect } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";
import { API_ORIGIN } from "@/src/lib/config";

type ProfilePost = {
  id: number;
  content: string;
  createdAt: string;
  likeCount: number;
  commentCount: number;
  liked?: boolean;
  imageUrl?: string;
};

function mediaUrl(value?: string) {
  if (!value) return "";
  return value.startsWith("http") ? value : API_ORIGIN + value;
}

export default function ProfileScreen() {
  const [user, setUser] = useState<AnterUser | null>(null);
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    try {
      const me = await apiRequest<{ user: AnterUser }>("/me");
      setUser(me.user);
      const profile = await apiRequest<{ user: AnterUser; posts: ProfilePost[] }>(
        `/users/${encodeURIComponent(me.user.username)}`
      );
      setUser(profile.user || me.user);
      setPosts(profile.posts || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل الحساب.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function requestVerification() {
    try {
      const result = await apiRequest<{ message: string }>("/verification/request", { method: "POST" });
      Alert.alert("تأكيد الحساب", result.message);
    } catch (e) {
      Alert.alert("تأكيد الحساب", e instanceof Error ? e.message : "تعذر إرسال الطلب.");
    }
  }

  async function logout() {
    setBusy(true);
    try { await apiRequest("/auth/logout", { method: "POST" }); } catch { /* clear local session even if network is unavailable */ }
    await session.clear();
    router.replace("/login");
    setBusy(false);
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ padding: 22, paddingTop: 58, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary} />}
    >
      <Text style={{ color: theme.colors.text, fontSize: 28, fontWeight: "900", textAlign: "right", marginBottom: 24 }}>حسابي</Text>
      {loading && !user ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {user ? <>
        <View style={{ alignItems: "center", marginBottom: 18 }}>
          <View style={{ width: 92, height: 92, borderRadius: 46, overflow: "hidden", backgroundColor: theme.colors.primarySoft, borderWidth: 2, borderColor: theme.colors.primary, alignItems: "center", justifyContent: "center" }}>
            {user.avatar ? <Image source={{ uri: mediaUrl(user.avatar) }} style={{ width: 92, height: 92 }} /> : <Text style={{ color: theme.colors.primary, fontSize: 34, fontWeight: "900" }}>{(user.name || user.username).slice(0, 1)}</Text>}
          </View>
        </View>
        <Text style={{ color: theme.colors.text, textAlign: "right", fontSize: 22, fontWeight: "800" }}>{user.name}</Text>
        <Text style={{ color: theme.colors.primary, textAlign: "right", marginTop: 6 }}>@{user.username}</Text>
        <View style={{ flexDirection: "row-reverse", justifyContent: "center", flexWrap: "wrap", gap: 7, marginTop: 9 }}>
          {user.isVerified ? <Text style={{ color: "#168BFF", backgroundColor: "#E8F3FF", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, fontWeight: "900", fontSize: 11 }}>✓ موثّق</Text> : null}
          {user.isEarlyMember ? <Text style={{ color: "#8A5B00", backgroundColor: "#FFF2C8", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, fontWeight: "900", fontSize: 11 }}>★ عضو مبكر</Text> : null}
          {user.isFounder ? <Text style={{ color: "#6D28D9", backgroundColor: "#F0E9FF", paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, fontWeight: "900", fontSize: 11 }}>♛ مؤسس أنتر</Text> : null}
        </View>
        <View style={{ flexDirection: "row-reverse", justifyContent: "center", gap: 22, marginTop: 13 }}>
          <Text style={{ color: theme.colors.text, fontWeight: "900" }}>{(user as any).followerCount || 0} متابع</Text>
          <Text style={{ color: theme.colors.text, fontWeight: "900" }}>{(user as any).followingCount || 0} يتابع</Text>
        </View>
        <Text style={{ color: user.emailVerified ? theme.colors.success : theme.colors.muted, textAlign: "right", marginTop: 8, fontSize: 12 }}>{user.emailVerified ? "البريد الإلكتروني مؤكّد" : "البريد الإلكتروني بانتظار التأكيد"}</Text>
        {!user.emailVerified ? <Pressable onPress={requestVerification} style={{ alignSelf: "flex-end", paddingVertical: 8 }}><Text style={{ color: theme.colors.primary, fontWeight: "800", fontSize: 12 }}>طلب تأكيد الحساب</Text></Pressable> : null}
        {!!user.bio && <Text style={{ color: theme.colors.muted, textAlign: "right", marginTop: 14, lineHeight: 23 }}>{user.bio}</Text>}
        <Pressable onPress={() => router.push("/edit-profile")} style={{ marginTop: 18, backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.border, borderWidth: 1, padding: 14, borderRadius: 13, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>تعديل الملف الشخصي</Text></Pressable>
      </> : null}
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", marginTop: 12 }}>{error}</Text>}
      <Pressable onPress={() => router.push("/settings")} style={{ marginTop: 10, backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.border, borderWidth: 1, padding: 14, borderRadius: 13, alignItems: "center" }}><Text style={{ color: theme.colors.text, fontWeight: "900" }}>الإعدادات والخصوصية والأمان</Text></Pressable>
      <View style={{ flexDirection: "row-reverse", gap: 8, marginTop: 10 }}>
        <Pressable onPress={() => router.push("/year-in-review")} style={{ flex: 1, backgroundColor: theme.colors.primarySoft, padding: 12, borderRadius: 11, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>حصادي السنوي</Text></Pressable>
        <Pressable onPress={() => router.push("/creator")} style={{ flex: 1, backgroundColor: theme.colors.primarySoft, padding: 12, borderRadius: 11, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>لوحة المبدع</Text></Pressable>
        <Pressable onPress={() => router.push("/haraj")} style={{ flex: 1, backgroundColor: theme.colors.primarySoft, padding: 12, borderRadius: 11, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>الحراج</Text></Pressable>
      </View>

      <View style={{ marginTop: 26 }}>
        <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: "900" }}>منشوراتي</Text>
          <Text style={{ color: theme.colors.muted, fontSize: 12 }}>{posts.length} منشور</Text>
        </View>
        {!loading && !posts.length ? <View style={{ padding: 20, borderRadius: 15, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}><Text style={{ color: theme.colors.muted, textAlign: "center" }}>لم تنشر أي منشورات بعد. شارك أول منشور من الصفحة الرئيسية.</Text></View> : null}
        {posts.map(post => <View key={post.id} style={{ padding: 14, marginBottom: 11, borderRadius: 16, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
          <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 11 }}>{post.createdAt ? new Date(post.createdAt).toLocaleString() : ""}</Text>
          {!!post.content && <Text style={{ color: theme.colors.text, textAlign: "right", lineHeight: 24, marginTop: 9 }}>{post.content}</Text>}
          {!!post.imageUrl && <Image source={{ uri: mediaUrl(post.imageUrl) }} resizeMode="cover" style={{ width: "100%", height: 220, borderRadius: 12, marginTop: 10, backgroundColor: theme.colors.surfaceRaised }} />}
          <View style={{ flexDirection: "row-reverse", gap: 18, marginTop: 12 }}>
            <Text style={{ color: theme.colors.muted, fontSize: 12 }}>♥ {post.likeCount || 0}</Text>
            <Text style={{ color: theme.colors.muted, fontSize: 12 }}>التعليقات {post.commentCount || 0}</Text>
          </View>
        </View>)}
      </View>

      <Pressable onPress={logout} disabled={busy} style={{ marginTop: 20, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.border, padding: 15, borderRadius: 14, alignItems: "center" }}>
        <Text style={{ color: theme.colors.text, fontWeight: "800" }}>{busy ? "جارٍ تسجيل الخروج..." : "تسجيل الخروج"}</Text>
      </Pressable>
    </ScrollView>
  );
}
