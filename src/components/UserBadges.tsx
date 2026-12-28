import { View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";

type BadgePerson = { isVerified?: boolean; isEarlyMember?: boolean; isFounder?: boolean };

export function UserBadges({ person, compact = false }: { person: BadgePerson; compact?: boolean }) {
  const size = compact ? 9 : 11;
  const pad = compact ? 4 : 7;
  return <View style={{ flexDirection: "row-reverse", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
    {person.isVerified ? <Text style={{ color: "#168BFF", backgroundColor: "#E8F3FF", paddingHorizontal: pad, paddingVertical: 2, borderRadius: 7, fontSize: size, fontWeight: "900" }}>✓</Text> : null}
    {person.isEarlyMember ? <Text style={{ color: "#8A5B00", backgroundColor: "#FFF2C8", paddingHorizontal: pad, paddingVertical: 2, borderRadius: 7, fontSize: size, fontWeight: "900" }}>★</Text> : null}
    {person.isFounder ? <Text style={{ color: "#6D28D9", backgroundColor: "#F0E9FF", paddingHorizontal: pad, paddingVertical: 2, borderRadius: 7, fontSize: size, fontWeight: "900" }}>♛</Text> : null}
  </View>;
}
