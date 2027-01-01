import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, RefreshControl, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router, useFocusEffect } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

type Item = {
  id: number;
  action: string;
  isRead: boolean;
  createdAt: string;
  actor: { id: number; name: string; username: string; avatar?: string };
  postId?: number;
  commentId?: number;
};

const labels: Record<string, string> = {
  like: "أعجب بمنشورك",
  like_comment: "أعجب بتعليقك",
  like_video: "أعجب بمقطعك",
  comment: "علّق على منشورك",
  comment_video: "علّق على مقطعك",
  reply: "رد على تعليقك",
  reply_video: "رد على تعليقك في مقطع",
  follow: "بدأ بمتابعتك",
  message: "أرسل لك رسالة",
  voice_message: "أرسل لك رسالة صوتية",
  file_message: "أرسل لك ملفًا",
  voice_call: "اتصل بك صوتيًا",
  wall_post: "كتب على حائطك",
  mention: "أشار إليك",
  mention_post: "ذكرك في منشور",
  mention_comment: "ذكرك في تعليق",
  mention_group_post: "ذكر متابعيه في منشور",
  mention_group_comment: "ذكر متابعيه في تعليق",
  mention_all_post: "وجّه رسالة للجميع في منشور",
  mention_all_comment: "وجّه رسالة للجميع في تعليق",
  repost: "أعاد نشر منشورك",
  founder_post: "رسالة جديدة من المؤسس",
  early_member: "تم تكريمك كعضو مبكّر في ANTER 🌟",
  early_member_revoked: "تم إلغاء شارة العضو المبكّر",
  verification_approved: "تم توثيق حسابك ✓",
  verification_rejected: "لم يُقبل طلب التوثيق",
  report_resolved: "تمت مراجعة بلاغك",
  report_rejected: "تم رفض بلاغك",
  story_issue_fixed: "تم إصلاح مشكلة تقنية في القصة",
  terms_update: "تم تحديث الشروط والأحكام",
  video_lost: "تعذّر عرض أحد مقاطعك",
  username_suggestion: "اختر اسم مستخدم خاصًا بك",
  haraj_message: "أرسل لك رسالة في الحراج",
  haraj_comment: "علّق على إعلانك في الحراج",
  haraj_rating: "قيّمك في الحراج",
  content_under_review: "منشورك قيد المراجعة",
  content_restored: "تمت استعادة منشورك",
  content_removed: "تمت إزالة منشورك",
  warning: "لديك تنبيه من إدارة أنتر",
  suspended: "تم تعليق حسابك",
  banned: "تم حظر حسابك",
  unbanned: "تم رفع الحظر عن حسابك",
  account_restored: "تمت استعادة حسابك",
};

const SYSTEM_ACTIONS = new Set([
  "early_member",
  "early_member_revoked",
  "verification_approved",
  "verification_rejected",
  "report_resolved",
  "report_rejected",
  "story_issue_fixed",
  "terms_update",
  "video_lost",
  "username_suggestion",
  "content_under_review",
  "content_restored",
  "content_removed",
  "warning",
  "suspended",
  "banned",
  "unbanned",
  "account_restored",
  "founder_post",
]);

function relativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "الآن";
  if (seconds < 3600) return `قبل ${Math.floor(seconds / 60)} دقيقة`;
  if (seconds < 86400) return `قبل ${Math.floor(seconds / 3600)} ساعة`;
  if (seconds < 604800) return `قبل ${Math.floor(seconds / 86400)} يوم`;
  return new Date(timestamp).toLocaleDateString("ar");
}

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
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل الإشعارات.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function markRead() {
    try {
      await apiRequest("/notifications/read", { method: "POST" });
      setItems(old => old.map(x => ({ ...x, isRead: true })));
      setUnread(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحديث الإشعارات.");
    }
  }

  async function openItem(item: Item) {
    if (!item.isRead) {
      try {
        await apiRequest("/notifications/" + item.id + "/read", { method: "POST" });
        setItems(old => old.map(x => x.id === item.id ? { ...x, isRead: true } : x));
        setUnread(old => Math.max(0, old - 1));
      } catch {
        // لا نمنع فتح الوجهة إذا تعذر تحديث حالة القراءة.
      }
    }

    if (["message", "voice_message", "file_message", "voice_call"].includes(item.action)) {
      router.push({ pathname: "/chat/[username]", params: { username: item.actor.username } });
    } else if (item.action === "haraj_message" || item.action === "haraj_comment" || item.action === "haraj_rating") {
      router.push("/haraj-conversations");
    } else if (item.postId) {
      router.push({ pathname: "/post/[id]", params: { id: String(item.postId) } });
    } else {
      router.push({ pathname: "/user/[username]", params: { username: item.actor.username } });
    }
  }

  function confirmRemove(item: Item) {
    Alert.alert("حذف الإشعار", "هل تريد حذف هذا الإشعار؟", [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف", style: "destructive", onPress: () => void removeItem(item) },
    ]);
  }

  async function removeItem(item: Item) {
    try {
      await apiRequest("/notifications/" + item.id, { method: "DELETE" });
      setItems(old => old.filter(x => x.id !== item.id));
      if (!item.isRead) setUnread(u => Math.max(0, u - 1));
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر حذف الإشعار.");
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 52, paddingHorizontal: 18 }}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <Text style={{ color: theme.colors.text, fontSize: 27, fontWeight: "900" }}>
          الإشعارات {unread ? `(${unread})` : ""}
        </Text>
        <Pressable disabled={!unread} onPress={() => void markRead()} style={{ opacity: unread ? 1 : 0.45 }}>
          <Text style={{ color: theme.colors.primary, fontWeight: "800" }}>تحديد الكل كمقروء</Text>
        </Pressable>
      </View>

      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 10 }}>{error}</Text>}

      <FlatList
        data={items}
        keyExtractor={x => String(x.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={theme.colors.primary} />}
        ListEmptyComponent={
          loading
            ? <ActivityIndicator color={theme.colors.primary} />
            : <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 40 }}>لا توجد إشعارات حتى الآن.</Text>
        }
        renderItem={({ item }) => {
          const uri = item.actor.avatar
            ? (item.actor.avatar.startsWith("http") ? item.actor.avatar : API_ORIGIN + item.actor.avatar)
            : "";
          const label = labels[item.action] || "لديك إشعار جديد";
          const isSystem = SYSTEM_ACTIONS.has(item.action);

          return (
            <View style={{
              flexDirection: "row-reverse",
              alignItems: "center",
              padding: 12,
              marginBottom: 9,
              borderRadius: 15,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              opacity: item.isRead ? 0.78 : 1,
            }}>
              <Pressable onPress={() => void openItem(item)} style={{ flex: 1, flexDirection: "row-reverse", alignItems: "center" }}>
                <View style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  overflow: "hidden",
                  backgroundColor: theme.colors.primarySoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}>
                  {uri
                    ? <Image source={{ uri }} style={{ width: 42, height: 42 }} />
                    : <Text style={{ color: theme.colors.primary, fontWeight: "900" }}>{item.actor.name.slice(0, 1)}</Text>}
                </View>
                <View style={{ flex: 1, marginRight: 11 }}>
                  <Text style={{ color: theme.colors.text, textAlign: "right", lineHeight: 22 }}>
                    {isSystem ? (
                      <Text style={{ fontWeight: "800" }}>{label}</Text>
                    ) : (
                      <>
                        <Text style={{ fontWeight: "900" }}>{item.actor.name} </Text>{label}
                      </>
                    )}
                  </Text>
                  <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 11, marginTop: 4 }}>
                    {relativeTime(item.createdAt)}
                  </Text>
                </View>
                {!item.isRead ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.primary }} /> : null}
              </Pressable>
              <Pressable onPress={() => confirmRemove(item)} accessibilityRole="button" accessibilityLabel="حذف الإشعار" style={{ paddingHorizontal: 8, paddingVertical: 10 }}>
                <Text style={{ color: theme.colors.danger, fontWeight: "900" }}>×</Text>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}
