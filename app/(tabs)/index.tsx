import { ScrollView, Text, View } from "react-native";
import { theme } from "@/src/theme";

export default function HomeScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }} contentContainerStyle={{ padding: 20, paddingTop: 58 }}>
      <Text style={{ color: theme.colors.primary, fontSize: 13, fontWeight: "800", textAlign: "right" }}>ANTER • SOCIAL</Text>
      <Text style={{ color: theme.colors.text, fontSize: 30, fontWeight: "900", textAlign: "right", marginTop: 8 }}>مساحتك، بطريقتك.</Text>
      <Text style={{ color: theme.colors.muted, fontSize: 14, textAlign: "right", marginTop: 8 }}>أهلاً بك في أنتر</Text>
      <View style={{ marginTop: 28, padding: 20, borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
        <Text style={{ color: theme.colors.text, fontSize: 17, fontWeight: "800", textAlign: "right" }}>الخلاصة الاجتماعية</Text>
        <Text style={{ color: theme.colors.muted, textAlign: "right", lineHeight: 24, marginTop: 10 }}>نعمل على ربط المنشورات والتفاعلات بواجهات الخادم المعتمدة. لن نعرض محتوى تجريبياً على أنه منشورات حقيقية.</Text>
      </View>
    </ScrollView>
  );
}
