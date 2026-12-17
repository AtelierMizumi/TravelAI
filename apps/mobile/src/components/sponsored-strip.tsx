import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, money, ui } from "@/components/ui";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { PublicSponsoredCampaign } from "@/services/types";

export function SponsoredStrip({
  placement,
  province,
  title = "Đề xuất được tài trợ",
}: {
  placement: "HOME" | "EXPLORE" | "FEED" | "DESTINATION";
  province?: string | null;
  title?: string;
}) {
  const { tokens } = useTheme();
  const query = `/monetization/sponsored?placement=${encodeURIComponent(placement)}${
    province ? `&province=${encodeURIComponent(province)}` : ""
  }`;
  const sponsored = useResource<PublicSponsoredCampaign[]>(query, 0, true);
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const item of sponsored.data || []) {
      if (!seen.current.has(item.id)) {
        seen.current.add(item.id);
        void api(`/monetization/sponsored/${encodeURIComponent(item.id)}/impression`, {
          method: "POST",
        }).catch(() => {});
      }
    }
  }, [sponsored.data]);

  if (!sponsored.data?.length) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[ui.heading, { color: tokens.ink }]}>{title}</Text>
        <Text style={[styles.disclosure, { color: tokens.inkMuted }]}>
          Quảng cáo minh bạch · SIMULATED
        </Text>
      </View>
      <View style={[ui.row, { alignItems: "stretch" }]}>
        {sponsored.data.slice(0, 4).map((camp) => (
          <View key={camp.id} style={styles.cardWrap}>
            <Card hoverSurface>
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
                  <Text
                    style={[
                      styles.badgeText,
                      { color: tokens.warning },
                    ]}
                  >
                    ✦ {camp.sponsoredLabel}
                  </Text>
                </View>
                <Text style={[styles.kindTag, { color: tokens.inkMuted }]}>
                  {camp.targetKind === "TOUR" ? "Tour" : "Khách sạn"}
                  {camp.targetProvince ? ` · ${camp.targetProvince}` : ""}
                </Text>
              </View>
              <Text style={[styles.headline, { color: tokens.accent }]}>
                {camp.headline}
              </Text>
              <Text style={[ui.heading, { color: tokens.ink }]}>
                {camp.targetName}
              </Text>
              {!!camp.targetLocation && (
                <Text style={[ui.text, { color: tokens.inkMuted }]}>
                  {camp.targetLocation}
                </Text>
              )}
              {camp.targetPrice != null && (
                <Text style={[styles.price, { color: tokens.accent }]}>
                  Giá tham khảo: {money(camp.targetPrice)}
                </Text>
              )}
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  void api(`/monetization/sponsored/${encodeURIComponent(camp.id)}/click`, {
                    method: "POST",
                  }).catch(() => {});
                  router.push({
                    pathname:
                      camp.targetKind === "TOUR"
                        ? "/booking/tours/[id]"
                        : "/booking/hotels/[id]",
                    params: { id: String(camp.targetId) },
                  });
                }}
                style={[
                  styles.cta,
                  {
                    backgroundColor: tokens.surfaceAlt,
                    borderWidth: 1,
                    borderColor: tokens.border,
                  },
                ]}
              >
                <Text style={[styles.ctaText, { color: tokens.accent }]}>
                  Xem chi tiết dịch vụ →
                </Text>
              </Pressable>
            </Card>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  headerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  disclosure: { fontSize: 12, fontWeight: "600" },
  cardWrap: { flexBasis: 270, flexGrow: 1, minWidth: 0, maxWidth: 540 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 12, fontWeight: "800" },
  kindTag: { fontSize: 12, fontWeight: "600" },
  headline: { fontSize: 13, fontWeight: "700" },
  price: { fontWeight: "700" },
  cta: {
    marginTop: 4,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  ctaText: { fontWeight: "800", fontSize: 14 },
});
