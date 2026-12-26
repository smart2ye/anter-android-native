import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { theme } from "@/src/theme";

type ConversationRow = {
  user: AnterUser;
  latestMessage?: { content?: string; createdAt?: string };
  unreadCount: number;
  isMuted: boolean;
};

export default function MessagesScreen() {
  const [items, setItems] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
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

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 58, paddingHorizontal: 18 }}>
      <Text style={{ color: theme.colors.text, fontSize: 28, fontWeight: "900", textAlign: "right", marginBottom: 18 }}>الرسائل</Text>
      {loading ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 12 }}>{error}</Text>}
      <FlatList data={items} keyExtractor={item => String(item.user.id)} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary} />} ListEmptyComponent={!loading ? <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 36 }}>لا توجد محادثات لعرضها حالياً.</Text> : null} renderItem={({ item }) => (
        <Pressable onPress={() => router.push({ pathname: "/chat/[username]", params: { username: item.user.username } })} style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 10 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "800", fontSize: 16 }}>{item.user.name || item.user.username}</Text>
            {item.unreadCount > 0 ? <Text style={{ color: theme.colors.background, backgroundColor: theme.colors.primary, overflow: "hidden", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2, fontWeight: "900" }}>{item.unreadCount}</Text> : null}
          </View>
          <Text numberOfLines={1} style={{ color: theme.colors.muted, textAlign: "right", marginTop: 6 }}>{item.latestMessage?.content || "ابدأ محادثة"}</Text>
        </Pressable>
      )} />
    </View>
  );
}
