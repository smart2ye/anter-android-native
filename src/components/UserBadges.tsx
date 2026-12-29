import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { theme } from "@/src/theme";

type BadgeKey = "verified" | "early" | "founder";
type BadgePerson = { isVerified?: boolean; isEarlyMember?: boolean; isFounder?: boolean };

const BADGE_INFO: Record<BadgeKey, { title: string; description: string; symbol: string; color: string; soft: string; border: string }> = {
  verified: { title: "حساب موثّق", description: "حساب موثّق في ANTER، استوفى متطلبات التوثيق والثقة في المنصة. لا يعني ذلك توثيقًا حكوميًا للهوية.", symbol: "✓", color: "#168BFF", soft: "#E8F3FF", border: "#93C5FD" },
  early: { title: "عضو مبكّر", description: "من أوائل من آمنوا بـ ANTER وكانوا جزءًا من بدايات المجتمع.", symbol: "★", color: "#946200", soft: "#FFF2C8", border: "#F3CD68" },
  founder: { title: "مؤسس ANTER", description: "مؤسس ANTER — صاحب الرؤية والمشروع.", symbol: "♛", color: "#6D28D9", soft: "#F0E9FF", border: "#C4B5FD" },
};

export function UserBadges({ person, compact = false }: { person: BadgePerson; compact?: boolean }) {
  const [selected, setSelected] = useState<BadgeKey | null>(null);
  const keys: BadgeKey[] = [
    ...(person.isVerified ? ["verified" as const] : []),
    ...(person.isEarlyMember ? ["early" as const] : []),
    ...(person.isFounder ? ["founder" as const] : []),
  ];
  if (!keys.length) return null;
  const info = selected ? BADGE_INFO[selected] : null;
  return <>
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: compact ? 3 : 5 }}>
      {keys.map(key => {
        const item = BADGE_INFO[key];
        const dimension = compact ? 17 : 22;
        return <Pressable key={key} accessibilityRole="button" accessibilityLabel={item.title + "، عرض التفاصيل"} onPress={() => setSelected(key)} hitSlop={4}
          style={{ width: dimension, height: dimension, borderRadius: key === "verified" ? dimension / 2 : key === "early" ? 6 : 7, backgroundColor: item.color, borderWidth: 1, borderColor: item.border, alignItems: "center", justifyContent: "center", shadowColor: item.color, shadowOpacity: 0.2, shadowRadius: 3, elevation: 1 }}>
          <Text style={{ color: "#FFFFFF", fontSize: compact ? 10 : 13, lineHeight: compact ? 12 : 15, fontWeight: "900" }}>{item.symbol}</Text>
        </Pressable>;
      })}
    </View>
    <Modal visible={!!selected} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setSelected(null)}>
      <Pressable onPress={() => setSelected(null)} style={{ flex: 1, backgroundColor: "rgba(2, 6, 23, 0.68)", alignItems: "center", justifyContent: "center", padding: 26 }}>
        {info ? <Pressable onPress={() => {}} style={{ width: "100%", maxWidth: 340, backgroundColor: theme.colors.surface, borderRadius: 22, borderWidth: 1, borderColor: info.border, padding: 22, alignItems: "center" }}>
          <View style={{ width: 58, height: 58, borderRadius: selected === "verified" ? 29 : 17, backgroundColor: info.color, borderWidth: 2, borderColor: info.border, alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
            <Text style={{ color: "#FFFFFF", fontSize: 30, fontWeight: "900" }}>{info.symbol}</Text>
          </View>
          <Text style={{ color: theme.colors.text, fontSize: 19, fontWeight: "900", textAlign: "center" }}>{info.title}</Text>
          <Text style={{ color: theme.colors.muted, textAlign: "center", lineHeight: 23, marginTop: 10 }}>{info.description}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="إغلاق بطاقة الشارة" onPress={() => setSelected(null)} style={{ marginTop: 20, minWidth: 110, backgroundColor: info.soft, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10, alignItems: "center" }}>
            <Text style={{ color: info.color, fontWeight: "900" }}>حسنًا</Text>
          </Pressable>
        </Pressable> : null}
      </Pressable>
    </Modal>
  </>;
}
