import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { useTheme } from "@/context/theme";
import { Link, type Href } from "expo-router";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";

/** Business contact details supplied by the site owner. */
export function Footer() {
  const { tokens } = useTheme();
  const surfaceBg = tokens.surfaceAlt;
  const borderCol = tokens.border;
  const bodyCol = tokens.inkMuted;
  const headingCol = tokens.ink;
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: surfaceBg,
          borderColor: borderCol,
          borderRadius: tokens.radiusLg,
        },
      ]}
    >
      <View style={styles.columns}>
        <View style={styles.leadColumn}>
          <Text style={[styles.eyebrow, { color: tokens.accent }]}>
            NỀN TẢNG DU LỊCH BIÊN TẬP · VIỆT NAM
          </Text>
          <Text style={[styles.brand, { color: tokens.ink }, displayFont]}>
            Travel<Text style={{ color: tokens.accent }}>AI</Text>
          </Text>
          <Text style={[styles.leadBody, { color: bodyCol }]}>
            Khám phá những hành trình mới cùng TravelAI — nơi văn hóa bản địa,
            di sản thiên nhiên và công nghệ gợi ý thông minh gặp nhau trên từng
            cung đường Việt Nam.
          </Text>
        </View>
        <View style={styles.column}>
          <Text style={[styles.heading, { color: headingCol }]}>KHÁM PHÁ</Text>
          <Link style={[styles.link, { color: tokens.ink }]} href="/booking/tours">
            Tour du lịch
          </Link>
          <Link style={[styles.link, { color: tokens.ink }]} href="/booking/hotels">
            Khách sạn
          </Link>
          <Link style={[styles.link, { color: tokens.ink }]} href={"/policy" as Href}>
            Chính sách đặt chỗ
          </Link>
          <Link style={[styles.link, { color: tokens.ink }]} href="/detection">
            Nhận diện hình ảnh
          </Link>
        </View>
        <View style={styles.column}>
          <Text style={[styles.heading, { color: headingCol }]}>LIÊN HỆ</Text>
          <Text style={[styles.body, { color: bodyCol }]}>
            Đường Tăng Bạt Hổ, xã Đức Cơ, tỉnh Gia Lai
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL("tel:0382685400")}
          >
            <Text style={[styles.link, { color: tokens.ink }]}>0382685400</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL("mailto:ngoc492005@gmail.com")}
          >
            <Text style={[styles.link, { color: tokens.ink }]}>ngoc492005@gmail.com</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Facebook TravelAI"
            onPress={() =>
              void Linking.openURL("https://www.facebook.com/tibberrr")
            }
            style={styles.social}
          >
            <Ionicons name="logo-facebook" size={18} color={tokens.accent} />
            <Text style={[styles.link, { color: tokens.ink }]}>Facebook</Text>
          </Pressable>
        </View>
      </View>
      <View style={[styles.bottomRow, { borderTopColor: borderCol }]}>
        <Text style={[styles.bottom, { color: bodyCol }]}>
          TravelAI · Khám phá theo cách của bạn
        </Text>
        <Text style={[styles.bottomMuted, { color: bodyCol }]}>
          Ấn phẩm du lịch số Việt Nam · Múi giờ Asia/Ho_Chi_Minh
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 88,
    paddingHorizontal: 32,
    paddingVertical: 48,
    borderWidth: 1,
  },
  columns: { flexDirection: "row", flexWrap: "wrap", gap: 40 },
  leadColumn: { flexGrow: 1.6, flexBasis: 260, minWidth: 0, gap: 12 },
  column: { flexGrow: 1, flexBasis: 190, minWidth: 0, gap: 12 },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 1.6 },
  brand: { fontSize: 28, fontWeight: "800", letterSpacing: -0.7 },
  leadBody: { fontSize: 14, lineHeight: 24, maxWidth: 420 },
  heading: { fontSize: 11, fontWeight: "700", letterSpacing: 1.4, marginBottom: 2 },
  body: { fontSize: 14, lineHeight: 23 },
  link: { fontSize: 14, lineHeight: 22 },
  social: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  bottomRow: {
    marginTop: 40,
    paddingTop: 22,
    borderTopWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  bottom: { fontSize: 12, fontWeight: "600" },
  bottomMuted: { fontSize: 12 },
});
