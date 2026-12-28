import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import * as ImagePicker from "expo-image-picker";
import { Camera } from "expo-camera";
import * as Location from "expo-location";
import * as Contacts from "expo-contacts";
import * as Notifications from "expo-notifications";
import { theme } from "@/src/theme";

type PermissionKey = "camera" | "microphone" | "photos" | "location" | "contacts" | "notifications";
const colors = theme.colors;

export default function PermissionsScreen() {
  const [busy, setBusy] = useState<PermissionKey | null>(null);
  const [states, setStates] = useState<Partial<Record<PermissionKey, string>>>({});

  async function ask(key: PermissionKey) {
    if (busy) return;
    setBusy(key);
    try {
      let result: { granted: boolean; canAskAgain?: boolean };
      switch (key) {
        case "camera":
          result = await Camera.requestCameraPermissionsAsync();
          break;
        case "microphone":
          result = await Camera.requestMicrophonePermissionsAsync();
          break;
        case "photos":
          result = await ImagePicker.requestMediaLibraryPermissionsAsync();
          break;
        case "location":
          result = await Location.requestForegroundPermissionsAsync();
          break;
        case "contacts":
          result = await Contacts.requestPermissionsAsync();
          break;
        case "notifications": {
          const current = await Notifications.getPermissionsAsync();
          result = current.granted ? current : await Notifications.requestPermissionsAsync();
          break;
        }
      }
      const label = result.granted ? "مسموح" : result.canAskAgain === false ? "مرفوض من إعدادات الهاتف" : "لم يُسمح بعد";
      setStates(old => ({ ...old, [key]: label }));
      if (!result.granted) {
        Alert.alert("إذن غير مفعّل", result.canAskAgain === false
          ? "يمكنك تفعيله يدويًا من إعدادات الهاتف ← التطبيقات ← أنتر ← الأذونات."
          : "يمكنك المتابعة دون هذا الإذن، أو السماح به عند الحاجة.");
      } else {
        Alert.alert("تم تفعيل الإذن", "أصبح بإمكان أنتر استخدام هذه الميزة عند اختيارك لها.");
      }
    } catch (error) {
      Alert.alert("تعذر طلب الإذن", error instanceof Error ? error.message : "حاول مرة أخرى.");
    } finally {
      setBusy(null);
    }
  }

  const items: { key: PermissionKey; title: string; detail: string }[] = [
    { key: "camera", title: "الكاميرا", detail: "لالتقاط الصور والفيديو داخل أنتر." },
    { key: "microphone", title: "الميكروفون", detail: "لتسجيل الصوت مع الفيديو أو الرسائل الصوتية عند توفرها." },
    { key: "photos", title: "الصور والفيديو والملفات المرئية", detail: "لاختيار الصور والفيديو التي تريد نشرها أو إرسالها." },
    { key: "contacts", title: "جهات الاتصال", detail: "للعثور على أصدقائك بموافقتك؛ لن تُقرأ جهات الاتصال أو تُرفع تلقائيًا." },
    { key: "location", title: "الموقع أثناء الاستخدام", detail: "لمشاركة موقعك عندما تختار ذلك فقط، دون تتبع في الخلفية." },
    { key: "notifications", title: "الإشعارات", detail: "لتنبيهك بالرسائل والتفاعلات والتنبيهات المهمة." }
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 18, paddingTop: 52, paddingBottom: 40 }}>
      <Text style={{ color: colors.text, fontSize: 26, fontWeight: "900", textAlign: "right" }}>أذونات التطبيق</Text>
      <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 24, marginTop: 10, marginBottom: 18 }}>
        اختر تفعيل الإذن الذي تحتاجه. سيطلب أندرويد موافقتك، ويمكنك الرفض أو تغيير القرار لاحقًا من إعدادات الهاتف.
      </Text>
      {items.map(item => (
        <View key={item.key} style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 15, padding: 15, marginBottom: 11 }}>
          <Text style={{ color: colors.text, textAlign: "right", fontSize: 16, fontWeight: "900" }}>{item.title}</Text>
          <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 21, marginTop: 5 }}>{item.detail}</Text>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
            <Text style={{ color: states[item.key] === "مسموح" ? colors.success : colors.muted, fontSize: 12, fontWeight: "800" }}>{states[item.key] || "لم يتم التحقق"}</Text>
            <Pressable disabled={busy !== null} onPress={() => void ask(item.key)} style={{ minWidth: 112, backgroundColor: colors.primarySoft, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 13, alignItems: "center", opacity: busy && busy !== item.key ? 0.5 : 1 }}>
              {busy === item.key ? <ActivityIndicator color={colors.primary} /> : <Text style={{ color: colors.primary, fontWeight: "900" }}>طلب الإذن</Text>}
            </Pressable>
          </View>
        </View>
      ))}
      <Text style={{ color: colors.muted, fontSize: 11, textAlign: "right", lineHeight: 19, marginTop: 5 }}>
        لا يطلب أنتر سجل المكالمات أو الرسائل النصية أو الموقع في الخلفية. ولا يتم تفعيل أي إذن دون موافقتك من نافذة أندرويد.
      </Text>
    </ScrollView>
  );
}
