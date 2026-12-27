import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { theme } from "@/src/theme";

type Message = { id: number; senderId: number; content: string; createdAt: string; isRead: boolean };

export default function ChatScreen() {
  const params = useLocalSearchParams<{ username: string }>();
  const username = String(params.username || "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!username) return;
    try {
      const [chat, me] = await Promise.all([
        apiRequest<{ messages: Message[] }>(`/conversations/${encodeURIComponent(username)}/messages`),
        apiRequest<{ user: AnterUser }>("/me"),
      ]);
      setMessages(chat.messages ?? []);
      setCurrentUserId(me.user.id);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل الرسائل.");
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    void load();
    const refresh = setInterval(() => { void load(); }, 5000);
    return () => clearInterval(refresh);
  }, [load]);

  async function send() {
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    setError("");
    try {
      const result = await apiRequest<{ message: Message }>(`/conversations/${encodeURIComponent(username)}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      setMessages(current => [...current, result.message]);
      setDraft("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر إرسال الرسالة.");
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 52 }}>
      <View style={{ paddingHorizontal: 18, paddingBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
        <Pressable onPress={() => router.back()}><Text style={{ color: theme.colors.primary, fontSize: 16 }}>رجوع</Text></Pressable>
        <Text style={{ color: theme.colors.text, fontSize: 20, fontWeight: "900" }}>@{username}</Text>
      </View>
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", paddingHorizontal: 18, paddingTop: 8 }}>{error}</Text>}
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        data={messages}
        keyExtractor={item => String(item.id)}
        refreshing={loading}
        onRefresh={load}
        renderItem={({ item }) => {
          const mine = item.senderId === currentUserId;
          return (
            <View style={{ alignSelf: mine ? "flex-start" : "flex-end", maxWidth: "86%", backgroundColor: mine ? theme.colors.primarySoft : theme.colors.surfaceRaised, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 16, padding: 12 }}>
              <Text style={{ color: theme.colors.text, textAlign: "right", lineHeight: 22 }}>{item.content}</Text>
            </View>
          );
        }}
        ListEmptyComponent={loading ? <ActivityIndicator color={theme.colors.primary} /> : <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 28 }}>لا توجد رسائل بعد.</Text>}
      />
      <View style={{ padding: 12, flexDirection: "row", gap: 8, borderTopWidth: 1, borderTopColor: theme.colors.border }}>
        <Pressable disabled={sending || !draft.trim()} onPress={send} style={{ backgroundColor: theme.colors.primary, borderRadius: 14, justifyContent: "center", paddingHorizontal: 18, opacity: sending || !draft.trim() ? 0.5 : 1 }}>
          <Text style={{ color: theme.colors.background, fontWeight: "900" }}>{sending ? "..." : "إرسال"}</Text>
        </Pressable>
        <TextInput value={draft} onChangeText={setDraft} placeholder="اكتب رسالة..." placeholderTextColor={theme.colors.muted} multiline textAlign="right" style={{ flex: 1, maxHeight: 110, color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 }} />
      </View>
    </View>
  );
}
