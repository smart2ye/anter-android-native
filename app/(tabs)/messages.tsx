import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { apiRequest, Conversation } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";

export default function MessagesScreen() {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await apiRequest<{ conversations: Conversation[] }>("/conversations");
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
      <FlatList data={items} keyExtractor={(item, index) => item.username || String(index)} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary} />} ListEmptyComponent={!loading ? <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 36 }}>لا توجد محادثات لعرضها حالياً.</Text> : null} renderItem={({ item }) => (
        <View style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 10 }}>
          <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "800", fontSize: 16 }}>{item.name || item.username}</Text>
          <Text numberOfLines={1} style={{ color: theme.colors.muted, textAlign: "right", marginTop: 6 }}>{item.lastMessage || "ابدأ محادثة"}</Text>
        </View>
      )} />
    </View>
  );
}
