import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { THREEUI_REPO_URL, TRAVEL_BANNER_CONTENT } from "./travel-3d-banner-logic";

export function Travel3DBanner({ onScrollDown }: { onScrollDown?: () => void }) {
  const { height } = useWindowDimensions();

  return (
    <LinearGradient
      colors={["#071828", "#0c2d48", "#071828"]}
      style={[styles.container, { minHeight: Math.max(height - 96, 520) }]}
    >
      <View style={styles.topRow}>
        <View style={styles.badge}>
          <Ionicons name="sparkles" size={14} color="#38bdf8" />
          <Text style={styles.badgeText}>{TRAVEL_BANNER_CONTENT.eyebrow}</Text>
        </View>
        <Pressable onPress={() => void Linking.openURL(THREEUI_REPO_URL)} style={styles.sourceChip}>
          <Ionicons name="logo-github" size={13} color="#e2e8f0" />
          <Text style={styles.sourceText}>MengTo/threeui</Text>
        </Pressable>
      </View>

      <View style={styles.copy}>
        <Text style={styles.title}>{TRAVEL_BANNER_CONTENT.title}</Text>
        <Text style={styles.subtitle}>{TRAVEL_BANNER_CONTENT.subtitle}</Text>
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push(TRAVEL_BANNER_CONTENT.primaryCta.href as Href)}
            style={styles.primary}
          >
            <Text style={styles.primaryText}>{TRAVEL_BANNER_CONTENT.primaryCta.label}</Text>
            <Ionicons name="arrow-forward" size={17} color="#fff" />
          </Pressable>
          <Pressable
            onPress={() => router.push(TRAVEL_BANNER_CONTENT.secondaryCta.href as Href)}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>{TRAVEL_BANNER_CONTENT.secondaryCta.label}</Text>
          </Pressable>
        </View>
      </View>

      <Pressable onPress={onScrollDown} style={styles.cue}>
        <Text style={styles.cueText}>Cuộn xuống để khám phá TravelAI</Text>
        <Ionicons name="chevron-down" size={16} color="#e2e8f0" />
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingHorizontal: 20,
    paddingVertical: 24,
    justifyContent: "space-between",
  },
  topRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  badgeText: { color: "#e0f2fe", fontSize: 11, fontWeight: "800" },
  sourceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  sourceText: { color: "#e2e8f0", fontSize: 11, fontWeight: "600" },
  copy: { gap: 14, marginVertical: 20 },
  title: { color: "#fff", fontSize: 30, lineHeight: 38, fontWeight: "800" },
  subtitle: { color: "#e2e8f0", fontSize: 15, lineHeight: 22 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#087fba",
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 999,
  },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  secondary: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 999,
  },
  secondaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  cue: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  cueText: { color: "#cbd5e1", fontSize: 12, fontWeight: "600" },
});
