import { ReactNode } from "react";
import { StyleSheet, Text as NativeText, TextProps, TextStyle } from "react-native";

function fontFor(style: TextStyle | null | undefined) {
  const weight = String(style?.fontWeight ?? "400");
  if (weight === "900" || weight === "800" || weight === "bold") return "Cairo_900Black";
  if (weight === "700") return "Cairo_700Bold";
  if (weight === "600") return "Cairo_600SemiBold";
  return "Cairo_400Regular";
}

/** Text wrapper that applies ANTER's official Cairo family while preserving per-label weights. */
export function AppText({ style, children, ...props }: TextProps & { children?: ReactNode }) {
  const flattened = StyleSheet.flatten(style);
  const family = flattened?.fontFamily || fontFor(flattened);
  return (
    <NativeText {...props} style={[{ fontFamily: family }, style]}>
      {children}
    </NativeText>
  );
}
