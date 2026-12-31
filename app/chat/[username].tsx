import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { router, useLocalSearchParams } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";

type Message = {
  id: number; senderId: number; receiverId?: number; content: string; createdAt: string;
  isRead: boolean; parentId?: number | null;
  parent?: { id: number; senderId: number; content: string; isDeletedEveryone: boolean } | null;
  attachment?: { name: string; mimeType: string; kind: string; downloadPath: string } | null;
};

async function appendPickedImage(form: FormData, field: string, asset: ImagePicker.ImagePickerAsset) {
  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error("تعذر قراءة الصورة المختارة من الجهاز.");
  const blob = await response.blob();
  if (!blob.size) throw new Error("ملف الصورة فارغ أو غير متاح.");
  form.append(field, blob, asset.fileName || "anter-image.jpg");
}

function attachmentUrl(path: string) {
  return path.startsWith("http") ? path : API_ORIGIN + "/api/mobile/v1" + path;
}

export default function ChatScreen() {
  const params = useLocalSearchParams<{ username: string }>();
  const username = String(params.username || "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [otherUser, setOtherUser] = useState<AnterUser | null>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [attachmentHeaders, setAttachmentHeaders] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!username) return;
    try {
      const [chat, me, token] = await Promise.all([
        apiRequest<{ user: AnterUser; messages: Message[] }>(`/conversations/${encodeURIComponent(username)}/messages`),
        apiRequest<{ user: AnterUser }>("/me"),
        session.getToken(),
      ]);
      setMessages(chat.messages ?? []);
      setOtherUser(chat.user);
      setCurrentUserId(me.user.id);
      if (token) setAttachmentHeaders({ Authorization: `Bearer ${token}` });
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

  async function chooseImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("صلاحية الصور", "اسمح لأنتر بالوصول إلى الصور لاختيار مرفق.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
    if (!result.canceled && result.assets?.[0]) {
      setSelectedImage(result.assets[0]);
      setSelectedFile(null);
    }
  }

  async function openAttachment(item: Message) {
    if (!item.attachment) return;
    try {
      const safeName = item.attachment.name.replace(/[^a-zA-Z0-9._-]/g, "_") || ("anter-file-" + item.id);
      const target = (FileSystem.documentDirectory || FileSystem.cacheDirectory || "") + safeName;
      const downloaded = await FileSystem.downloadAsync(attachmentUrl(item.attachment.downloadPath), target, { headers: attachmentHeaders });
      await Sharing.shareAsync(downloaded.uri, { mimeType: item.attachment.mimeType, dialogTitle: item.attachment.name });
    } catch (e) {
      Alert.alert("المرفق", e instanceof Error ? e.message : "تعذر تنزيل المرفق أو فتحه.");
    }
  }

  async function chooseDocument() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/zip"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!result.canceled && result.assets?.[0]) {
        setSelectedFile(result.assets[0]);
        setSelectedImage(null);
      }
    } catch (e) { Alert.alert("المرفقات", e instanceof Error ? e.message : "تعذر اختيار الملف."); }
  }

  async function appendPickedFile(form: FormData, asset: DocumentPicker.DocumentPickerAsset) {
    const response = await fetch(asset.uri);
    if (!response.ok) throw new Error("تعذر قراءة الملف المختار.");
    const blob = await response.blob();
    if (!blob.size) throw new Error("الملف فارغ أو غير متاح.");
    form.append("attachment", blob, asset.name || "anter-document.pdf");
  }

  async function send() {
    const content = draft.trim();
    if ((!content && !selectedImage && !selectedFile) || sending) return;
    setSending(true);
    setError("");
    try {
      let result: { message: Message };
      if (selectedImage || selectedFile) {
        const form = new FormData();
        form.append("content", content);
        if (selectedImage) await appendPickedImage(form, "attachment", selectedImage);
        if (selectedFile) await appendPickedFile(form, selectedFile);
        if (replyTo) form.append("parentId", String(replyTo.id));
        result = await apiRequest<{ message: Message }>("/conversations/" + encodeURIComponent(username) + "/messages", { method: "POST", body: form });
      } else {
        result = await apiRequest<{ message: Message }>(`/conversations/${encodeURIComponent(username)}/messages`, {
          method: "POST", body: JSON.stringify({ content, ...(replyTo ? { parentId: replyTo.id } : {}) }),
        });
      }
      setMessages(current => [...current.filter(x => x.id !== result.message.id), result.message]);
      setDraft("");
      setReplyTo(null);
      setSelectedImage(null);
      setSelectedFile(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر إرسال الرسالة.");
    } finally {
      setSending(false);
    }
  }

  function deleteMessage(message: Message) {
    const canDeleteEveryone = message.senderId === currentUserId;
    Alert.alert("حذف الرسالة", "اختر طريقة الحذف.", [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف لدي فقط", style: "destructive", onPress: () => void performDelete(message, "me") },
      ...(canDeleteEveryone ? [{ text: "حذف لدى الجميع", style: "destructive" as const, onPress: () => void performDelete(message, "everyone") }] : []),
    ]);
  }

  async function performDelete(message: Message, scope: "me" | "everyone") {
    try {
      await apiRequest(`/messages/${message.id}`, { method: "DELETE", body: JSON.stringify({ scope }) });
      setMessages(current => current.filter(item => item.id !== message.id));
    } catch (e) {
      Alert.alert("الحذف", e instanceof Error ? e.message : "تعذر حذف الرسالة.");
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: 48 }}>
      <View style={{ paddingHorizontal: 16, paddingBottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
        <Pressable onPress={() => router.back()}><Text style={{ color: theme.colors.primary, fontSize: 16 }}>رجوع</Text></Pressable>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: "900" }}>{otherUser?.name || "المحادثة"}</Text>
          <Text style={{ color: otherUser?.isOnline ? theme.colors.success : theme.colors.muted, fontSize: 11 }}>{otherUser?.isOnline ? "متصل الآن" : "غير متصل"}</Text>
        </View>
      </View>
      {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", paddingHorizontal: 16, paddingTop: 8 }}>{error}</Text>}
      <FlatList style={{ flex: 1 }} contentContainerStyle={{ padding: 14, gap: 9 }} data={messages} keyExtractor={item => String(item.id)} refreshing={loading} onRefresh={load}
        renderItem={({ item }) => {
          const mine = item.senderId === currentUserId;
          const imageAttachment = item.attachment?.kind === "image";
          return <Pressable onLongPress={() => deleteMessage(item)} onPress={() => setReplyTo(item)}
            style={{ alignSelf: mine ? "flex-start" : "flex-end", maxWidth: "88%", minWidth: 100, backgroundColor: mine ? theme.colors.primarySoft : theme.colors.surfaceRaised, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 16, padding: 11 }}>
            {item.parent ? <View style={{ borderRightWidth: 3, borderRightColor: theme.colors.primary, paddingRight: 8, marginBottom: 7 }}>
              <Text style={{ color: theme.colors.primary, textAlign: "right", fontSize: 11, fontWeight: "800" }}>رد على رسالة</Text>
              <Text numberOfLines={2} style={{ color: theme.colors.muted, textAlign: "right", fontSize: 12 }}>{item.parent.isDeletedEveryone ? "تم حذف الرسالة" : item.parent.content}</Text>
            </View> : null}
            {!!item.content && <Text style={{ color: theme.colors.text, textAlign: "right", lineHeight: 22 }}>{item.content}</Text>}
            {item.attachment && imageAttachment ? <Image source={{ uri: attachmentUrl(item.attachment.downloadPath), headers: attachmentHeaders }} resizeMode="cover" style={{ width: 210, height: 170, borderRadius: 10, marginTop: 7, backgroundColor: theme.colors.surface }} /> : null}
            {item.attachment && !imageAttachment ? <Pressable onPress={() => void openAttachment(item)}><Text style={{ color: theme.colors.primary, textAlign: "right", marginTop: 6 }}>📎 {item.attachment.name} · فتح</Text></Pressable> : null}
            <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 9, marginTop: 5 }}>{new Date(item.createdAt).toLocaleTimeString()} {mine && item.isRead ? " · تمت القراءة" : ""}</Text>
          </Pressable>;
        }}
        ListEmptyComponent={loading ? <ActivityIndicator color={theme.colors.primary} /> : <Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 28 }}>ابدأ أول محادثة بينكما.</Text>} />
      {replyTo ? <View style={{ marginHorizontal: 12, padding: 9, borderRadius: 10, backgroundColor: theme.colors.surfaceRaised, flexDirection: "row", justifyContent: "space-between" }}>
        <Pressable onPress={() => setReplyTo(null)}><Text style={{ color: theme.colors.danger }}>إلغاء ×</Text></Pressable>
        <Text numberOfLines={1} style={{ color: theme.colors.primary, flex: 1, textAlign: "right" }}>رد على: {replyTo.content || replyTo.attachment?.name || "مرفق"}</Text>
      </View> : null}
      {selectedImage ? <View style={{ marginHorizontal: 12, padding: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Pressable onPress={() => setSelectedImage(null)}><Text style={{ color: theme.colors.danger }}>إزالة الصورة ×</Text></Pressable>
        <Image source={{ uri: selectedImage.uri }} style={{ width: 58, height: 58, borderRadius: 8 }} />
      </View> : null}
      {selectedFile ? <View style={{ marginHorizontal: 12, padding: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: theme.colors.surfaceRaised, borderRadius: 10 }}>
        <Pressable onPress={() => setSelectedFile(null)}><Text style={{ color: theme.colors.danger }}>إزالة الملف ×</Text></Pressable>
        <Text numberOfLines={1} style={{ color: theme.colors.text, flex: 1, textAlign: "right" }}>📎 {selectedFile.name}</Text>
      </View> : null}
      <View style={{ padding: 10, flexDirection: "row", gap: 7, alignItems: "flex-end", borderTopWidth: 1, borderTopColor: theme.colors.border }}>
        <Pressable onPress={chooseImage} style={{ padding: 10, borderRadius: 12, backgroundColor: theme.colors.surfaceRaised }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>صورة</Text></Pressable>
        <Pressable onPress={chooseDocument} style={{ padding: 10, borderRadius: 12, backgroundColor: theme.colors.surfaceRaised }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>ملف</Text></Pressable>
        <Pressable disabled={sending || (!draft.trim() && !selectedImage && !selectedFile)} onPress={send} style={{ backgroundColor: theme.colors.primary, borderRadius: 13, justifyContent: "center", paddingHorizontal: 15, paddingVertical: 13, opacity: sending || (!draft.trim() && !selectedImage && !selectedFile) ? 0.5 : 1 }}>
          <Text style={{ color: theme.colors.background, fontWeight: "900" }}>{sending ? "..." : "إرسال"}</Text>
        </Pressable>
        <TextInput value={draft} onChangeText={setDraft} placeholder="اكتب رسالة..." placeholderTextColor={theme.colors.muted} multiline textAlign="right" style={{ flex: 1, maxHeight: 110, color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10 }} />
      </View>
      <Text style={{ color: theme.colors.muted, textAlign: "center", fontSize: 10, paddingBottom: 5 }}>اضغط على الرسالة للرد، واضغط مطولاً للحذف</Text>
    </View>
  );
}
