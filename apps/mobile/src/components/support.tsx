import { MotionIcon } from "@/components/motion-icon";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { useTheme } from "@/context/theme";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

export function Support({ inline = false }: { inline?: boolean }) {
  const { tokens } = useTheme();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const visit = async (url: string) => {
    try {
      await Linking.openURL(url);
      setError("");
    } catch {
      setError("Không mở được ứng dụng liên hệ trên thiết bị này.");
    }
  };
  return (
    <View style={inline ? { alignItems: "flex-end", zIndex: 20 } : styles.container}>
      {open && (
        <View
          style={[
            styles.panel,
            {
              backgroundColor: tokens.surface,
              borderColor: tokens.border,
              borderRadius: tokens.radiusLg,
              shadowColor: tokens.night,
            },
            inline && { position: "absolute", top: 50, right: 0 },
          ]}
        >
          <Text style={[styles.title, { color: tokens.ink }]}>Liên hệ hỗ trợ</Text>
          <Pressable
            accessibilityRole="link"
            style={styles.link}
            onPress={() => void visit("tel:0382685400")}
          >
            <Ionicons name="call-outline" size={19} color={tokens.accent} />
            <Text style={[styles.text, { color: tokens.ink }]}>0382685400</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            style={styles.link}
            onPress={() => void visit("https://www.facebook.com/tibberrr")}
          >
            <Ionicons name="logo-facebook" size={19} color={tokens.accent} />
            <Text style={[styles.text, { color: tokens.ink }]}>Facebook</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            style={styles.link}
            onPress={() => void visit("mailto:ngoc492005@gmail.com")}
          >
            <Ionicons name="mail-outline" size={19} color={tokens.accent} />
            <Text style={[styles.text, { color: tokens.ink }]}>Email</Text>
          </Pressable>
          {!!error && (
            <Text accessibilityRole="alert" style={[styles.error, { color: tokens.danger }]}>
              {error}
            </Text>
          )}
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? "Đóng hỗ trợ" : "Mở liên hệ hỗ trợ"}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={[
          styles.trigger,
          {
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
            shadowColor: tokens.night,
          },
        ]}
      >
        <MotionIcon name="support" active={open} size={22} color={tokens.accent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    right: 24,
    bottom: 88,
    alignItems: "flex-end",
    gap: 10,
  },
  trigger: {
    height: 46,
    width: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  panel: {
    borderWidth: 1,
    padding: 16,
    width: 224,
    gap: 12,
    elevation: 6,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  title: { fontWeight: "800", fontSize: 15 },
  link: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 32 },
  text: { fontWeight: "600", fontSize: 14 },
  error: { fontSize: 12 },
});
