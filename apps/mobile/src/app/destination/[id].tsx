import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as Linking from "expo-linking";
import { Pressable, StyleSheet, View } from "react-native";
import { DestinationFrames } from "@/components/DestinationFrames";
import { ImageCredit } from "@/components/image-credit";
import { LandmarkPoc } from "@/components/landmark-poc";
import { MapsLink } from "@/components/maps-link";
import { SponsoredStrip } from "@/components/sponsored-strip";
import { Card, ErrorText, Nav, Screen, money, ui, ThemedText as Text } from "@/components/ui";
import { VipConcierge } from "@/components/vip-concierge";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { useMembership } from "@/context/membership";
import { useResource } from "@/hooks/use-resource";
import { buildSingleDestinationModel, slugifyHero } from "@/services/hero-sync";
import { computeMemberPrice, vipTeaserPrice } from "@/services/monetization-helpers";
import { recognitionApiUrl } from "@/services/recognition";
import { useTheme } from "@/context/theme";
import { TASTE_OF_VIETNAM_REGIONS } from "@/services/vietnam-culture-food";
import { DESTINATION_WORLDS } from "@/services/vietnam-destination-worlds";
import type { CatalogItem, Place } from "@/services/types";

export default function Destination() {
  const { id, dest, spot } = useLocalSearchParams<{
    id?: string;
    dest?: string;
    spot?: string;
  }>();
  const membership = useMembership();
  const { tokens } = useTheme();

  const targetKey = (dest || id || "hoi-an").trim();
  const isNumericId = /^\d+$/.test(targetKey);

  const place = useResource<Place>(
    isNumericId ? `/places/${encodeURIComponent(targetKey)}` : null,
  );
  const allPlaces = useResource<Place[]>("/places", 0, true);
  const tours = useResource<CatalogItem[]>("/tours", 0, true);
  const hotels = useResource<CatalogItem[]>("/hotels", 0, true);
  const related = useResource<{
    province: string | null;
    tours: CatalogItem[];
    hotels: CatalogItem[];
  }>(isNumericId ? `/places/${encodeURIComponent(targetKey)}/services` : null);

  const matchedPlace = useMemo(() => {
    if (place.data) return place.data;
    if (!allPlaces.data?.length) return null;
    const norm = slugifyHero(targetKey);
    return (
      allPlaces.data.find(
        (p) =>
          String(p.id) === targetKey ||
          slugifyHero(p.landmarkCode || "") === norm ||
          slugifyHero(p.name) === norm ||
          slugifyHero(p.province || "") === norm,
      ) || null
    );
  }, [place.data, allPlaces.data, targetKey]);

  const heroDest = useMemo(
    () =>
      buildSingleDestinationModel({
        idOrSlug: targetKey,
        place: matchedPlace,
        allPlaces: allPlaces.data || [],
        tours: related.data?.tours?.length ? related.data.tours : tours.data || [],
        hotels: related.data?.hotels?.length ? related.data.hotels : hotels.data || [],
        worlds: DESTINATION_WORLDS,
        cultureRegions: TASTE_OF_VIETNAM_REGIONS,
        discountPercent: membership.discountPercent,
      }),
    [
      targetKey,
      matchedPlace,
      allPlaces.data,
      related.data,
      tours.data,
      hotels.data,
      membership.discountPercent,
    ],
  );

  const name = matchedPlace?.name?.trim() || heroDest.key;
  const activeProvince = related.data?.province || heroDest.province;
  const [articleState, setArticle] = useState<{
    query: string;
    title: string;
    description: string;
    url: string;
  } | null>(null);
  const article = articleState?.query === name ? articleState : null;

  useEffect(() => {
    if (!name) return;
    const controller = new AbortController();
    fetch(
      `${recognitionApiUrl()}/places/summary?name=${encodeURIComponent(name)}`,
      { signal: controller.signal },
    )
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (
          !controller.signal.aborted &&
          data?.found &&
          typeof data.url === "string" &&
          data.url.startsWith("https://vi.wikipedia.org/")
        ) {
          setArticle({ ...data, query: name });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [name]);

  const relatedTours = related.data?.tours?.length
    ? related.data.tours.slice(0, 4)
    : heroDest.tours;
  const relatedHotels = related.data?.hotels?.length
    ? related.data.hotels.slice(0, 4)
    : heroDest.hotels;

  const openAiPlan = () => {
    router.push({
      pathname: "/ai-chat",
      params: {
        dest: heroDest.slug,
        province: activeProvince,
      },
    } as unknown as Href);
  };

  const openAiHeritage = () => {
    router.push({
      pathname: "/ai-chat",
      params: {
        dest: heroDest.slug,
        prompt: `Giới thiệu chi tiết lịch sử, di sản văn hóa và gợi ý lịch trình tham quan ${name} (${activeProvince}).`,
      },
    } as unknown as Href);
  };

  return (
    <Screen
      title={name}
      eyebrow={`CHUYÊN TRANG ĐIỂM ĐẾN · ${activeProvince.toUpperCase()}`}
    >
      <ErrorText message={place.error || related.error} />

      {/* 1. SHARED DESTINATION FRAMES (same frames + tokens as Hero, mode="page") */}
      <DestinationFrames
        mode="page"
        destination={heroDest}
        initialSpot={typeof spot === "string" ? spot : undefined}
      />

      {/* 2. ACTION BAR & IMAGE ATTRIBUTION */}
      <View
        style={[
          s.heroBar,
          { backgroundColor: tokens.surface, borderColor: tokens.border },
        ]}
      >
        <View style={{ flex: 1, minWidth: 200 }}>
          {matchedPlace ? (
            <ImageCredit place={matchedPlace} />
          ) : (
            <Text style={[ui.muted, { color: tokens.muted }]}>
              {heroDest.region}
            </Text>
          )}
        </View>
        <View style={ui.row}>
          <MapsLink
            destination={`${name}, ${activeProvince}`}
            latitude={matchedPlace?.latitude}
            longitude={matchedPlace?.longitude}
          />
          <Pressable
            accessibilityRole="button"
            onPress={openAiPlan}
            style={[
              s.aiCta,
              { backgroundColor: tokens.accent, borderRadius: tokens.radiusMd },
            ]}
          >
            <Ionicons name="sparkles-outline" size={16} color={tokens.onAccent} />
            <Text style={[s.aiCtaText, { color: tokens.onAccent }]}>
              Lên lịch trình AI
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={openAiHeritage}
            style={[
              s.secondaryCta,
              {
                borderColor: tokens.border,
                backgroundColor: tokens.surfaceAlt,
                borderRadius: tokens.radiusMd,
              },
            ]}
          >
            <Text style={[s.secondaryCtaText, { color: tokens.ink }]}>
              Hỏi AI về di sản này
            </Text>
          </Pressable>
        </View>
      </View>

      {targetKey === "14" && (
        <LandmarkPoc poster={matchedPlace?.imageUrl || undefined} />
      )}

      {/* 3. INTRO TEXT & WIKIPEDIA SOURCE */}
      <Card section="destination-info">
        <View style={s.chapterHead}>
          <Text style={[s.sectionEyebrow, { color: tokens.accent }]}>
            01 · GIỚI THIỆU ĐIỂM ĐẾN
          </Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Khám phá {name}</Text>
        </View>
        <View style={[ui.divider, { backgroundColor: tokens.border }]} />
        <Text style={[ui.text, { color: tokens.ink }]}>
          {matchedPlace?.description || heroDest.line || "Thông tin điểm đến đang được cập nhật."}
        </Text>
        {!!article && (
          <View style={[s.wikiBox, { borderLeftColor: tokens.accent, backgroundColor: tokens.bg }]}>
            <Text style={[s.wikiLabel, { color: tokens.muted }]}>TƯ LIỆU LỊCH SỬ & ĐỊA LÝ</Text>
            <Text style={[ui.text, { color: tokens.ink }]}>{article.description}</Text>
            <Text
              accessibilityRole="link"
              onPress={() => void Linking.openURL(article.url)}
              style={[ui.link, { color: tokens.accent }]}
            >
              Đọc nguồn Wikipedia →
            </Text>
          </View>
        )}
      </Card>

      {/* 4. VIP CONCIERGE & SPONSORED */}
      <VipConcierge defaultProvince={activeProvince} />

      <SponsoredStrip
        placement="DESTINATION"
        province={activeProvince}
        title={`Đề xuất tài trợ tại ${activeProvince}`}
      />

      {/* 5. TOURS & HOTELS WITH MEMBER PRICING */}
      {relatedTours.length === 0 && relatedHotels.length === 0 && (
        <Card>
          <Text style={ui.muted}>
            Chưa có tour hoặc khách sạn phù hợp trong danh mục của {activeProvince}.
          </Text>
          <View style={ui.row}>
            <Nav href={`/booking/tours?dest=${encodeURIComponent(heroDest.slug)}`}>
              Xem tất cả tour →
            </Nav>
            <Nav href={`/booking/hotels?dest=${encodeURIComponent(heroDest.slug)}`}>
              Xem tất cả khách sạn →
            </Nav>
          </View>
        </Card>
      )}

      {relatedTours.length > 0 && (
        <Card section="destination-tours">
          <Text style={[s.sectionEyebrow, { color: tokens.accent }]}>
            TOUR TẠI {activeProvince.toUpperCase()}
          </Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Hành trình gợi ý</Text>
          <View style={s.serviceList}>
            {relatedTours.map((item) => {
              const member = computeMemberPrice(item.price, membership.discountPercent);
              const teaser = vipTeaserPrice(item.price);
              return (
                <View key={item.id} style={[s.serviceRow, { borderTopColor: tokens.border }]}>
                  <View style={{ flex: 1, minWidth: 200 }}>
                    <Nav
                      href={{
                        pathname: "/booking/tours/[id]",
                        params: { id: item.id },
                      }}
                    >
                      {item.name} →
                    </Nav>
                    {"location" in item && item.location ? (
                      <Text style={[s.serviceMeta, { color: tokens.muted }]}>{item.location}</Text>
                    ) : null}
                  </View>
                  <View style={s.priceWrap}>
                    {member.hasDiscount ? (
                      <>
                        <Text style={[s.strikePrice, { color: tokens.muted }]}>
                          {money(member.originalPrice)}
                        </Text>
                        <Text style={[s.memberPrice, { color: tokens.success }]}>
                          {money(member.memberPrice)} (-{membership.discountPercent}%)
                        </Text>
                      </>
                    ) : (
                      <>
                        <Text style={[s.basePrice, { color: tokens.ink }]}>{money(item.price)}</Text>
                        <Text style={[s.teaserPrice, { color: tokens.accent }]}>
                          VIP {money(teaser.vipPrice)}
                        </Text>
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
          <Nav href={`/booking/tours?dest=${encodeURIComponent(heroDest.slug)}`}>
            Xem tất cả tour →
          </Nav>
        </Card>
      )}

      {relatedHotels.length > 0 && (
        <Card section="destination-hotels">
          <Text style={[s.sectionEyebrow, { color: tokens.accent }]}>
            LƯU TRÚ TẠI {activeProvince.toUpperCase()}
          </Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Khách sạn gợi ý</Text>
          <View style={s.serviceList}>
            {relatedHotels.map((item) => {
              const member = computeMemberPrice(item.price, membership.discountPercent);
              const teaser = vipTeaserPrice(item.price);
              return (
                <View key={item.id} style={[s.serviceRow, { borderTopColor: tokens.border }]}>
                  <View style={{ flex: 1, minWidth: 200 }}>
                    <Nav
                      href={{
                        pathname: "/booking/hotels/[id]",
                        params: { id: item.id },
                      }}
                    >
                      {item.name} →
                    </Nav>
                    {"location" in item && item.location ? (
                      <Text style={[s.serviceMeta, { color: tokens.muted }]}>{item.location}</Text>
                    ) : null}
                  </View>
                  <View style={s.priceWrap}>
                    {member.hasDiscount ? (
                      <>
                        <Text style={[s.strikePrice, { color: tokens.muted }]}>
                          {money(member.originalPrice)}
                        </Text>
                        <Text style={[s.memberPrice, { color: tokens.success }]}>
                          {money(member.memberPrice)} (-{membership.discountPercent}%)
                        </Text>
                      </>
                    ) : (
                      <>
                        <Text style={[s.basePrice, { color: tokens.ink }]}>{money(item.price)}</Text>
                        <Text style={[s.teaserPrice, { color: tokens.accent }]}>
                          VIP {money(teaser.vipPrice)}
                        </Text>
                      </>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </Card>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  heroBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 14,
  },
  aiCta: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  aiCtaText: { fontSize: 13, fontWeight: "700" },
  secondaryCta: {
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  secondaryCtaText: { fontSize: 13, fontWeight: "700" },
  chapterHead: { gap: 6 },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  wikiBox: {
    marginTop: 6,
    paddingLeft: 16,
    paddingVertical: 12,
    paddingRight: 12,
    borderLeftWidth: 3,
    borderRadius: 8,
    gap: 6,
  },
  wikiLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  serviceList: { gap: 8 },
  serviceRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  serviceMeta: { fontSize: 13 },
  priceWrap: { alignItems: "flex-end", gap: 2 },
  basePrice: { fontSize: 14, fontWeight: "700" },
  strikePrice: {
    fontSize: 12,
    textDecorationLine: "line-through",
  },
  memberPrice: { fontSize: 14, fontWeight: "800" },
  teaserPrice: { fontSize: 12, fontWeight: "700" },
});
