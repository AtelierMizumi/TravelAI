import { HydrationSafeIonicon } from "@/components/hydration-safe-icon";
import { MotionScroll } from "@/components/motion-scroll";
import { MotionEntry } from "@/components/motion-entry";
import { DepthSurface } from "@/components/depth-surface";
import { useTheme } from "@/context/theme";
import { Link, type Href } from "expo-router";
import { type ComponentRef, type PropsWithChildren, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
  type TextProps,
} from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useAuth } from "@/context/auth";
import { LIGHT_TOKENS } from "@/services/theme-tokens";

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: "transparent" },
  content: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 92,
    gap: 24,
  },
  card: {
    backgroundColor: LIGHT_TOKENS.surface,
    borderWidth: 1,
    borderColor: LIGHT_TOKENS.border,
    borderRadius: LIGHT_TOKENS.radiusLg,
    padding: 24,
    gap: 14,
    shadowColor: LIGHT_TOKENS.night,
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: "800",
    letterSpacing: -0.7,
    color: LIGHT_TOKENS.ink,
    ...(Platform.OS === "web" ? ({ fontFamily: "var(--font-display)" } as unknown as object) : {}),
  },
  heading: {
    fontSize: 21,
    lineHeight: 29,
    fontWeight: "700",
    letterSpacing: -0.35,
    color: LIGHT_TOKENS.ink,
    ...(Platform.OS === "web" ? ({ fontFamily: "var(--font-display)" } as unknown as object) : {}),
  },
  text: { fontSize: 15, lineHeight: 25, color: LIGHT_TOKENS.ink },
  muted: { fontSize: 14, lineHeight: 22, color: LIGHT_TOKENS.inkMuted },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: LIGHT_TOKENS.accent,
  },
  divider: {
    height: 1,
    backgroundColor: LIGHT_TOKENS.border,
    width: "100%",
  },
  error: { color: LIGHT_TOKENS.danger, fontSize: 14, lineHeight: 22 },
  label: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.2,
    color: LIGHT_TOKENS.ink,
  },
  input: {
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: LIGHT_TOKENS.border,
    borderRadius: LIGHT_TOKENS.radiusMd,
    backgroundColor: LIGHT_TOKENS.surface,
    color: LIGHT_TOKENS.ink,
    fontSize: 15,
    minHeight: 48,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: LIGHT_TOKENS.accent,
    borderRadius: LIGHT_TOKENS.radiusMd,
    minHeight: 46,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: { color: LIGHT_TOKENS.onAccent, fontWeight: "700", fontSize: 14, letterSpacing: 0.2 },
  link: {
    color: LIGHT_TOKENS.accent,
    fontSize: 15,
    fontWeight: "600",
    paddingVertical: 8,
  },
  image: { width: "100%", height: 240, borderRadius: LIGHT_TOKENS.radiusMd },
});

const THEMED_COLORS = ["ink", "inkMuted", "accent", "danger"] as const;

/** Text that follows the theme: the `ui` styles above carry light-theme colors, unreadable on dark surfaces. */
export function ThemedText({ style, ...props }: TextProps) {
  const { isDark, tokens } = useTheme();
  const color = isDark ? StyleSheet.flatten(style)?.color : undefined;
  const key = color && THEMED_COLORS.find((name) => LIGHT_TOKENS[name] === color);
  return <Text {...props} style={key ? [style, { color: tokens[key] }] : style} />;
}

export function Screen({
  title,
  eyebrow,
  subtitle,
  children,
  protected: requiresAuth = false,
}: PropsWithChildren<{
  title: string;
  eyebrow?: string;
  subtitle?: string;
  protected?: boolean;
}>) {
  const { user, loading } = useAuth();
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const compact = width < 600;
  return (
    <MotionEntry kind="page">
      <MotionScroll
        style={[ui.page, { backgroundColor: tokens.bg }]}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          ui.content,
          compact && { paddingHorizontal: 16, paddingTop: 20 },
        ]}
      >
        <View style={{ gap: 6 }}>
          {!!eyebrow && <Text style={[ui.eyebrow, { color: tokens.accent }]}>{eyebrow}</Text>}
          <Text
            style={[
              ui.title,
              {
                color: tokens.ink,
                ...(Platform.OS === "web" ? ({ fontFamily: "var(--font-display)" } as unknown as object) : {}),
              },
              compact && { fontSize: 27, lineHeight: 34, letterSpacing: -0.5 },
            ]}
          >
            {title}
          </Text>
          {!!subtitle && <Text style={[ui.muted, { color: tokens.inkMuted }]}>{subtitle}</Text>}
        </View>
        {loading ? (
          <ActivityIndicator color={tokens.accent} />
        ) : requiresAuth && !user ? (
          <Card>
            <Text style={[ui.text, { color: tokens.ink }]}>Đăng nhập để tiếp tục.</Text>
            <Nav href="/login">Đăng nhập</Nav>
          </Card>
        ) : (
          <View style={{ gap: 20 }}>{children}</View>
        )}
      </MotionScroll>
    </MotionEntry>
  );
}

export function Card({
  children,
  section,
  hoverSurface = false,
  featured = false,
  selected = false,
}: PropsWithChildren<{
  section?: string;
  hoverSurface?: boolean;
  featured?: boolean;
  selected?: boolean;
}>) {
  const { tokens } = useTheme();
  const highlighted = featured || selected;
  const surface = (
    <DepthSurface
      style={[
        ui.card,
        {
          backgroundColor: tokens.surface,
          borderColor: highlighted ? tokens.accent : tokens.border,
          borderWidth: highlighted ? 1.5 : 1,
          borderRadius: tokens.radiusLg,
          shadowColor: tokens.night,
        },
        Platform.OS === "web"
          ? ({ color: tokens.ink, boxShadow: tokens.shadowSm } as unknown as object)
          : null,
      ]}
      hoverSurface={hoverSurface}
    >
      {children}
    </DepthSurface>
  );
  return section ? <MotionEntry section={section}>{surface}</MotionEntry> : surface;
}

export function Nav({ href, children }: PropsWithChildren<{ href: Href }>) {
  const [active, setActive] = useState(false);
  const { tokens } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        onHoverIn={() => setActive(true)}
        onHoverOut={() => setActive(false)}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
      >
        <Text
          style={[
            ui.link,
            { color: active ? tokens.accentHover : tokens.accent },
            active && { textDecorationLine: "underline" },
          ]}
        >
          {children}
        </Text>
      </Pressable>
    </Link>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  const { tokens } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[ui.label, { color: tokens.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={tokens.inkMuted}
        {...props}
        onFocus={(event) => {
          setFocused(true);
          props.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          props.onBlur?.(event);
        }}
        style={[
          ui.input,
          {
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
            borderRadius: tokens.radiusMd,
            color: tokens.ink,
          },
          focused && { borderColor: tokens.accent, backgroundColor: tokens.surfaceAlt },
          Platform.OS === "web" ? ({ outlineStyle: "none" } as unknown as object) : null,
          props.style,
        ]}
      />
    </View>
  );
}

/** Search-only presentation; callers retain their existing query and filtering logic. */
export function SearchBar({
  label,
  loading = false,
  ...props
}: TextInputProps & { label: string; loading?: boolean }) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const { tokens } = useTheme();
  const reducedMotion = useReducedMotion();
  const focus = useSharedValue(0);
  const ring = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.value, [0, 1], [tokens.border, tokens.accent]),
    backgroundColor: interpolateColor(focus.value, [0, 1], [tokens.surface, tokens.surfaceAlt]),
  }));
  return (
    <View style={{ gap: 6 }}>
      <Text style={[ui.label, { color: tokens.ink }]}>{label}</Text>
      <Animated.View
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1,
            borderRadius: tokens.radiusMd,
            paddingHorizontal: 8,
            minHeight: 50,
          },
          ring,
        ]}
      >
        <View style={{ width: 32, alignItems: "center" }}>
          {loading ? (
            <ActivityIndicator
              size="small"
              color={tokens.accent}
              accessibilityLabel="Đang tìm kiếm"
            />
          ) : (
            <HydrationSafeIonicon
              name="search-outline"
              size={20}
              color={tokens.accent}
            />
          )}
        </View>
        <TextInput
          {...props}
          ref={input}
          accessibilityLabel={label}
          placeholderTextColor={tokens.inkMuted}
          onFocus={(event) => {
            focus.set(withTiming(1, { duration: reducedMotion ? 0 : 150 }));
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            focus.set(withTiming(0, { duration: reducedMotion ? 0 : 150 }));
            props.onBlur?.(event);
          }}
          style={[
            ui.input,
            {
              flex: 1,
              minWidth: 0,
              borderWidth: 0,
              backgroundColor: "transparent",
              color: tokens.ink,
              paddingHorizontal: 8,
            },
            Platform.OS === "web" ? ({ outlineStyle: "none" } as unknown as object) : null,
            props.style,
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Xóa tìm kiếm: ${label}`}
          disabled={!props.value || props.editable === false}
          onPress={() => {
            props.onChangeText?.("");
            input.current?.focus();
          }}
          style={({ pressed }) => ({
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: "center",
            justifyContent: "center",
            opacity: props.value ? (pressed ? 0.55 : 1) : 0,
            backgroundColor: pressed ? tokens.surfaceAlt : "transparent",
          })}
        >
          <HydrationSafeIonicon
            name="close-circle-outline"
            size={20}
            color={tokens.accent}
          />
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function Action({
  title,
  onPress,
  disabled = false,
  secondary = false,
  ghost = false,
  variant,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  ghost?: boolean;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const { tokens } = useTheme();
  const modeVariant = variant ?? (ghost ? "ghost" : secondary ? "secondary" : "primary");
  const reducedMotion = useReducedMotion();
  const interaction = useSharedValue(0);
  const motion = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : 1 - 0.06 * interaction.value,
  }));
  const highlight = (active: boolean) => {
    interaction.set(
      reducedMotion ? 0 : withTiming(active ? 1 : 0, { duration: 150 }),
    );
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => highlight(true)}
      onHoverOut={() => highlight(false)}
      onFocus={() => highlight(true)}
      onBlur={() => highlight(false)}
      onPressIn={() => highlight(false)}
      onPressOut={() => highlight(false)}
      style={({ pressed }) => [
        disabled && { opacity: 0.45 },
        pressed && !disabled && { opacity: 0.85 },
      ]}
    >
      <Animated.View
        style={[
          ui.button,
          {
            backgroundColor: tokens.accent,
            borderRadius: tokens.radiusMd,
            minHeight: 46,
          },
          modeVariant === "secondary" && {
            backgroundColor: tokens.surfaceAlt,
            borderWidth: 1,
            borderColor: tokens.border,
          },
          modeVariant === "ghost" && {
            backgroundColor: "transparent",
            borderWidth: 1,
            borderColor: "transparent",
          },
          motion,
        ]}
      >
        <Text
          style={[
            ui.buttonText,
            { color: tokens.onAccent },
            modeVariant === "secondary" && { color: tokens.ink },
            modeVariant === "ghost" && { color: tokens.accent },
          ]}
        >
          {title}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function ErrorText({ message }: { message?: string }) {
  const { tokens } = useTheme();
  return message ? (
    <Text accessibilityRole="alert" style={[ui.error, { color: tokens.danger }]}>
      {message}
    </Text>
  ) : null;
}

export function useAction() {
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(work: () => Promise<unknown>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Thao tác thất bại.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function clearError() {
    setError("");
  }
  return { busy, error, run, clearError };
}

export function money(value: number) {
  return `${new Intl.NumberFormat("vi-VN").format(value)} VND · SIMULATED`;
}

export function serviceTime(value: string) {
  return new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
}
