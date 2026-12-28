import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router, useFocusEffect } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

type ConversationRow = {
  user: AnterUser;
  latestMessage?: { content?: string; createdAt?: string; attachment?: { name?: string } };
  unreadCount: number;
  isMuted: boolean;
};

export default function MessagesScreen() {
  const [items, setItems] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest<{ conversations: ConversationRow[] }>("/conversations");
      setItems(result.conversations ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل المحادثات.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const online = items.filter(item => item.user.isOnline);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 54, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 15 }}><Text style={{ color: theme.colors.text, fontSize: 27, fontWeight: "900", textAlign: "right" }}>الرسائل</Text><Pressable onPress={() => router.push("/haraj-conversations")} style={{ backgroundColor: theme.colors.primarySoft, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 }}><Text style={{ color: theme.colors.primary, fontWeight: "900", fontSize: 12 }}>محادثات الحراج</Text></Pressable></View>
      {online.length ? <View style={{ marginBottom: 16 }}>
        <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "900", marginBottom: 9 }}>المتصلون الآن</Text>
        <FlatList horizontal inverted showsHorizontalScrollIndicator={false} data={online} keyExtractor={item => String(item.user.id)}
          renderItem={({ item }) => {
            const avatar = item.user.avatar ? (item.user.avatar.startsWith("http") ? item.user.avatar : API_ORIGIN + item.user.avatar) : "";
            return <Pressable onPress={() => router.push({ pathname: "/chat/[username]", params: { username: item.user.username } })} style={{ width: 74, alignItems: "center", marginLeft: 10 }}>
              <View style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: theme.colors.success, padding: 2, backgroundColor: theme.colors.surface }}>
                {avatar ? <Image source={{ uri: avatar }} style={{ width: "100%", height: "100%", borderRadius: 25 }} /> : <View style={{ flex: 1, borderRadius: 25, alignItems: "center", justifyContent: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>{(item.user.name || item.user.username).slice(0,1)}</Text></View>}
              </View>
              <Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 11, marginTop: 5 }}>{item.user.name || item.user.username}</Text>
            </Pressable>;
          }} />
      </View> : null}
      <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "900", marginBottom: 9 }}>المحادثات</Text>
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 12 }}>{error}</Text>}
      <FlatList data={items} keyExtractor={item => String(item.user.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary} />}
        ListEmptyComponent={loading ? <ActivityIndicator color={theme.colors.primary} /> : <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 36 }}>لا توجد محادثات لعرضها حالياً.</Text>}
        renderItem={({ item }) => {
          const avatar = item.user.avatar ? (item.user.avatar.startsWith("http") ? item.user.avatar : API_ORIGIN + item.user.avatar) : "";
          return <Pressable onPress={() => router.push({ pathname: "/chat/[username]", params: { username: item.user.username } })}
            style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 16, padding: 12, marginBottom: 9, flexDirection: "row-reverse", alignItems: "center" }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, overflow: "hidden", backgroundColor: theme.colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
              {avatar ? <Image source={{ uri: avatar }} style={{ width: 48, height: 48 }} /> : <Text style={{ color: theme.colors.primary, fontWeight: "900", fontSize: 18 }}>{(item.user.name || item.user.username).slice(0,1)}</Text>}
              {item.user.isOnline ? <View style={{ position: "absolute", bottom: 1, left: 1, width: 11, height: 11, borderRadius: 6, backgroundColor: theme.colors.success, borderWidth: 2, borderColor: theme.colors.surface }} /> : null}
            </View>
            <View style={{ flex: 1, marginRight: 11 }}>
              <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "800", fontSize: 15 }}>{item.user.name || item.user.username}</Text>
              <Text numberOfLines={1} style={{ color: theme.colors.muted, textAlign: "right", marginTop: 5 }}>{item.latestMessage?.content || (item.latestMessage?.attachment?.name ? "📎 " + item.latestMessage.attachment.name : "ابدأ محادثة")}</Text>
              <Text style={{ color: item.user.isOnline ? theme.colors.success : theme.colors.muted, textAlign: "right", fontSize: 10, marginTop: 3 }}>{item.user.isOnline ? "متصل الآن" : item.latestMessage?.createdAt ? new Date(item.latestMessage.createdAt).toLocaleString() : ""}</Text>
            </View>
            {item.unreadCount > 0 ? <Text style={{ color: theme.colors.background, backgroundColor: theme.colors.primary, overflow: "hidden", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, fontWeight: "900" }}>{item.unreadCount}</Text> : null}
          </Pressable>;
        }} />
    </View>
  );
}
