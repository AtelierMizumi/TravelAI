import { useEffect, useState, type PropsWithChildren } from "react";
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useAuth } from "@/context/auth";
import { useMembership } from "@/context/membership";
import { api, apiBaseUrl } from "@/services/api";
import {
  buildFallbackHeroDestinations,
  buildHeroActionRoute,
  checkHeroAiQuota,
  loadHeroSponsoredCampaigns,
  loadSyncedHeroDestinations,
  readActiveHeroStage,
  readCachedHeroDestinationsSync,
  resolveHeroDeepLink,
  saveActiveHeroStage,
  type HeroDestination,
  type HeroDishItem,
  type HeroLandmarkItem,
} from "@/services/hero-sync";
import { toNativeImageUri } from "@/hero-journey/native-image-uri";
import { useTheme } from "@/context/theme";
import { TASTE_OF_VIETNAM_REGIONS } from "@/services/vietnam-culture-food";

type NativeSelection =
  | { kind: "landmark"; item: HeroLandmarkItem }
  | { kind: "dish"; item: HeroDishItem }
  | null;

export interface DestinationFramesProps extends PropsWithChildren {
  mode?: "hero" | "page";
  destination?: HeroDestination | null;
  destinations?: HeroDestination[];
  initialSpot?: string;
}

function formatVnd(amount: number) {
  return `${Math.round(amount).toLocaleString("vi-VN")}₫`;
}

// Native images need absolute URLs. Site-relative hero paths resolve against the
// web origin; anything unresolvable renders no image instead of crashing Glide.
function renderNativeImage(raw: string | null | undefined, style: object) {
  let origin = "";
  try {
    origin = apiBaseUrl().replace(/\/api\/?$/, "");
  } catch {
    origin = "";
  }
  const uri = toNativeImageUri(raw, origin);
  return uri ? <Image source={{ uri }} contentFit="cover" style={style} /> : null;
}

export function DestinationFrames({
  mode = "hero",
  destination = null,
  destinations: providedDestinations,
  initialSpot,
  children,
}: DestinationFramesProps) {
  const isHero = mode === "hero";
  const { user } = useAuth();
  const membership = useMembership();
  const { tokens } = useTheme();
  const searchParams = useLocalSearchParams<{ dest?: string; spot?: string }>();

  const [destinations, setDestinations] = useState<HeroDestination[]>(() => {
    if (destination) return [destination];
    if (providedDestinations?.length) return providedDestinations;
    return (
      readCachedHeroDestinationsSync({
        cultureRegions: TASTE_OF_VIETNAM_REGIONS,
        discountPercent: membership.discountPercent,
      }) || buildFallbackHeroDestinations(membership.discountPercent)
    );
  });
  const [stageIndex, setStageIndex] = useState(0);
  const [selected, setSelected] = useState<NativeSelection>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  const effectiveDestinations = destination ? [destination] : destinations;
  const effectiveStageIndex = destination ? 0 : stageIndex;

  useEffect(() => {
    if (destination) {
      const deepLink = resolveHeroDeepLink(
        initialSpot || searchParams.spot
          ? { dest: destination.slug, spot: initialSpot || searchParams.spot }
          : null,
        [destination],
      );
      if (deepLink && typeof deepLink.itemIndex === "number") {
        const raf = requestAnimationFrame(() => {
          if (deepLink.kind === "dish" && destination.dishes[deepLink.itemIndex!]) {
            setSelected({ kind: "dish", item: destination.dishes[deepLink.itemIndex!] });
          } else if (destination.landmarks[deepLink.itemIndex!]) {
            setSelected({ kind: "landmark", item: destination.landmarks[deepLink.itemIndex!] });
          }
        });
        return () => cancelAnimationFrame(raf);
      }
      return;
    }

    let cancelled = false;
    void loadSyncedHeroDestinations({
      apiBase: apiBaseUrl(),
      cultureRegions: TASTE_OF_VIETNAM_REGIONS,
      discountPercent: membership.discountPercent,
    }).then(({ destinations: loaded }) => {
      if (cancelled) return;
      setDestinations(loaded);
      const deepLink = resolveHeroDeepLink(
        searchParams.dest || searchParams.spot
          ? { dest: searchParams.dest, spot: searchParams.spot }
          : null,
        loaded,
      );
      if (deepLink) {
        setStageIndex(deepLink.destIndex);
        const targetDest = loaded[deepLink.destIndex];
        if (targetDest && typeof deepLink.itemIndex === "number") {
          if (deepLink.kind === "dish" && targetDest.dishes[deepLink.itemIndex]) {
            setSelected({ kind: "dish", item: targetDest.dishes[deepLink.itemIndex] });
          } else if (targetDest.landmarks[deepLink.itemIndex]) {
            setSelected({ kind: "landmark", item: targetDest.landmarks[deepLink.itemIndex] });
          }
        }
      } else if (isHero) {
        setStageIndex(readActiveHeroStage(loaded));
      }
      void loadHeroSponsoredCampaigns(apiBaseUrl(), isHero ? "HOME_FEED" : "DESTINATION");
    });

    return () => {
      cancelled = true;
    };
  }, [
    isHero,
    destination,
    membership.discountPercent,
    initialSpot,
    searchParams.dest,
    searchParams.spot,
  ]);

  const activeDest = effectiveDestinations[effectiveStageIndex] || effectiveDestinations[0];

  useEffect(() => {
    if (isHero && activeDest?.slug) {
      saveActiveHeroStage(activeDest.slug);
    }
    if (activeDest?.sponsoredCampaign?.id) {
      void api(
        `/monetization/sponsored/${encodeURIComponent(activeDest.sponsoredCampaign.id)}/impression`,
        { method: "POST" },
      ).catch(() => {});
    }
  }, [isHero, activeDest]);

  const quotaStatus = checkHeroAiQuota(user ? membership.summary?.aiQuota : null);

  const navigateAction = (
    type:
      | "map"
      | "itinerary"
      | "ai-heritage"
      | "tours"
      | "hotels"
      | "subscriptions"
      | "my-trips"
      | "sponsored",
    item?: HeroLandmarkItem | HeroDishItem,
  ) => {
    if ((type === "itinerary" || type === "ai-heritage") && !quotaStatus.allowed) {
      setQuotaError(quotaStatus.message);
      return;
    }
    setQuotaError(null);

    const landmarkItem = item as HeroLandmarkItem | undefined;
    if (type === "sponsored" && landmarkItem?.campaignId) {
      void api(
        `/monetization/sponsored/${encodeURIComponent(landmarkItem.campaignId)}/click`,
        { method: "POST" },
      ).catch(() => {});
    }

    const route = buildHeroActionRoute({
      type,
      dest: activeDest.slug,
      destName: activeDest.key,
      province: activeDest.province,
      query: activeDest.tourQuery,
      itemName: item?.name || activeDest.key,
      placeId: landmarkItem?.placeId ?? activeDest.leadPlaceId,
      latitude: landmarkItem?.latitude ?? null,
      longitude: landmarkItem?.longitude ?? null,
      mapUrl: item?.mapUrl,
      campaignId: landmarkItem?.campaignId,
      targetKind: landmarkItem?.targetKind,
      targetId: landmarkItem?.targetId,
    });

    setSelected(null);
    if (route.externalUrl) {
      void Linking.openURL(route.externalUrl);
      return;
    }
    router.push({
      pathname: route.pathname,
      ...(route.params ? { params: route.params } : {}),
    } as unknown as Href);
  };

  const aiLabel = membership.isVip
    ? "Mở VIP Concierge"
    : membership.isPremium
      ? "Lên lịch trình VIP"
      : "Lên lịch trình AI";

  const frameContent = (
    <View testID={`destination-frames-${mode}`} style={[styles.heroCard, { backgroundColor: tokens.night }, !isHero && styles.pageCard]}>
      <Text style={[styles.eyebrow, { color: activeDest.accent || tokens.accentGold }]}>
        {activeDest.region.toUpperCase()}
      </Text>
      <Text style={isHero ? styles.title : styles.pageTitle}>{activeDest.key.toUpperCase()}</Text>
      <Text style={styles.tagline}>{activeDest.line}</Text>

      {isHero && user && (
        <View style={styles.userRow}>
          <Text style={styles.userGreet}>
            Xin chào {user.name}
            {membership.badge ? ` · ${membership.badge}` : ""}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigateAction("my-trips")}
            style={[styles.shortcutPill, { backgroundColor: activeDest.accent || tokens.accentGold }]}
          >
            <Text style={styles.shortcutPillText}>Lịch trình của bạn</Text>
          </Pressable>
        </View>
      )}

      {isHero && effectiveDestinations.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stageRow}>
          {effectiveDestinations.map((dest, idx) => {
            const on = idx === effectiveStageIndex;
            return (
              <Pressable
                key={dest.slug}
                accessibilityRole="button"
                onPress={() => setStageIndex(idx)}
                style={[
                  styles.stageChip,
                  on && { backgroundColor: dest.accent || tokens.accentGold, borderColor: "transparent" },
                ]}
              >
                <Text style={[styles.stageChipText, on && styles.stageChipTextActive]}>
                  {dest.key}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Text style={styles.sectionLabel}>THẮNG CẢNH DI SẢN · VUỐT NGANG</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
        {activeDest.landmarks.length > 0 ? (
          activeDest.landmarks.map((lm) => (
            <Pressable
              key={lm.id}
              accessibilityRole="button"
              onPress={() => {
                setQuotaError(null);
                setSelected({ kind: "landmark", item: lm });
              }}
              style={[styles.polaroid, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
            >
              {renderNativeImage(lm.img, styles.polaroidImg)}
              {lm.isSponsored && (
                <View style={[styles.sponsoredTag, { backgroundColor: tokens.warningSoft, borderColor: tokens.warning }]}>
                  <Text style={[styles.sponsoredTagText, { color: tokens.warning }]}>{lm.sponsoredBadge || "Tài trợ"}</Text>
                </View>
              )}
              <Text numberOfLines={1} style={[styles.polaroidCap, { color: tokens.ink }]}>
                {lm.name}
              </Text>
            </Pressable>
          ))
        ) : (
          <View style={[styles.polaroid, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
            <Text style={[styles.polaroidCap, { color: tokens.muted }]}>Đang cập nhật</Text>
          </View>
        )}
      </ScrollView>

      <Text style={styles.sectionLabel}>ẨM THỰC ĐẶC SẢN · VUỐT NGANG</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
        {activeDest.dishes.length > 0 ? (
          activeDest.dishes.map((ds) => (
            <Pressable
              key={ds.id}
              accessibilityRole="button"
              onPress={() => {
                setQuotaError(null);
                setSelected({ kind: "dish", item: ds });
              }}
              style={[styles.polaroid, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
            >
              {renderNativeImage(ds.img, styles.polaroidImg)}
              <Text numberOfLines={1} style={[styles.polaroidCap, { color: tokens.ink }]}>
                {ds.name}
              </Text>
            </Pressable>
          ))
        ) : (
          <View style={[styles.polaroid, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
            <Text style={[styles.polaroidCap, { color: tokens.muted }]}>Đang cập nhật</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  const modalNode = (
    <Modal
      visible={!!selected}
      animationType="slide"
      transparent
      onRequestClose={() => setSelected(null)}
    >
      <View style={styles.modalBackdrop}>
        <ScrollView style={[styles.modalSheet, { backgroundColor: tokens.bg }]} contentContainerStyle={styles.modalContent}>
          {selected && (
            <>
              <View style={styles.modalHead}>
                <Text style={[styles.modalEyebrow, { color: tokens.accent }]}>
                  {activeDest.key} · {selected.kind === "dish" ? "Ẩm thực" : "Thắng cảnh"}
                </Text>
                <Pressable onPress={() => setSelected(null)} style={[styles.closeBtn, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                  <Text style={[styles.closeBtnText, { color: tokens.ink }]}>×</Text>
                </Pressable>
              </View>
              {!!selected.item.img && (
                <Image
                  source={{ uri: selected.item.img }}
                  contentFit="cover"
                  style={styles.modalPhoto}
                />
              )}
              <Text style={[styles.modalTitle, { color: tokens.ink }]}>{selected.item.name}</Text>
              <Text style={[styles.modalShort, { color: tokens.accent }]}>{selected.item.short}</Text>
              <Text style={[styles.modalDesc, { color: tokens.ink }]}>{selected.item.desc}</Text>

              {(activeDest.tours[0] || activeDest.hotels[0]) && (
                <View style={[styles.memberBox, { backgroundColor: tokens.surfaceAlt, borderColor: tokens.border }]}>
                  <Text style={[styles.memberBoxTitle, { color: tokens.ink }]}>
                    Ưu đãi hội viên tại {activeDest.key}
                  </Text>
                  {activeDest.tours[0] && (
                    <Text style={[styles.memberRowText, { color: tokens.ink }]}>
                      Tour {activeDest.tours[0].name}:{" "}
                      {membership.discountPercent > 0
                        ? `${formatVnd(activeDest.tours[0].memberPrice)} (-${membership.discountPercent}%)`
                        : `${formatVnd(activeDest.tours[0].price)} · VIP ${formatVnd(activeDest.tours[0].vipTeaserPrice)}`}
                    </Text>
                  )}
                  {!membership.isPremium && (
                    <Pressable onPress={() => navigateAction("subscriptions")}>
                      <Text style={[styles.upgradeLink, { color: tokens.accent }]}>
                        Nâng cấp TravelAI Plus (-5%) / VIP (-10%) →
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              {quotaError && (
                <View style={[styles.quotaWarn, { backgroundColor: tokens.warningSoft, borderColor: tokens.warning }]}>
                  <Text style={[styles.quotaWarnText, { color: tokens.warning }]}>{quotaError}</Text>
                  <Pressable onPress={() => navigateAction("subscriptions")}>
                    <Text style={[styles.upgradeLink, { color: tokens.accent }]}>Nâng cấp ngay →</Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.actionRow}>
                {selected.kind === "landmark" ? (
                  <>
                    <Pressable onPress={() => navigateAction("map", selected.item)} style={[styles.btnSecondary, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                      <Text style={[styles.btnSecondaryText, { color: tokens.ink }]}>Xem trên bản đồ</Text>
                    </Pressable>
                    <Pressable onPress={() => navigateAction("tours", selected.item)} style={[styles.btnSecondary, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                      <Text style={[styles.btnSecondaryText, { color: tokens.ink }]}>Xem tour</Text>
                    </Pressable>
                    <Pressable onPress={() => navigateAction("hotels", selected.item)} style={[styles.btnSecondary, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                      <Text style={[styles.btnSecondaryText, { color: tokens.ink }]}>Xem khách sạn</Text>
                    </Pressable>
                    <Pressable onPress={() => navigateAction("ai-heritage", selected.item)} style={[styles.btnSecondary, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                      <Text style={[styles.btnSecondaryText, { color: tokens.ink }]}>Hỏi AI về di sản này</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        navigateAction(
                          (selected.item as HeroLandmarkItem).isSponsored ? "sponsored" : "itinerary",
                          selected.item,
                        )
                      }
                      style={[styles.btnPrimary, { backgroundColor: tokens.accent }]}
                    >
                      <Text style={[styles.btnPrimaryText, { color: tokens.onAccent }]}>
                        {(selected.item as HeroLandmarkItem).isSponsored ? "Xem ưu đãi tài trợ" : aiLabel}
                      </Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable onPress={() => navigateAction("tours", selected.item)} style={[styles.btnSecondary, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
                      <Text style={[styles.btnSecondaryText, { color: tokens.ink }]}>Xem tour</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => navigateAction("itinerary", selected.item)}
                      style={[styles.btnPrimary, { backgroundColor: tokens.accent }]}
                    >
                      <Text style={[styles.btnPrimaryText, { color: tokens.onAccent }]}>{aiLabel}</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );

  if (!isHero) {
    return (
      <View>
        {frameContent}
        {modalNode}
        {children}
      </View>
    );
  }

  return (
    <ScrollView style={[styles.scroll, { backgroundColor: tokens.bg }]} contentContainerStyle={styles.scrollContent}>
      {frameContent}
      {modalNode}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 32 },
  heroCard: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    gap: 10,
  },
  pageCard: {
    borderRadius: 14,
  },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1.4 },
  title: { fontSize: 32, fontWeight: "800", color: "#FFF6E6", letterSpacing: -0.5 },
  pageTitle: { fontSize: 26, fontWeight: "800", color: "#FFF6E6", letterSpacing: -0.3 },
  tagline: { fontSize: 14, lineHeight: 20, color: "#E5D9C3" },
  userRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 2 },
  userGreet: { color: "#FFF6E6", fontSize: 12, fontWeight: "600" },
  shortcutPill: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  shortcutPillText: { color: "#171412", fontSize: 12, fontWeight: "700" },
  stageRow: { gap: 8, paddingVertical: 6 },
  stageChip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,246,230,0.3)",
  },
  stageChipText: { color: "#FFF6E6", fontSize: 13, fontWeight: "600" },
  stageChipTextActive: { color: "#171412", fontWeight: "800" },
  sectionLabel: { color: "#E5D9C3", fontSize: 10, fontWeight: "700", letterSpacing: 1.2, marginTop: 6 },
  carousel: { gap: 12, paddingVertical: 4 },
  polaroid: {
    width: 158,
    borderRadius: 14,
    padding: 8,
    gap: 6,
    borderWidth: 1,
  },
  polaroidImg: { width: "100%", height: 112, borderRadius: 10 },
  polaroidCap: { fontSize: 13, fontWeight: "700" },
  sponsoredTag: {
    position: "absolute",
    top: 12,
    right: 12,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  sponsoredTagText: { fontSize: 10, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(23,20,18,0.65)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    maxHeight: "75%",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalContent: { padding: 20, gap: 12 },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalEyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: { fontSize: 20, fontWeight: "700" },
  modalPhoto: { width: "100%", height: 190, borderRadius: 14 },
  modalTitle: { fontSize: 22, fontWeight: "800" },
  modalShort: { fontSize: 14, fontWeight: "600" },
  modalDesc: { fontSize: 14, lineHeight: 21 },
  memberBox: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 6 },
  memberBoxTitle: { fontSize: 13, fontWeight: "700" },
  memberRowText: { fontSize: 13 },
  upgradeLink: { fontSize: 13, fontWeight: "700" },
  quotaWarn: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  quotaWarnText: { fontSize: 13 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 4 },
  btnSecondary: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  btnSecondaryText: { fontWeight: "700", fontSize: 13 },
  btnPrimary: {
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  btnPrimaryText: { fontWeight: "700", fontSize: 13 },
});
