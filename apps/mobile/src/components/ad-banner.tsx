import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useEffect, useRef } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import { MARKETPLACE_ENABLED } from "@/services/feature-flags";
import { landmarkImage } from "@/services/landmark-media";
import {
  formatAdLabel,
  shouldRenderAdPlacement,
  type AdBannerView,
  type AdPlacementResponse,
} from "@/services/marketplace";

export function AdBanner({ placement }: { placement: "HOME_TOP" | "TOUR_LIST" }) {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const resource = useResource<AdPlacementResponse>(
    MARKETPLACE_ENABLED ? `/marketplace/ads?placement=${placement}` : null,
    0,
    true,
  );
  const trackedRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (!MARKETPLACE_ENABLED) return;
    resource.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const banner: AdBannerView | undefined =
    MARKETPLACE_ENABLED && shouldRenderAdPlacement(resource.data)
      ? resource.data!.banners[0]
      : undefined;

  useEffect(() => {
    if (!banner || trackedRef.current.has(banner.id)) return;
    trackedRef.current.add(banner.id);
    void api("/marketplace/ads/events", {
      method: "POST",
      body: { bannerId: banner.id, eventType: "IMPRESSION", sessionId: placement },
    }).catch(() => {});
  }, [banner, placement]);

  if (!banner) return null;

  const handlePress = () => {
    void api("/marketplace/ads/events", {
      method: "POST",
      body: { bannerId: banner.id, eventType: "CLICK", sessionId: placement },
    }).catch(() => {});
    if (banner.targetUrl.startsWith("/")) {
      router.push(banner.targetUrl as Href);
    } else {
      void Linking.openURL(banner.targetUrl);
    }
  };

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${formatAdLabel(banner.label)}: ${banner.title}`}
      onPress={handlePress}
      style={[
        styles.card,
        {
          backgroundColor: tokens.surface,
          borderColor: tokens.border,
          borderRadius: tokens.radiusLg,
        },
      ]}
    >
      <Image
        source={landmarkImage({
          landmarkCode: null,
          imageUrl: banner.imageUrl,
          name: banner.title.includes("Hội An")
            ? "Hội An"
            : banner.title.includes("Đà Nẵng")
              ? "Bà Nà Hills"
              : banner.title,
        })}
        style={[
          styles.image,
          { backgroundColor: tokens.surfaceAlt, borderRadius: tokens.radiusMd },
        ]}
        contentFit="cover"
      />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: tokens.warningSoft,
                borderColor: tokens.warning,
              },
            ]}
          >
            <Text style={[styles.badgeText, { color: tokens.warning }]}>
              {formatAdLabel(banner.label)}
            </Text>
          </View>
          <Text style={[styles.advertiser, { color: tokens.inkMuted }]}>
            {banner.advertiser}
          </Text>
        </View>
        <Text style={[styles.title, { color: tokens.ink }]} numberOfLines={2}>
          {banner.title}
        </Text>
        {!!banner.subtitle && (
          <Text style={[styles.subtitle, { color: tokens.inkMuted }]} numberOfLines={2}>
            {banner.subtitle}
          </Text>
        )}
        <Text style={[styles.upsell, { color: tokens.accent }]}>
          Nâng cấp Premium để ẩn quảng cáo
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    padding: 12,
    marginVertical: 8,
  },
  image: {
    width: 88,
    height: 88,
  },
  content: { flex: 1, gap: 4 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: "700" },
  advertiser: { fontSize: 11, fontWeight: "600" },
  title: { fontSize: 14, fontWeight: "700" },
  subtitle: { fontSize: 12 },
  upsell: { fontSize: 11, fontWeight: "600", marginTop: 2 },
});
