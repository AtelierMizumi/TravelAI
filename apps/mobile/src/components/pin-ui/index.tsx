import { MotionIcon } from "@/components/motion-icon";
/** Native adapters of Pin UI's Liquid Tabs and Task Card interaction patterns.
 * Source: https://github.com/shadcn-labs/pin-ui (Rachit Thakur), MIT.
 * Reimplemented using Expo primitives; no DOM, CSS filters, or Motion dependency.
 */
import { DepthSurface } from "@/components/depth-surface";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { useTheme } from "@/context/theme";
import { useState, type ComponentProps } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export type PinTab = {
  id: string;
  label: string;
  icon?: ComponentProps<typeof Ionicons>["name"];
  count?: number;
};

export function PinTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: PinTab[];
  value: string;
  onChange: (id: string) => void;
}) {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.tabs,
        {
          backgroundColor: tokens.surfaceAlt,
          borderColor: tokens.border,
          borderRadius: tokens.radiusLg,
        },
      ]}
    >
      {tabs.map((tab) => (
        <PinTabButton
          key={tab.id}
          tab={tab}
          selected={value === tab.id}
          onPress={() => onChange(tab.id)}
        />
      ))}
    </View>
  );
}

function PinTabButton({
  tab,
  selected,
  onPress,
}: {
  tab: PinTab;
  selected: boolean;
  onPress: () => void;
}) {
  const { tokens } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const motion = useSharedValue(0);
  const reduced = useReducedMotion();
  const animated = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : 1 + motion.value * 0.06,
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onHoverIn={() => {
        setHovered(true);
        motion.set(withTiming(-1, { duration: 140 }));
      }}
      onHoverOut={() => {
        setHovered(false);
        motion.set(withTiming(0, { duration: 140 }));
      }}
      style={({ pressed }) => [
        styles.tab,
        { borderRadius: tokens.radiusMd },
        selected && {
          backgroundColor: tokens.accent,
          shadowColor: tokens.night,
          shadowOpacity: 0.14,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
        },
        (focused || hovered) && !selected && { borderColor: tokens.accent, backgroundColor: tokens.surface },
        pressed && { opacity: 0.78 },
      ]}
    >
      <Animated.View style={[styles.tabContent, animated]}>
        {tab.icon && (
          <Ionicons
            name={tab.icon}
            size={17}
            color={selected ? tokens.onAccent : tokens.inkMuted}
          />
        )}
        <Text
          style={[
            styles.tabText,
            { color: selected ? tokens.onAccent : tokens.inkMuted },
          ]}
        >
          {tab.label}
        </Text>
        {tab.count !== undefined && (
          <Text
            style={[
              styles.count,
              { color: selected ? tokens.onAccent : tokens.inkMuted, opacity: selected ? 0.85 : 1 },
            ]}
          >
            {tab.count}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function PinTaskCard({
  eyebrow,
  title,
  description,
  icon,
  action,
  onPress,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  action: string;
  onPress: () => void;
}) {
  const { tokens } = useTheme();
  const [active, setActive] = useState(false);
  return (
    <DepthSurface style={{ flexGrow: 1, flexBasis: 240 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${action}`}
        onPress={onPress}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        onPressIn={() => setActive(true)}
        onPressOut={() => setActive(false)}
        onHoverIn={() => setActive(true)}
        onHoverOut={() => setActive(false)}
        style={({ pressed }) => [
          styles.task,
          {
            backgroundColor: tokens.surface,
            borderColor: active ? tokens.accent : tokens.border,
            borderRadius: tokens.radiusLg,
          },
          active && { backgroundColor: tokens.surfaceAlt },
          pressed && { opacity: 0.82 },
        ]}
      >
        <View style={styles.taskTop}>
          <View
            style={[
              styles.taskIcon,
              { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
            ]}
          >
            <MotionIcon
              name={icon === "camera-outline" ? "camera" : icon === "bed-outline" ? "bed" : "compass"}
              active={active || undefined}
              size={24}
              color={tokens.accent}
            />
          </View>
          <Text style={[styles.eyebrow, { color: tokens.inkMuted }]}>{eyebrow}</Text>
          <Ionicons name="arrow-forward" size={18} color={tokens.accent} />
        </View>
        <Text
          style={[
            styles.taskTitle,
            { color: tokens.ink },
            Platform.OS === "web"
              ? ({ fontFamily: "var(--font-display)" } as unknown as object)
              : null,
          ]}
        >
          {title}
        </Text>
        <Text style={[styles.description, { color: tokens.inkMuted }]}>{description}</Text>
        <Text style={[styles.action, { color: tokens.accent }]}>{action} →</Text>
      </Pressable>
    </DepthSurface>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    padding: 6,
    borderWidth: 1,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  tab: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderColor: "transparent",
    minHeight: 46,
    justifyContent: "center",
  },
  tabContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  tabText: { fontSize: 14, fontWeight: "700" },
  count: { fontWeight: "700", fontSize: 12 },
  task: {
    flexGrow: 1,
    flexBasis: 240,
    padding: 24,
    gap: 14,
    borderWidth: 1,
  },
  taskTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  taskIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    flex: 1,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: "800",
  },
  taskTitle: {
    fontSize: 21,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  description: { fontSize: 14, lineHeight: 23 },
  action: { fontSize: 14, fontWeight: "800", marginTop: 4 },
});
