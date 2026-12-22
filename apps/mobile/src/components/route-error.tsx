import { Component, type PropsWithChildren } from "react";
import { Link, type ErrorBoundaryProps } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ui } from "@/components/ui";
import { useTheme } from "@/context/theme";

/** Shown instead of a page that threw while rendering. Never prints the error: it may hold private data. */
export function RouteError({
  retry,
  showHome = true,
}: ErrorBoundaryProps & { showHome?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[ui.page, styles.page, { backgroundColor: tokens.bg }]}
    >
      <Text style={[ui.heading, { color: tokens.ink }]}>Trang này gặp sự cố</Text>
      <Text style={[ui.text, styles.text, { color: tokens.ink }]}>
        Dữ liệu của bạn không bị ảnh hưởng. Hãy thử lại, hoặc quay lại sau ít phút.
      </Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void retry()}
          style={[styles.button, { backgroundColor: tokens.accent, borderColor: tokens.accent }]}
        >
          <Text style={[styles.label, { color: tokens.onAccent }]}>Thử lại</Text>
        </Pressable>
        {showHome && (
          <Link href="/" dismissTo asChild>
            <Pressable
              accessibilityRole="link"
              style={StyleSheet.flatten([
                styles.button,
                { backgroundColor: tokens.surface, borderColor: tokens.border },
              ])}
            >
              <Text style={[styles.label, { color: tokens.ink }]}>Về trang chủ</Text>
            </Pressable>
          </Link>
        )}
      </View>
    </View>
  );
}

/** Keeps a crash inside one screen, so the header, the tabs and the other screens stay usable. */
export class ScreenBoundary extends Component<PropsWithChildren, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  retry = async () => this.setState({ error: null });

  render() {
    return this.state.error ? (
      <RouteError error={this.state.error} retry={this.retry} />
    ) : (
      this.props.children
    );
  }
}

const styles = StyleSheet.create({
  page: { alignItems: "center", justifyContent: "center", padding: 28, gap: 14 },
  text: { textAlign: "center", maxWidth: 440 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 6 },
  button: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: { fontSize: 15, fontWeight: "700" },
});
