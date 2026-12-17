import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { useTheme } from "@/context/theme";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

/** Opens Google Maps using real lat/lng coordinates when available or an exact place query. */
export function MapsLink({
  destination,
  latitude,
  longitude,
}: {
  destination: string;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const [error, setError] = useState("");
  const { tokens } = useTheme();
  const open = async () => {
    try {
      const target =
        typeof latitude === "number" &&
        typeof longitude === "number" &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude)
          ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
      await Linking.openURL(target);
      setError("");
    } catch {
      setError("Không mở được Google Maps trên thiết bị này.");
    }
  };
  return (
    <View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Chỉ đường đến ${destination} trên Google Maps`}
        onPress={() => void open()}
        style={[
          styles.button,
          {
            backgroundColor: tokens.surfaceAlt,
            borderColor: tokens.border,
            borderRadius: tokens.radiusMd,
          },
        ]}
      >
        <Ionicons name="navigate-outline" size={18} color={tokens.accent} />
        <Text style={[styles.text, { color: tokens.accent }]}>
          Chỉ đường bằng Google Maps
        </Text>
      </Pressable>
      {!!error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: tokens.danger }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 46,
  },
  text: { fontWeight: "700" },
  error: { marginTop: 8 },
});
