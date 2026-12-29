import Constants from "expo-constants";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { AppText as Text } from "@/src/components/AppText";
import { theme } from "@/src/theme";

const colors = theme.colors;
const version = Constants.expoConfig?.version ?? "0.1.0-beta.1";
const links = [
  { label: "موقع ANTER", url: "https://anter-1.onrender.com/" },
  { label: "سياسة الخصوصية", url: "https://anter-1.onrender.com/privacy" },
  { label: "الشروط والأحكام", url: "https://anter-1.onrender.com/terms" },
  { label: "المساعدة وإرسال الملاحظات", url: "https://anter-1.onrender.com/help" },
];

export default function AboutScreen() {
  const card = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 18, paddingTop: 52, paddingBottom: 40 }}>
      <Pressable onPress={() => router.back()} style={{ alignSelf: "flex-end", paddingVertical: 8, marginBottom: 12 }}>
        <Text style={{ color: colors.primary, fontWeight: "800" }}>رجوع ←</Text>
      </Pressable>
      <View style={{ alignItems: "center", marginBottom: 22 }}>
        <View style={{ width: 92, height: 92, borderRadius: 25, backgroundColor: "#031E64", alignItems: "center", justifyContent: "center", marginBottom: 12 }}>
          <Text style={{ color: "#4FD8FF", fontSize: 42, fontWeight: "900" }}>A</Text>
        </View>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: "900" }}>عن أنتر</Text>
        <Text style={{ color: colors.muted, textAlign: "center", marginTop: 6 }}>أكثر من مجرد شبكة اجتماعية</Text>
        <View style={{ backgroundColor: colors.primarySoft, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 6, marginTop: 12 }}>
          <Text style={{ color: colors.primary, fontWeight: "900" }}>إصدار تجريبي Beta</Text>
        </View>
      </View>

      <View style={card}>
        <Text style={{ color: colors.text, textAlign: "right", fontSize: 17, fontWeight: "900", marginBottom: 9 }}>معلومات الإصدار</Text>
        <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 7 }}>
          <Text style={{ color: colors.muted }}>الإصدار</Text>
          <Text style={{ color: colors.text, fontWeight: "800" }}>{version}</Text>
        </View>
        <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 7 }}>
          <Text style={{ color: colors.muted }}>الحزمة</Text>
          <Text style={{ color: colors.text, fontWeight: "800" }}>com.smart2ye.anter</Text>
        </View>
        <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 7 }}>
          <Text style={{ color: colors.muted }}>القناة</Text>
          <Text style={{ color: colors.primary, fontWeight: "900" }}>Beta · Android</Text>
        </View>
        <Text style={{ color: colors.muted, textAlign: "right", fontSize: 12, lineHeight: 21, marginTop: 8 }}>
          هذه نسخة تجريبية؛ قد تتغير بعض المزايا أو تظهر أخطاء أثناء الاستخدام. نرحب بملاحظاتك للمساعدة في تحسين أنتر قبل الإصدار المستقر.
        </Text>
      </View>

      <View style={card}>
        <Text style={{ color: colors.text, textAlign: "right", fontSize: 17, fontWeight: "900", marginBottom: 8 }}>حول المنصة</Text>
        <Text style={{ color: colors.muted, textAlign: "right", lineHeight: 24 }}>
          أنتر مساحة اجتماعية عربية لمشاركة المنشورات والصور ومقاطع الفيديو، والتواصل، واكتشاف الأفكار والمجتمعات. نعمل على بناء تجربة عصرية تحترم المستخدم وخصوصيته.
        </Text>
      </View>

      <View style={card}>
        <Text style={{ color: colors.text, textAlign: "right", fontSize: 17, fontWeight: "900", marginBottom: 8 }}>روابط مهمة</Text>
        {links.map((item) => (
          <Pressable key={item.url} onPress={() => void Linking.openURL(item.url)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Text style={{ color: colors.primary, textAlign: "right", fontWeight: "800" }}>{item.label}  ‹</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ color: colors.muted, textAlign: "center", fontSize: 11, marginTop: 4 }}>ANTER · ادخل كما أنت.</Text>
    </ScrollView>
  );
}
