import { AdminBank } from "@/components/admin/bank";
import { AdminBookings } from "@/components/admin/bookings";
import { AdminCatalog } from "@/components/admin/catalog";
import { AdminMarketplace } from "@/components/admin/marketplace";
import { AdminMonetization } from "@/components/admin/monetization";
import { AdminPosts } from "@/components/admin/moderation";
import { AdminPolicies, AdminCalendar } from "@/components/admin/policies";
import { AdminSettings } from "@/components/admin/settings";
import { AdminUsers } from "@/components/admin/users";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { PinTabs, PinTaskCard } from "@/components/pin-ui";
import { Card, ErrorText, Screen, ui } from "@/components/ui";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { MARKETPLACE_ENABLED } from "@/services/feature-flags";
import { router } from "expo-router";
import { useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

type Icon = ComponentProps<typeof Ionicons>["name"];
const sections: { key: string; label: string; icon: Icon }[] = [
  { key: "stats", label: "Tổng quan", icon: "grid-outline" },
  { key: "users", label: "Người dùng", icon: "people-outline" },
  { key: "posts", label: "Duyệt bài viết", icon: "document-text-outline" },
  { key: "tours", label: "Tour du lịch", icon: "compass-outline" },
  { key: "hotels", label: "Khách sạn", icon: "bed-outline" },
  { key: "bookings", label: "Đặt chỗ", icon: "calendar-outline" },
  { key: "places", label: "Điểm đến", icon: "location-outline" },
  {
    key: "policies",
    label: "Chính sách và tồn chỗ",
    icon: "shield-checkmark-outline",
  },
  { key: "calendar", label: "Lịch lễ", icon: "today-outline" },
  { key: "bank", label: "Ngân hàng SIMULATED", icon: "card-outline" },
  ...(MARKETPLACE_ENABLED
    ? [{ key: "marketplace", label: "Marketplace PoC", icon: "storefront-outline" as Icon }]
    : []),
  { key: "monetization", label: "Gói & Quảng cáo", icon: "ribbon-outline" },
  { key: "settings", label: "Cài đặt", icon: "settings-outline" },
];
const metrics: {
  key: string;
  title: string;
  icon: Icon;
  description: string;
}[] = [
  {
    key: "users",
    title: "Tổng người dùng",
    icon: "people-outline",
    description: "Tài khoản trong hệ thống",
  },
  {
    key: "totalBookings",
    title: "Tổng đặt chỗ",
    icon: "calendar-outline",
    description: "Tour và khách sạn",
  },
  {
    key: "places",
    title: "Điểm đến",
    icon: "location-outline",
    description: "Địa điểm trong danh mục",
  },
  {
    key: "posts",
    title: "Bài viết",
    icon: "document-text-outline",
    description: "Nội dung cộng đồng",
  },
  {
    key: "activeSubscribers",
    title: "Hội viên Plus/VIP",
    icon: "ribbon-outline",
    description: "Đang có gói hiệu lực",
  },
  {
    key: "activeCampaigns",
    title: "Quảng cáo đang chạy",
    icon: "megaphone-outline",
    description: "Chiến dịch đã duyệt",
  },
];

function Stats({ onNavigate }: { onNavigate: (key: string) => void }) {
  const { tokens } = useTheme();
  const resource = useResource<Record<string, number>>("/admin/stats");
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  return (
    <View style={styles.overview}>
      <View>
        <Text style={[styles.eyebrow, { color: tokens.accent }]}>
          TRAVELAI · OPERATIONS CONSOLE
        </Text>
        <Text style={[styles.heading, { color: tokens.ink }, displayFont]}>
          Tổng quan hệ thống
        </Text>
        <Text style={[styles.subtitle, { color: tokens.inkMuted }]}>
          Theo dõi hoạt động du lịch từ dữ liệu hiện có.
        </Text>
      </View>

      <View style={[ui.row, { alignItems: "stretch" }]}>
        <PinTaskCard
          eyebrow="DANH MỤC"
          title="Chuẩn bị điểm đến"
          description="Cập nhật thông tin và ảnh đúng địa danh cho khách khám phá."
          icon="map-outline"
          action="Quản lý điểm đến"
          onPress={() => onNavigate("places")}
        />
        <PinTaskCard
          eyebrow="LƯU TRÚ"
          title="Mở cửa không gian"
          description="Thêm ảnh phòng và tòa nhà để khách hiểu rõ nơi mình sẽ lưu trú."
          icon="bed-outline"
          action="Quản lý khách sạn"
          onPress={() => onNavigate("hotels")}
        />
      </View>

      <ErrorText message={resource.error} />
      <Pressable
        accessibilityRole="button"
        onPress={resource.reload}
        disabled={resource.loading}
        style={[
          styles.refreshButton,
          {
            backgroundColor: tokens.surface,
            borderColor: tokens.border,
            borderRadius: tokens.radiusMd,
          },
        ]}
      >
        <Ionicons name="refresh-outline" size={16} color={tokens.accent} />
        <Text style={[styles.refreshText, { color: tokens.accent }]}>
          {resource.loading ? "Đang tải..." : "Làm mới số liệu"}
        </Text>
      </Pressable>
      {resource.loading && (
        <ActivityIndicator
          color={tokens.accent}
          accessibilityLabel="Đang tải thống kê"
        />
      )}

      {resource.data && (
        <View style={styles.metrics}>
          {metrics.map((metric) => (
            <View
              key={metric.key}
              style={[
                styles.metric,
                {
                  backgroundColor: tokens.surface,
                  borderColor: tokens.border,
                  borderRadius: tokens.radiusLg,
                },
              ]}
            >
              <View style={styles.metricTop}>
                <Text style={[styles.metricLabel, { color: tokens.inkMuted }]}>
                  {metric.title}
                </Text>
                <View
                  style={[
                    styles.metricIcon,
                    {
                      backgroundColor: tokens.accentSoft,
                      borderRadius: tokens.radiusMd,
                    },
                  ]}
                >
                  <Ionicons name={metric.icon} size={20} color={tokens.accent} />
                </View>
              </View>
              <Text style={[styles.metricValue, { color: tokens.ink }]}>
                {Number.isFinite(resource.data?.[metric.key])
                  ? resource.data![metric.key].toLocaleString("vi-VN")
                  : "—"}
              </Text>
              <Text style={[styles.metricDescription, { color: tokens.inkMuted }]}>
                {metric.description}
              </Text>
            </View>
          ))}
        </View>
      )}

      <Card>
        <View style={styles.sectionHead}>
          <View
            style={[
              styles.metricIcon,
              {
                backgroundColor: tokens.accentSoft,
                borderRadius: tokens.radiusMd,
              },
            ]}
          >
            <Ionicons name="stats-chart-outline" size={20} color={tokens.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: tokens.ink }]}>
              Phân tích đặt chỗ
            </Text>
            <Text style={[styles.subtitle, { color: tokens.inkMuted }]}>
              Số hồ sơ tour và khách sạn hiện tại
            </Text>
          </View>
        </View>
        {resource.data &&
          Number.isFinite(resource.data.tourBookings) &&
          Number.isFinite(resource.data.hotelBookings) &&
          (() => {
            const tour = resource.data.tourBookings;
            const hotel = resource.data.hotelBookings;
            const total = tour + hotel;
            const circumference = 2 * Math.PI * 54;
            return (
              <View
                style={styles.chartColumns}
                accessibilityLabel={`Tour ${tour} hồ sơ; khách sạn ${hotel} hồ sơ`}
              >
                <View style={styles.chartBars}>
                  <Text style={[styles.sectionTitle, { color: tokens.ink }]}>
                    So sánh số lượng
                  </Text>
                  {[
                    { label: "Tour", count: tour, color: tokens.accent },
                    { label: "Khách sạn", count: hotel, color: tokens.accentGold },
                  ].map((row) => (
                    <View key={row.label} style={styles.chartRow}>
                      <View style={styles.chartLegend}>
                        <Text style={[styles.metricLabel, { color: tokens.inkMuted }]}>
                          {row.label}
                        </Text>
                        <Text style={[styles.chartValue, { color: tokens.ink }]}>
                          {row.count.toLocaleString("vi-VN")}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.chartTrack,
                          { backgroundColor: tokens.surfaceAlt },
                        ]}
                      >
                        <View
                          style={{
                            height: "100%",
                            width: `${Math.max(0, Math.min(100, (row.count / Math.max(tour, hotel, 1)) * 100))}%`,
                            backgroundColor: row.color,
                            borderRadius: 6,
                          }}
                        />
                      </View>
                    </View>
                  ))}
                </View>

                <View style={styles.donutArea}>
                  <Text style={[styles.sectionTitle, { color: tokens.ink }]}>
                    Tỷ lệ đặt chỗ
                  </Text>
                  <View style={styles.donutRow}>
                    <View style={styles.donut}>
                      <Svg width={148} height={148} viewBox="0 0 148 148">
                        <Circle
                          cx={74}
                          cy={74}
                          r={54}
                          stroke={tokens.surfaceAlt}
                          strokeWidth={16}
                          fill="none"
                        />
                        {total > 0 && (
                          <>
                            <Circle
                              cx={74}
                              cy={74}
                              r={54}
                              stroke={tokens.accentGold}
                              strokeWidth={16}
                              fill="none"
                            />
                            <Circle
                              cx={74}
                              cy={74}
                              r={54}
                              stroke={tokens.accent}
                              strokeWidth={16}
                              fill="none"
                              strokeDasharray={`${(circumference * tour) / total} ${circumference}`}
                            />
                          </>
                        )}
                      </Svg>
                      <View style={styles.donutCenter}>
                        <Text style={[styles.donutTotal, { color: tokens.ink }]}>
                          {total.toLocaleString("vi-VN")}
                        </Text>
                        <Text style={[styles.metricDescription, { color: tokens.inkMuted }]}>
                          hồ sơ
                        </Text>
                      </View>
                    </View>
                    <View style={{ gap: 14 }}>
                      <Text style={[styles.legendText, { color: tokens.accent }]}>
                        ● Tour · {total ? Math.round((tour * 100) / total) : 0}%
                      </Text>
                      <Text style={[styles.legendText, { color: tokens.warning }]}>
                        ● Khách sạn ·{" "}
                        {total ? Math.round((hotel * 100) / total) : 0}%
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })()}
        <Text style={[styles.metricDescription, { color: tokens.inkMuted }]}>
          Tổng gồm hồ sơ cũ và mới; không phải doanh thu. Biểu đồ doanh thu theo kỳ cần API giao dịch riêng.
        </Text>
      </Card>
    </View>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const compact = width < 1000;
  const [section, setSection] = useState("stats");
  const selected = sections.find((item) => item.key === section);

  return (
    <Screen title="Quản trị TravelAI" protected>
      {user?.role === "ADMIN" ? (
        <View style={[styles.layout, compact && styles.layoutCompact]}>
          <View
            style={[
              styles.sidebar,
              {
                backgroundColor: tokens.surface,
                borderColor: tokens.border,
                borderRadius: tokens.radiusLg,
              },
              compact && styles.sidebarCompact,
            ]}
          >
            <View style={[styles.brand, { borderBottomColor: tokens.border }]}>
              <View
                style={[
                  styles.brandIcon,
                  {
                    backgroundColor: tokens.accent,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <Ionicons name="airplane" size={22} color={tokens.onAccent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.brandTitle, { color: tokens.ink }]}>Travel AI</Text>
                <Text style={[styles.brandSubtitle, { color: tokens.inkMuted }]}>
                  Editorial Operations Console
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.replace("/")}
              style={[
                styles.backButton,
                {
                  backgroundColor: tokens.surfaceAlt,
                  borderColor: tokens.border,
                  borderRadius: tokens.radiusMd,
                },
              ]}
            >
              <Ionicons name="arrow-back-outline" size={16} color={tokens.accent} />
              <Text style={[styles.refreshText, { color: tokens.accent }]}>
                Về trang người dùng
              </Text>
            </Pressable>
            <Text style={[styles.menuTitle, { color: tokens.inkMuted }]}>MENU QUẢN TRỊ</Text>
            {compact ? (
              <PinTabs
                tabs={sections.map((item) => ({
                  id: item.key,
                  label: item.label,
                  icon: item.icon,
                }))}
                value={section}
                onChange={setSection}
              />
            ) : (
              <View style={styles.menu}>
                {sections.map((item) => {
                  const active = section === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSection(item.key)}
                      style={[
                        styles.menuItem,
                        { borderRadius: tokens.radiusMd },
                        compact && styles.menuItemCompact,
                        active && { backgroundColor: tokens.accent },
                      ]}
                    >
                      <View
                        style={[
                          styles.menuIcon,
                          { backgroundColor: active ? tokens.accentSoft : tokens.surfaceAlt },
                        ]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={18}
                          color={active ? tokens.onAccent : tokens.inkMuted}
                        />
                      </View>
                      <Text
                        style={[
                          styles.menuLabel,
                          { color: active ? tokens.onAccent : tokens.ink },
                        ]}
                      >
                        {item.label}
                      </Text>
                      {!compact && active && (
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color={tokens.onAccent}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View
            style={[
              styles.main,
              {
                backgroundColor: tokens.bg,
                borderColor: tokens.border,
                borderRadius: tokens.radiusLg,
              },
              compact && styles.mainCompact,
            ]}
          >
            <View
              style={[
                styles.topbar,
                {
                  backgroundColor: tokens.surface,
                  borderBottomColor: tokens.border,
                },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.topTitle, { color: tokens.ink }]}>
                  {selected?.label}
                </Text>
                <Text style={[styles.subtitle, { color: tokens.inkMuted }]}>
                  Bảng điều khiển quản trị
                </Text>
              </View>
              <View style={styles.profile}>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[styles.profileName, { color: tokens.ink }]}>
                    {user.name || "Quản trị viên"}
                  </Text>
                  <Text style={[styles.profileRole, { color: tokens.inkMuted }]}>
                    Admin hệ thống
                  </Text>
                </View>
                <View
                  style={[
                    styles.avatar,
                    { backgroundColor: tokens.accent, borderRadius: tokens.radiusMd },
                  ]}
                >
                  <Text style={[styles.avatarText, { color: tokens.onAccent }]}>
                    {(user.name || "A").slice(0, 1).toUpperCase()}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.body}>
              {section === "stats" && <Stats onNavigate={setSection} />}
              {section === "users" && <AdminUsers />}
              {(section === "tours" ||
                section === "hotels" ||
                section === "places") && (
                <AdminCatalog key={section} kind={section} />
              )}
              {section === "posts" && <AdminPosts />}
              {section === "bookings" && <AdminBookings />}
              {section === "policies" && <AdminPolicies />}
              {section === "calendar" && <AdminCalendar />}
              {section === "bank" && <AdminBank />}
              {section === "marketplace" && <AdminMarketplace />}
              {section === "monetization" && <AdminMonetization />}
              {section === "settings" && <AdminSettings />}
            </View>
          </View>
        </View>
      ) : (
        <ErrorText message="Cần quyền ADMIN." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { flexDirection: "row", alignItems: "flex-start", gap: 20 },
  layoutCompact: { flexDirection: "column" },
  sidebar: { width: 260, borderWidth: 1, padding: 16, gap: 14 },
  sidebarCompact: { width: "100%" },
  brand: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 14, borderBottomWidth: 1 },
  brandIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  brandTitle: { fontSize: 18, fontWeight: "800" },
  brandSubtitle: { fontSize: 11, marginTop: 2 },
  menuTitle: { fontSize: 11, fontWeight: "800", letterSpacing: 0.9 },
  menu: { gap: 4 },
  menuItem: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10 },
  menuItemCompact: { flexGrow: 1, flexBasis: 150 },
  menuIcon: { width: 34, height: 34, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  menuLabel: { flex: 1, fontSize: 13, fontWeight: "700" },
  main: { flex: 1, minWidth: 0, borderWidth: 1, overflow: "hidden" },
  mainCompact: { width: "100%" },
  backButton: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderWidth: 1 },
  refreshButton: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1 },
  refreshText: { fontSize: 13, fontWeight: "700" },
  topbar: { borderBottomWidth: 1, padding: 20, gap: 12, flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  topTitle: { fontSize: 22, fontWeight: "800" },
  profile: { flexDirection: "row", alignItems: "center", gap: 10 },
  profileName: { fontSize: 13, fontWeight: "700" },
  profileRole: { fontSize: 11 },
  avatar: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  avatarText: { fontWeight: "800" },
  chartColumns: { flexDirection: "row", flexWrap: "wrap", gap: 32, paddingVertical: 16 },
  chartBars: { flexGrow: 1, flexBasis: 240, gap: 16 },
  donutArea: { flexGrow: 1, flexBasis: 240, gap: 12 },
  donutRow: { flexDirection: "row", alignItems: "center", gap: 18, flexWrap: "wrap" },
  donut: { width: 148, height: 148, alignItems: "center", justifyContent: "center" },
  donutCenter: { position: "absolute", alignItems: "center" },
  donutTotal: { fontSize: 26, fontWeight: "800", fontVariant: ["tabular-nums"] },
  legendText: { fontWeight: "700", fontSize: 13, fontVariant: ["tabular-nums"] },
  chartRow: { gap: 7 },
  chartLegend: { flexDirection: "row", justifyContent: "space-between" },
  chartValue: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  chartTrack: { height: 12, borderRadius: 6, overflow: "hidden" },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 1.3, marginBottom: 6 },
  body: { padding: 20, gap: 16 },
  overview: { gap: 18 },
  heading: { fontSize: 24, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 13, lineHeight: 20, marginTop: 4 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metric: { flexGrow: 1, flexBasis: 190, borderWidth: 1, padding: 18, gap: 12 },
  metricTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  metricLabel: { fontWeight: "600", fontSize: 13, flexShrink: 1 },
  metricIcon: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  metricValue: { fontSize: 28, fontWeight: "800", fontVariant: ["tabular-nums"] },
  metricDescription: { fontSize: 12, lineHeight: 19 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: "700" },
});
