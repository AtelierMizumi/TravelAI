import { useTheme } from "@/context/theme";
import { LIGHT_TOKENS } from "@/services/theme-tokens";
import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, View, type ViewProps } from "react-native";

type Icon = ComponentProps<typeof Ionicons>["name"];

export const adminList = StyleSheet.create({
  panel: {
    backgroundColor: LIGHT_TOKENS.surface,
    borderColor: LIGHT_TOKENS.border,
    borderWidth: 1,
    borderRadius: LIGHT_TOKENS.radiusLg,
    overflow: "hidden",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_TOKENS.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  title: { color: LIGHT_TOKENS.ink, fontSize: 16, fontWeight: "800" },
  hint: { color: LIGHT_TOKENS.inkMuted, fontSize: 12, marginTop: 4 },
  row: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT_TOKENS.border,
    flexWrap: "wrap",
  },
  body: { flexGrow: 1, flexBasis: 240, minWidth: 0, gap: 4 },
  name: { color: LIGHT_TOKENS.ink, fontSize: 14, fontWeight: "700" },
  sub: { color: LIGHT_TOKENS.inkMuted, fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 7, alignItems: "center" },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: LIGHT_TOKENS.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    alignSelf: "flex-start",
    borderRadius: 99,
    backgroundColor: LIGHT_TOKENS.surfaceAlt,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  badgeText: { color: LIGHT_TOKENS.accent, fontWeight: "700", fontSize: 11 },
  empty: { color: LIGHT_TOKENS.inkMuted, fontSize: 13, padding: 20, textAlign: "center" },
});

export function AdminAvatar({ style, ...props }: ViewProps) {
  const { tokens } = useTheme();
  return <View {...props} style={[adminList.avatar, { backgroundColor: tokens.surfaceAlt }, style]} />;
}

export function AdminBadge({ children }: PropsWithChildren) {
  const { tokens } = useTheme();
  return (
    <View style={[adminList.badge, { backgroundColor: tokens.surfaceAlt }]}>
      <Text style={[adminList.badgeText, { color: tokens.accent }]}>{children}</Text>
    </View>
  );
}

export function AdminButton({
  title,
  icon,
  onPress,
  disabled = false,
  tone = "soft",
}: {
  title: string;
  icon: Icon;
  onPress: () => void;
  disabled?: boolean;
  tone?: "primary" | "soft" | "danger";
}) {
  const { tokens } = useTheme();
  const [highlighted, setHighlighted] = useState(false);
  const color =
    tone === "primary"
      ? tokens.onAccent
      : tone === "danger"
        ? tokens.danger
        : tokens.ink;
  const bg =
    tone === "primary"
      ? highlighted
        ? tokens.accentHover
        : tokens.accent
      : tone === "danger"
        ? tokens.dangerSoft
        : highlighted
          ? tokens.border
          : tokens.surfaceAlt;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}
      onHoverIn={() => setHighlighted(true)}
      onHoverOut={() => setHighlighted(false)}
      onFocus={() => setHighlighted(true)}
      onBlur={() => setHighlighted(false)}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: tokens.radiusSm,
        borderWidth: 1,
        borderColor: tone === "primary" ? tokens.accent : tokens.border,
        backgroundColor: bg,
        opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
      })}
    >
      <Ionicons name={icon} size={15} color={color} />
      <Text style={{ color, fontSize: 12, fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );
}

export function AdminPanel({
  title,
  count,
  children,
}: PropsWithChildren<{ title: string; count?: number }>) {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        adminList.panel,
        {
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          borderRadius: tokens.radiusLg,
        },
      ]}
    >
      <View style={[adminList.header, { borderBottomColor: tokens.border }]}>
        <View>
          <Text style={[adminList.title, { color: tokens.ink }]}>{title}</Text>
          {count !== undefined && (
            <Text style={[adminList.hint, { color: tokens.inkMuted }]}>
              {count} kết quả
            </Text>
          )}
        </View>
      </View>
      {children}
    </View>
  );
}
