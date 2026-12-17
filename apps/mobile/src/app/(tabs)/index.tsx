import { Image } from "expo-image";
import { Link, router, type Href } from "expo-router";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Footer } from "@/components/footer";
import { HomepageHeroShell } from "@/components/HomepageHeroJourney";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { SponsoredStrip } from "@/components/sponsored-strip";
import { useAuth } from "@/context/auth";
import { useMembership } from "@/context/membership";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useResource } from "@/hooks/use-resource";
import { getTierPalette } from "@/services/monetization-helpers";
import type { TravelThemeTokens } from "@/services/theme-tokens";
import type { CatalogItem, Offer } from "@/services/types";

export default function Home() {
  const { user } = useAuth();
  const membership = useMembership();
  const { mode, tokens } = useTheme();
  const palette = getTierPalette(membership.tier, mode);
  const offers = useResource<Offer[]>("/booking/offers", 0, true);
  const tours = useResource<CatalogItem[]>("/tours", 0, true);
  const hotels = useResource<CatalogItem[]>("/hotels", 0, true);

  const hydrated = useHydrated();
  const { width } = useWindowDimensions();
  const compact = !hydrated || width < 760;

  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());

  const featuredOffers = (offers.data || [])
    .flatMap((offer) => {
      const sale = offer.promotion;
      if (!offer.active || !sale || sale.through < today || !offer.legacyId) {
        return [];
      }
      if (
        offer.kind === "TOUR" &&
        !offer.departures?.some((d) => {
          const date = new Intl.DateTimeFormat("sv-SE", {
            timeZone: "Asia/Ho_Chi_Minh",
          }).format(new Date(d.start));
          return date >= today && date >= sale.from && date <= sale.through;
        })
      ) {
        return [];
      }
      if (offer.kind === "HOTEL" && !offer.rooms?.length) return [];
      const item = (offer.kind === "TOUR" ? tours.data : hotels.data)?.find(
        (value) => value.id === offer.legacyId,
      );
      return item ? [{ offer, item, sale }] : [];
    })
    .slice(0, 4);
  return (
    <HomepageHeroShell>
      <View style={[styles.container, compact && styles.containerCompact]}>
        {/* TRAVELAI SYSTEM MAIN CONTENT (seamless continuation from hero fade) */}
        {membership.isPremium && (
          <View
            style={{
              backgroundColor: palette.heroBg,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: palette.heroBorder,
              padding: 20,
              gap: 8,
            }}
          >
            <Text style={{ color: palette.heroEyebrow, fontSize: 12, fontWeight: "900", letterSpacing: 0.6 }}>
              👑 ĐẶC QUYỀN HỘI VIÊN ĐANG KÍCH HOẠT · {membership.planName.toUpperCase()}
            </Text>
            <Text style={{ color: palette.heroTitle, fontSize: 19, fontWeight: "800", lineHeight: 27 }}>
              Xin chào {user?.name || "Hội viên"}, mọi Tour & Khách sạn trên hệ thống đều đang giảm trực tiếp {membership.discountPercent}% cho riêng bạn!
            </Text>
            <Text style={{ color: palette.heroBody, fontSize: 14, lineHeight: 21 }}>
              Không giới hạn lượt nhận diện & hỏi đáp AI · Đã mở khóa Lập lịch trình AI VIP Concierge & Phòng chờ Ưu đãi VIP.
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/ai-chat")}
                style={{
                  backgroundColor: palette.heroCtaBg,
                  paddingHorizontal: 15,
                  paddingVertical: 11,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: palette.heroCtaText, fontWeight: "900", fontSize: 13 }}>
                  ✨ Mở AI VIP Concierge →
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/subscriptions")}
                style={{
                  backgroundColor: palette.heroSubBg,
                  borderWidth: 1,
                  borderColor: palette.heroBorder,
                  paddingHorizontal: 15,
                  paddingVertical: 11,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: palette.heroTitle, fontWeight: "800", fontSize: 13 }}>
                  👑 Vào Phòng chờ VIP →
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.servicesSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.headerTextCol}>
              <Text style={[styles.sectionOverline, { color: tokens.accent }]}>
                HỆ SINH THÁI TRAVELAI · TRỰC TUYẾN
              </Text>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: tokens.ink,
                    ...(Platform.OS === "web" ? { fontFamily: "var(--font-display)" } : {}),
                  },
                ]}
              >
                Bắt đầu chuyến đi của riêng bạn
              </Text>
              <Text style={[styles.sectionDescription, { color: tokens.muted }]}>
                Đặt tour trọn gói, chọn khách sạn nghỉ dưỡng, nhận diện công
                trình qua ống kính AI hoặc trò chuyện cùng trợ lý hành trình.
              </Text>
            </View>
          </View>

          <View style={styles.portalGrid}>
            <PortalLinkCard
              icon="compass-outline"
              eyebrow="TOUR BẢN ĐỊA"
              title="Khám phá tour"
              body="So sánh lịch khởi hành, điểm dừng văn hóa và đặt chỗ trực tuyến."
              cta="Mở danh mục tour →"
              tokens={tokens}
              onPress={() => router.push("/booking/tours")}
            />
            <PortalLinkCard
              icon="bed-outline"
              eyebrow="LƯU TRÚ"
              title="Tìm khách sạn"
              body="Lọc theo tỉnh thành, mức giá và xem tình trạng phòng theo ngày."
              cta="Xem nơi lưu trú →"
              tokens={tokens}
              onPress={() => router.push("/booking/hotels")}
            />
            <PortalLinkCard
              icon="sparkles-outline"
              eyebrow="LỊCH TRÌNH AI"
              title="Trợ lý du lịch AI"
              body="Gợi ý lộ trình Hội An, Huế, Hà Giang cá nhân hóa theo thời gian của bạn."
              cta="Lên lịch trình ngay →"
              tokens={tokens}
              onPress={() =>
                router.push({
                  pathname: "/ai-chat",
                  params: { dest: "hoi-an" },
                } as unknown as Href)
              }
            />
            <PortalLinkCard
              icon="camera-outline"
              eyebrow="THỊ GIÁC MÁY TÍNH"
              title="Nhận diện qua ảnh"
              body="Tải ảnh hoặc chụp trực tiếp địa danh để tra cứu lịch sử tức thì."
              cta="Mở nhận diện AI →"
              tokens={tokens}
              onPress={() => router.push("/detection")}
            />
          </View>
        </View>

        <SponsoredStrip placement="HOME" title="Đề xuất nổi bật được tài trợ" />

        {featuredOffers.length > 0 && (
          <View style={styles.offersSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.headerTextCol}>
                <Text style={[styles.sectionOverline, { color: tokens.accent }]}>
                  ƯU ĐÃI THEO LỊCH
                </Text>
                <Text
                  style={[
                    styles.sectionTitle,
                    {
                      color: tokens.ink,
                      ...(Platform.OS === "web" ? { fontFamily: "var(--font-display)" } : {}),
                    },
                  ]}
                >
                  Chuyến đi đang mở ưu đãi
                </Text>
                <Text style={[styles.sectionDescription, { color: tokens.muted }]}>
                  Giảm giá áp dụng cho ngày sử dụng được ghi trên từng dịch vụ.
                </Text>
              </View>
            </View>
            <View style={styles.portalGrid}>
              {featuredOffers.map(({ offer, item, sale }) => (
                <View
                  key={offer.id}
                  style={[
                    styles.offerCard,
                    {
                      backgroundColor: tokens.surface,
                      borderColor: tokens.border,
                    },
                  ]}
                  {...(Platform.OS === "web"
                    ? { dataSet: { hoverSurface: "card" } }
                    : {})}
                >
                  <Link
                    href={{
                      pathname:
                        offer.kind === "TOUR"
                          ? "/booking/tours/[id]"
                          : "/booking/hotels/[id]",
                      params: { id: item.id },
                    }}
                    asChild
                  >
                    <Pressable style={styles.offerPressable}>
                      <View style={[styles.offerImage, { backgroundColor: tokens.surfaceAlt }]}>
                        {!!item.image && (
                          <Image
                            source={{ uri: item.image }}
                            contentFit="cover"
                            style={StyleSheet.absoluteFill}
                          />
                        )}
                        <View
                          style={[
                            styles.offerTag,
                            { backgroundColor: tokens.surface, borderColor: tokens.border, borderWidth: 1 },
                          ]}
                        >
                          <Text style={[styles.offerTagText, { color: tokens.accent }]}>
                            GIẢM {sale.percent}% · SIMULATED
                          </Text>
                        </View>
                      </View>
                      <View style={styles.offerBody}>
                        <Text
                          style={[
                            styles.offerTitle,
                            {
                              color: tokens.ink,
                              ...(Platform.OS === "web" ? { fontFamily: "var(--font-display)" } : {}),
                            },
                          ]}
                        >
                          {item.name}
                        </Text>
                        <Text style={[styles.offerMeta, { color: tokens.muted }]}>{item.location}</Text>
                        <Text style={[styles.offerMeta, { color: tokens.muted }]}>
                          Áp dụng {sale.from} – {sale.through}
                        </Text>
                        <Text style={[styles.offerCta, { color: tokens.accent }]}>
                          Xem lịch và giá →
                        </Text>
                      </View>
                    </Pressable>
                  </Link>
                </View>
              ))}
            </View>
          </View>
        )}

        <Footer />
      </View>
    </HomepageHeroShell>
  );
}

function PortalLinkCard({
  icon,
  eyebrow,
  title,
  body,
  cta,
  tokens,
  onPress,
}: {
  icon:
    | "compass-outline"
    | "bed-outline"
    | "sparkles-outline"
    | "camera-outline";
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  tokens: TravelThemeTokens;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={[
        styles.portalCard,
        {
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          borderRadius: tokens.radius,
        },
      ]}
      {...(Platform.OS === "web"
        ? { dataSet: { hoverSurface: "card" } }
        : {})}
    >
      <View style={styles.portalTop}>
        <View style={[styles.portalIcon, { backgroundColor: tokens.surfaceAlt }]}>
          <Ionicons name={icon} size={20} color={tokens.accent} />
        </View>
        <Text style={[styles.portalEyebrow, { color: tokens.accent }]}>{eyebrow}</Text>
      </View>
      <Text
        style={[
          styles.portalTitle,
          {
            color: tokens.ink,
            ...(Platform.OS === "web" ? { fontFamily: "var(--font-display)" } : {}),
          },
        ]}
      >
        {title}
      </Text>
      <Text style={[styles.portalBody, { color: tokens.muted }]}>{body}</Text>
      <Text style={[styles.portalCta, { color: tokens.accent }]}>{cta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 90,
    gap: 48,
  },
  containerCompact: {
    paddingHorizontal: 16,
    paddingTop: 44,
    gap: 36,
  },
  servicesSection: {
    gap: 28,
  },
  offersSection: {
    gap: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 16,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 240,
    maxWidth: 720,
  },
  sectionOverline: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  sectionTitle: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: 8,
  },
  sectionDescription: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 24,
  },
  portalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
  },
  portalCard: {
    flexGrow: 1,
    flexBasis: 270,
    borderWidth: 1,
    padding: 24,
    gap: 10,
  },
  portalTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 2,
  },
  portalIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  portalEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  portalTitle: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  portalBody: {
    fontSize: 14,
    lineHeight: 22,
    flex: 1,
  },
  portalCta: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "700",
  },
  offerCard: {
    flexGrow: 1,
    flexBasis: 280,
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 14,
    overflow: "hidden",
  },
  offerPressable: { flex: 1 },
  offerImage: { height: 210, overflow: "hidden" },
  offerTag: {
    position: "absolute",
    left: 14,
    top: 14,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  offerTagText: { fontWeight: "700", fontSize: 11 },
  offerBody: { gap: 8, padding: 20 },
  offerTitle: { fontSize: 18, fontWeight: "800" },
  offerMeta: { fontSize: 13, lineHeight: 20 },
  offerCta: { fontSize: 13, fontWeight: "700", marginTop: 4 },
});
