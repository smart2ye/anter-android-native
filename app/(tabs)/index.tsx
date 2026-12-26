import { ScrollView, Text, View } from "react-native";
import { theme } from "@/src/theme";

function SectionTitle({ title, action }: { title: string; action?: string }) {
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
      <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: "900" }}>{title}</Text>
      {action ? <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "800" }}>{action}</Text> : null}
    </View>
  );
}

export default function HomeScreen() {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 54, paddingBottom: 30 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
        <View>
          <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "900", letterSpacing: 2, textAlign: "right" }}>ANTER • SOCIAL</Text>
          <Text style={{ color: theme.colors.text, fontSize: 27, fontWeight: "900", textAlign: "right", marginTop: 5 }}>مساحتك، بطريقتك.</Text>
        </View>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: theme.colors.primarySoft, borderWidth: 1, borderColor: theme.colors.border, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: theme.colors.primary, fontSize: 22, fontWeight: "900" }}>A</Text>
        </View>
      </View>

      <View style={{ marginTop: 22, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 18, padding: 15 }}>
        <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 13 }}>مرحباً بك في أنتر 👋</Text>
        <Text style={{ color: theme.colors.text, textAlign: "right", fontSize: 16, fontWeight: "800", marginTop: 5 }}>مساحة تجمعك بمن يهمّك.</Text>
        <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 12, lineHeight: 20, marginTop: 5 }}>تابع اللحظات والأفكار الجديدة، وابقَ قريباً من مجتمعك.</Text>
      </View>

      <View style={{ marginTop: 27 }}>
        <SectionTitle title="القصص" action="لحظات تختفي بعد وقت" />
        <View style={{ flexDirection: "row-reverse", alignItems: "center", backgroundColor: theme.colors.surface, borderRadius: 18, borderWidth: 1, borderColor: theme.colors.border, padding: 14 }}>
          <View style={{ width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: theme.colors.primary, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.primarySoft }}>
            <Text style={{ color: theme.colors.primary, fontSize: 25, fontWeight: "500" }}>＋</Text>
          </View>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "800", fontSize: 14 }}>مساحة القصص جاهزة</Text>
            <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 12, lineHeight: 19, marginTop: 4 }}>ستظهر قصصك وقصص الأصدقاء هنا عند تفعيل ربط القصص بالخادم.</Text>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 27 }}>
        <SectionTitle title="آخر المنشورات" action="الخلاصة" />
        <View style={{ backgroundColor: theme.colors.surface, borderRadius: 22, borderWidth: 1, borderColor: theme.colors.border, padding: 22, alignItems: "center" }}>
          <View style={{ width: 66, height: 66, borderRadius: 22, backgroundColor: theme.colors.surfaceRaised, alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
            <Text style={{ color: theme.colors.primary, fontSize: 30 }}>✦</Text>
          </View>
          <Text style={{ color: theme.colors.text, fontSize: 17, fontWeight: "900", textAlign: "center" }}>هنا تبدأ الحكايات</Text>
          <Text style={{ color: theme.colors.muted, fontSize: 13, textAlign: "center", lineHeight: 22, marginTop: 8 }}>الخلاصة الاجتماعية بانتظار ربط واجهة المنشورات المعتمدة. لن نعرض منشورات وهمية أو تفاعلات غير حقيقية.</Text>
          <View style={{ alignSelf: "stretch", height: 1, backgroundColor: theme.colors.border, marginVertical: 17 }} />
          <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "800", textAlign: "center" }}>ANTER · أكثر من مجرد شبكة اجتماعية</Text>
        </View>
      </View>

      <Text style={{ color: theme.colors.muted, fontSize: 11, textAlign: "center", marginTop: 25 }}>صُمّم ليكون مكانك الأقرب ✨</Text>
    </ScrollView>
  );
}
