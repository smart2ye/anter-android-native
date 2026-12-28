import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router, useFocusEffect } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

type Item = { id: number; action: string; isRead: boolean; createdAt: string; actor: { id: number; name: string; username: string; avatar?: string }; postId?: number };
const labels: Record<string, string> = { like: "أعجب بمنشورك", comment: "علّق على منشورك", follow: "بدأ بمتابعتك", mention: "أشار إليك", reply: "رد على تعليقك" };

export default function NotificationsScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const result = await apiRequest<{ notifications: Item[]; unreadCount: number }>("/notifications");
      setItems(result.notifications || []);
      setUnread(result.unreadCount || 0);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل الإشعارات."); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  async function markRead() {
    try { await apiRequest("/notifications/read", { method: "POST" }); setItems(old => old.map(x => ({ ...x, isRead: true }))); setUnread(0); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث الإشعارات."); }
  }
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 52, paddingHorizontal: 18 }}>
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
      <Text style={{ color: theme.colors.text, fontSize: 27, fontWeight: "900" }}>الإشعارات {unread ? `(${unread})` : ""}</Text>
      <Pressable onPress={markRead}><Text style={{ color: theme.colors.primary, fontWeight: "800" }}>تحديد الكل كمقروء</Text></Pressable>
    </View>
    {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 10 }}>{error}</Text>}
    <FlatList data={items} keyExtractor={x => String(x.id)} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary} />} ListEmptyComponent={loading ? <ActivityIndicator color={theme.colors.primary} /> : <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 40 }}>لا توجد إشعارات حتى الآن.</Text>} renderItem={({ item }) => {
      const uri = item.actor.avatar ? (item.actor.avatar.startsWith("http") ? item.actor.avatar : API_ORIGIN + item.actor.avatar) : "";
      return <Pressable onPress={() => router.push({ pathname: "/user/[username]", params: { username: item.actor.username } })} style={{ flexDirection: "row-reverse", alignItems: "center", padding: 14, marginBottom: 9, borderRadius: 15, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, opacity: item.isRead ? 0.72 : 1 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, overflow: "hidden", backgroundColor: theme.colors.primarySoft, alignItems: "center", justifyContent: "center" }}>{uri ? <Image source={{ uri }} style={{ width: 42, height: 42 }} /> : <Text style={{ color: theme.colors.primary, fontWeight: "900" }}>{item.actor.name.slice(0,1)}</Text>}</View>
        <View style={{ flex: 1, marginRight: 11 }}><Text style={{ color: theme.colors.text, textAlign: "right", lineHeight: 22 }}><Text style={{ fontWeight: "900" }}>{item.actor.name} </Text>{labels[item.action] || "لديك نشاط جديد"}</Text><Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 11, marginTop: 4 }}>{new Date(item.createdAt).toLocaleString()}</Text></View>
        {!item.isRead ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.primary }} /> : null}
      </Pressable>;
    }} />
  </View>;
}
