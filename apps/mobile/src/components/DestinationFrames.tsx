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
import type { HeroNavigateAction, HeroUserState } from "@/hero-journey/main";
import { apiBaseUrl } from "@/services/api";
import {
  buildFallbackHeroDestinations,
  buildHeroActionRoute,
  loadSyncedHeroDestinations,
  readActiveHeroStage,
  readCachedHeroDestinationsSync,
  resolveHeroDeepLink,
  saveActiveHeroStage,
  type HeroDestination,
  type HeroDishItem,
  type HeroLandmarkItem,
} from "@/services/hero-sync";

type NativeSelection =
  | { kind: "landmark"; item: HeroLandmarkItem }
  | { kind: "dish"; item: HeroDishItem }
  | null;

export interface DestinationFramesProps extends PropsWithChildren {
  mode?: "hero" | "page";
  destination?: HeroDestination | null;
  destinations?: HeroDestination[];
  initialSpot?: string;
  userState?: HeroUserState;
  forceFlat?: boolean;
  onSponsoredImpression?: (campaignId: string) => void;
  onNavigate?: (action: HeroNavigateAction) => void;
}

const PALETTE = {
  bg: "#FBF5E8",
  surface: "#FFFDF8",
  surfaceAlt: "#F3E9D6",
  border: "#D8C5A5",
  ink: "#2B2118",
  inkMuted: "#6E5D4F",
  accent: "#C8643C",
  onAccent: "#FFFDF8",
  overlay: "rgba(20, 14, 10, 0.52)",
};

export function DestinationFrames({
  mode = "hero",
  destination = null,
  destinations: providedDestinations,
  initialSpot,
  userState,
  onNavigate: customOnNavigate,
  children,
}: DestinationFramesProps) {
  const isHero = mode === "hero";
  const { user } = useAuth();
  const searchParams = useLocalSearchParams<{ dest?: string; spot?: string }>();
  const discountPercent = userState?.discountPercent || 0;

  const [destinations, setDestinations] = useState<HeroDestination[]>(() => {
    if (destination) return [destination];
    if (providedDestinations?.length) return providedDestinations;
    return (
      readCachedHeroDestinationsSync({ discountPercent }) ||
      buildFallbackHeroDestinations(discountPercent)
    );
  });
  const [stageIndex, setStageIndex] = useState(0);
  const [selected, setSelected] = useState<NativeSelection>(null);

  const effectiveDestinations = destination ? [destination] : destinations;
  const effectiveStageIndex = destination
    ? 0
    : Math.max(0, Math.min(effectiveDestinations.length - 1, stageIndex));
  const activeDest = effectiveDestinations[effectiveStageIndex] || effectiveDestinations[0];

  useEffect(() => {
    if (destination) {
      const deepLink = resolveHeroDeepLink(
        initialSpot || searchParams.spot
          ? { dest: destination.slug, spot: initialSpot || searchParams.spot }
          : null,
        [destination],
      );
      if (deepLink && typeof deepLink.itemIndex === "number") {
        const timer = setTimeout(() => {
          if (deepLink.kind === "dish" && destination.dishes[deepLink.itemIndex!]) {
            setSelected({ kind: "dish", item: destination.dishes[deepLink.itemIndex!] });
          } else if (destination.landmarks[deepLink.itemIndex!]) {
            setSelected({ kind: "landmark", item: destination.landmarks[deepLink.itemIndex!] });
          }
        }, 0);
        return () => clearTimeout(timer);
      }
      return;
    }

    if (providedDestinations?.length) return;

    let cancelled = false;
    void loadSyncedHeroDestinations({
      apiBase: apiBaseUrl(),
      discountPercent,
    }).then(({ destinations: loaded }) => {
      if (cancelled || !loaded.length) return;
      setDestinations(loaded);
      const deepLink = resolveHeroDeepLink(
        searchParams.dest || searchParams.spot
          ? { dest: searchParams.dest, spot: searchParams.spot }
          : null,
        loaded,
      );
      if (deepLink) {
        setStageIndex(deepLink.destIndex);
        const target = loaded[deepLink.destIndex];
        if (target && typeof deepLink.itemIndex === "number") {
          if (deepLink.kind === "dish" && target.dishes[deepLink.itemIndex]) {
            setSelected({ kind: "dish", item: target.dishes[deepLink.itemIndex] });
          } else if (target.landmarks[deepLink.itemIndex]) {
            setSelected({ kind: "landmark", item: target.landmarks[deepLink.itemIndex] });
          }
        }
      } else {
        setStageIndex(readActiveHeroStage(loaded));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    destination,
    providedDestinations,
    discountPercent,
    initialSpot,
    searchParams.dest,
    searchParams.spot,
  ]);

  const handleAction = (action: HeroNavigateAction) => {
    setSelected(null);
    if (customOnNavigate) {
      customOnNavigate(action);
      return;
    }
    const route = buildHeroActionRoute(action);
    if (route.externalUrl) {
      void Linking.openURL(route.externalUrl);
      return;
    }
    router.push({
      pathname: route.pathname,
      ...(route.params ? { params: route.params } : {}),
    } as unknown as Href);
  };

  if (!activeDest) return <>{children}</>;

  const accentColor = activeDest.accent || PALETTE.accent;
  const greetingName = userState?.userName || user?.name || null;

  return (
    <View style={styles.root} testID={`destination-frames-${mode}`}>
      <View style={[styles.banner, !isHero && styles.bannerPage]}>
        {activeDest.bg ? (
          <Image
            source={{ uri: activeDest.bg }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : null}
        <View style={styles.scrim} />

        <View style={styles.headerBlock}>
          {isHero && greetingName ? (
            <Text style={styles.greeting}>Xin chào {greetingName}</Text>
          ) : null}
          <Text style={styles.kicker}>{activeDest.region || activeDest.province}</Text>
          <Text style={styles.title}>{activeDest.key}</Text>
          <Text style={styles.sub}>{activeDest.line}</Text>

          {isHero && effectiveDestinations.length > 1 ? (
            <View style={styles.stageRow}>
              {effectiveDestinations.map((item, idx) => {
                const active = idx === effectiveStageIndex;
                return (
                  <Pressable
                    key={item.slug}
                    onPress={() => {
                      setStageIndex(idx);
                      setSelected(null);
                      saveActiveHeroStage(item.slug);
                    }}
                    style={[
                      styles.stagePill,
                      active && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}
                  >
                    <Text style={styles.stagePillText}>{item.key}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.railsWrap}>
        <Text style={styles.railLabel}>Thắng cảnh · {activeDest.key}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.railRow}>
          {activeDest.landmarks.map((item, idx) => {
            const isSelected = selected?.kind === "landmark" && selected.item.id === item.id;
            return (
              <Pressable
                key={item.id || `lm-${idx}`}
                testID={`frame-landmark-${idx}`}
                onPress={() => setSelected(isSelected ? null : { kind: "landmark", item })}
                style={[styles.card, isSelected && { borderColor: accentColor, borderWidth: 2 }]}
              >
                {item.img ? (
                  <Image source={{ uri: item.img }} style={styles.cardImg} contentFit="cover" />
                ) : (
                  <View style={[styles.cardImg, styles.cardPlaceholder]}>
                    <Text style={styles.placeholderText}>Đang cập nhật ảnh</Text>
                  </View>
                )}
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.railLabel}>Ẩm thực địa phương · {activeDest.key}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.railRow}>
          {activeDest.dishes.map((item, idx) => {
            const isSelected = selected?.kind === "dish" && selected.item.id === item.id;
            return (
              <Pressable
                key={item.id || `dish-${idx}`}
                testID={`frame-dish-${idx}`}
                onPress={() => setSelected(isSelected ? null : { kind: "dish", item })}
                style={[styles.card, isSelected && { borderColor: accentColor, borderWidth: 2 }]}
              >
                {item.img ? (
                  <Image source={{ uri: item.img }} style={styles.cardImg} contentFit="cover" />
                ) : (
                  <View style={[styles.cardImg, styles.cardPlaceholder]}>
                    <Text style={styles.placeholderText}>Đang cập nhật ảnh</Text>
                  </View>
                )}
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard} testID="destination-frames-detail-card">
            <Text style={[styles.modalKicker, { color: accentColor }]}>
              {selected?.kind === "dish" ? "Ẩm thực" : "Thắng cảnh"} · {activeDest.key}
            </Text>
            <Text style={styles.modalTitle}>{selected?.item.name}</Text>
            <Text style={styles.modalBody}>{selected?.item.short || selected?.item.desc}</Text>

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.actionBtn, { backgroundColor: accentColor }]}
                onPress={() =>
                  selected &&
                  handleAction({
                    type: "map",
                    dest: activeDest.slug,
                    destName: activeDest.key,
                    province: activeDest.province,
                    itemName: selected.item.name,
                    placeId: selected.kind === "landmark" ? selected.item.placeId : undefined,
                    latitude: selected.kind === "landmark" ? selected.item.latitude ?? null : null,
                    longitude: selected.kind === "landmark" ? selected.item.longitude ?? null : null,
                    mapUrl: selected.item.mapUrl,
                  })
                }
              >
                <Text style={styles.actionPrimaryText}>Xem trên bản đồ</Text>
              </Pressable>
              <Pressable style={styles.closeBtn} onPress={() => setSelected(null)}>
                <Text style={styles.closeBtnText}>Đóng</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    backgroundColor: PALETTE.bg,
  },
  banner: {
    minHeight: 340,
    justifyContent: "flex-end",
    overflow: "hidden",
    backgroundColor: "#231B15",
  },
  bannerPage: {
    minHeight: 240,
    borderRadius: 18,
  },
  scrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: PALETTE.overlay,
  },
  headerBlock: {
    padding: 20,
    gap: 6,
  },
  greeting: {
    color: "#F8DFB4",
    fontSize: 12,
    fontWeight: "600",
  },
  kicker: {
    color: "#F8DFB4",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    color: PALETTE.onAccent,
    fontSize: 32,
    fontWeight: "700",
  },
  sub: {
    color: "rgba(255,251,242,0.9)",
    fontSize: 14,
    lineHeight: 20,
  },
  stageRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  stagePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,251,242,0.4)",
    backgroundColor: "rgba(20,14,10,0.45)",
  },
  stagePillText: {
    color: PALETTE.onAccent,
    fontSize: 12,
    fontWeight: "600",
  },
  railsWrap: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  railLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: PALETTE.ink,
  },
  railRow: {
    gap: 12,
    paddingBottom: 6,
  },
  card: {
    width: 152,
    padding: 8,
    borderRadius: 12,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    gap: 8,
  },
  cardImg: {
    width: "100%",
    height: 104,
    borderRadius: 8,
    backgroundColor: PALETTE.surfaceAlt,
  },
  cardPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontSize: 11,
    color: PALETTE.inkMuted,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: PALETTE.ink,
    textAlign: "center",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: PALETTE.overlay,
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    borderRadius: 16,
    padding: 20,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    gap: 10,
  },
  modalKicker: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: PALETTE.ink,
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20,
    color: PALETTE.inkMuted,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  actionPrimaryText: {
    color: PALETTE.onAccent,
    fontSize: 13,
    fontWeight: "700",
  },
  closeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: "center",
  },
  closeBtnText: {
    color: PALETTE.ink,
    fontSize: 13,
    fontWeight: "600",
  },
});
