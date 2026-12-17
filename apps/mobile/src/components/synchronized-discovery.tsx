import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { Image } from "expo-image";
import { nativeImageSource } from "@/services/native-image";
import { Link, router, type Href } from "expo-router";
import { useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { MapsLink } from "@/components/maps-link";
import { RadialWipeStage } from "@/components/radial-wipe-stage";
import { useHydrated } from "@/hooks/use-hydrated";
import { computeRadialWipeOrigin } from "@/services/hoa-banner-motion";
import type { Place } from "@/services/types";
import {
  DESTINATION_WORLDS,
  getDestinationWorldById,
  matchPlaceForDestinationWorld,
} from "@/services/vietnam-destination-worlds";

export interface SynchronizedDiscoveryProps {
  selectedWorldId: string;
  onSelectWorld: (worldId: string) => void;
  places?: Place[] | null;
}

export function SynchronizedDiscoverySection({
  selectedWorldId,
  onSelectWorld,
  places,
}: SynchronizedDiscoveryProps) {
  const hydrated = useHydrated();
  const { width } = useWindowDimensions();
  const compact = !hydrated || width < 940;
  const phone = !hydrated || width < 600;

  const world = getDestinationWorldById(selectedWorldId);
  const matchedPlace = matchPlaceForDestinationWorld(world, places);

  const [selectedDishId, setSelectedDishId] = useState<string>(
    world.dishes[0]?.id ?? "",
  );
  const [selectedCultureId, setSelectedCultureId] = useState<string>(
    world.cultureItems[0]?.id ?? "",
  );
  const [dishWipeOrigin, setDishWipeOrigin] = useState({ x: 50, y: 50 });
  const [cultureWipeOrigin, setCultureWipeOrigin] = useState({ x: 50, y: 50 });

  const dishStageRef = useRef<any>(null);
  const cultureStageRef = useRef<any>(null);

  const activeDish =
    world.dishes.find((dish) => dish.id === selectedDishId) ?? world.dishes[0];
  const activeCulture =
    world.cultureItems.find((item) => item.id === selectedCultureId) ??
    world.cultureItems[0];

  const openAiPrompt = (prompt: string) => {
    router.push({
      pathname: "/ai-chat",
      params: { prompt },
    } as unknown as Href);
  };

  const handleSelectDish = (dishId: string, e: any) => {
    if (Platform.OS === "web") {
      const rect = dishStageRef.current?.getBoundingClientRect?.();
      const cx = e?.nativeEvent?.clientX ?? e?.clientX ?? null;
      const cy = e?.nativeEvent?.clientY ?? e?.clientY ?? null;
      if (rect) {
        const origin = computeRadialWipeOrigin(
          cx,
          cy,
          rect.left,
          rect.top,
          rect.width,
          rect.height,
        );
        setDishWipeOrigin({ x: origin.oxPct, y: origin.oyPct });
      } else {
        setDishWipeOrigin({ x: 50, y: 82 });
      }
    } else {
      setDishWipeOrigin({ x: 50, y: 82 });
    }
    setSelectedDishId(dishId);
  };

  const handleSelectCulture = (cultureId: string, e: any) => {
    if (Platform.OS === "web") {
      const rect = cultureStageRef.current?.getBoundingClientRect?.();
      const cx = e?.nativeEvent?.clientX ?? e?.clientX ?? null;
      const cy = e?.nativeEvent?.clientY ?? e?.clientY ?? null;
      if (rect) {
        const origin = computeRadialWipeOrigin(
          cx,
          cy,
          rect.left,
          rect.top,
          rect.width,
          rect.height,
        );
        setCultureWipeOrigin({ x: origin.oxPct, y: origin.oyPct });
      } else {
        setCultureWipeOrigin({ x: 50, y: 82 });
      }
    } else {
      setCultureWipeOrigin({ x: 50, y: 82 });
    }
    setSelectedCultureId(cultureId);
  };

  return (
    <View style={[styles.sectionShell, compact && styles.sectionShellCompact]}>
      {/* Header & Synchronized 10-Destination Switcher Rail */}
      <View style={styles.headerBlock}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.overline}>
              01 · ĐIỂM ĐẾN · ẨM THỰC · VĂN HÓA BẢN ĐỊA
            </Text>
            <Text style={[styles.sectionTitle, phone && styles.sectionTitlePhone]}>
              Mỗi vùng đất là một câu chuyện sống động
            </Text>
          </View>
          <View style={styles.regionPill}>
            <View
              style={[
                styles.regionDot,
                { backgroundColor: world.accentColor },
              ]}
            />
            <Text style={styles.regionPillText}>
              {world.regionLabel} · {world.coordinatesLabel}
            </Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.destRail}
          style={
            Platform.OS === "web"
              ? ({ touchAction: "pan-x pan-y" } as any)
              : undefined
          }
        >
          {DESTINATION_WORLDS.map((item) => {
            const active = item.id === world.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Khám phá vùng đất ${item.name}`}
                onPress={() => onSelectWorld(item.id)}
                style={[
                  styles.destPill,
                  active && styles.destPillActive,
                ]}
                {...(Platform.OS === "web"
                  ? ({ dataSet: { syncDestPill: item.id } } as object)
                  : {})}
              >
                <Text
                  style={[
                    styles.destPillText,
                    active && styles.destPillTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Asymmetric Two-Column Editorial Canvas */}
      <View style={[styles.columns, compact && styles.columnsCompact]}>
        {/* LEFT COLUMN (~54%): Destination Dossier + Synchronized Cuisine */}
        <View style={[styles.leftCol, compact && styles.colFull]}>
          {/* Destination Story Dossier Card */}
          <View style={styles.dossierCard}>
            <View style={[styles.dossierTop, phone && styles.dossierTopPhone]}>
              <View style={[styles.dossierThumb, phone && styles.dossierThumbPhone]}>
                <Image
                  source={nativeImageSource(world.heroMobileUrl) ?? { uri: "" }}
                  contentFit="cover"
                  transition={220}
                  style={StyleSheet.absoluteFill}
                />
              </View>
              <View style={styles.dossierMeta}>
                <Text style={styles.dossierSub}>
                  {world.province.toUpperCase()} · {world.englishSubtitle}
                </Text>
                <Text style={styles.dossierTitle}>{world.name}</Text>
                <Text style={styles.dossierStory}>{world.story}</Text>
              </View>
            </View>

            <View style={styles.dossierActions}>
              <MapsLink destination={world.mapsDestination} />
              <Pressable
                accessibilityRole="button"
                onPress={() => openAiPrompt(world.aiItineraryPrompt)}
                style={styles.aiButton}
              >
                <Ionicons name="sparkles-outline" size={16} color="#ffffff" />
                <Text style={styles.aiButtonText}>
                  Lên lịch trình AI {world.name}
                </Text>
              </Pressable>
              {matchedPlace && (
                <Link
                  href={{
                    pathname: "/destination/[id]",
                    params: { id: matchedPlace.id },
                  }}
                  asChild
                >
                  <Pressable accessibilityRole="link" style={styles.detailButton}>
                    <Text style={styles.detailButtonText}>
                      Xem hồ sơ điểm đến →
                    </Text>
                  </Pressable>
                </Link>
              )}
            </View>
          </View>

          {/* Interactive Local Cuisine Showcase */}
          {activeDish && (
            <View
              style={styles.panelCard}
              {...(Platform.OS === "web"
                ? ({ dataSet: { cuisinePanel: world.id } } as object)
                : {})}
            >
              <View style={styles.panelHeaderRow}>
                <View style={styles.panelLabelRow}>
                  <Ionicons name="restaurant-outline" size={16} color="#087fba" />
                  <Text style={styles.panelOverline}>
                    ẨM THỰC ĐỊA PHƯƠNG · {world.name.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.panelCountText}>
                  {world.dishes.length} đặc sản tiêu biểu
                </Text>
              </View>

              <View ref={dishStageRef} style={styles.mediaFrame43}>
                <RadialWipeStage
                  activeKey={activeDish.id}
                  source={nativeImageSource(activeDish.imageUrl) ?? { uri: "" }}
                  accentColor={world.accentColor}
                  originPct={dishWipeOrigin}
                  style={StyleSheet.absoluteFill}
                />
              </View>

              <View
                style={styles.storyBody}
                {...(Platform.OS === "web"
                  ? ({ dataSet: { activeDish: activeDish.id } } as object)
                  : {})}
              >
                <View style={styles.titleLine}>
                  <Text style={styles.itemTitle}>{activeDish.name}</Text>
                  <View style={styles.locationChip}>
                    <Ionicons name="location-outline" size={13} color="#075782" />
                    <Text style={styles.locationChipText}>
                      {activeDish.locationLabel}
                    </Text>
                  </View>
                </View>

                <Text style={styles.itemTagline}>{activeDish.tagline}</Text>
                <Text style={styles.itemParagraph}>{activeDish.description}</Text>

                {/* Ingredients */}
                <View style={styles.metaSection}>
                  <Text style={styles.metaHeading}>NGUYÊN LIỆU ĐẶC TRƯNG</Text>
                  <View style={styles.tagWrap}>
                    {activeDish.ingredients.map((ing) => (
                      <View key={ing} style={styles.hairlineTag}>
                        <Text style={styles.hairlineTagText}>{ing}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Flavor + Local Story + Cultural Significance */}
                <View style={styles.detailGrid}>
                  <View style={styles.detailBox}>
                    <Text style={styles.metaHeading}>HƯƠNG VỊ</Text>
                    <Text style={styles.detailCopy}>
                      {activeDish.flavorCharacteristics}
                    </Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.metaHeading}>CÂU CHUYỆN BẢN ĐỊA</Text>
                    <Text style={styles.detailCopy}>{activeDish.localStory}</Text>
                  </View>
                </View>

                <View style={styles.significanceBox}>
                  <Text style={styles.metaHeading}>Ý NGHĨA VĂN HÓA</Text>
                  <Text style={styles.detailCopy}>
                    {activeDish.culturalSignificance}
                  </Text>
                </View>

                <View style={styles.itemFooterRow}>
                  <MapsLink destination={activeDish.mapsQuery} />
                </View>
                <Text style={styles.credit}>
                  Ảnh: {activeDish.attribution} · {activeDish.license}
                </Text>
              </View>

              {/* Dish Selector Cards (stable DOM across SSR & hydration) */}
              <View style={styles.selectorDivider}>
                <Text style={styles.metaHeading}>
                  CHỌN MÓN ĂN ĐỂ KHÁM PHÁ ({world.dishes.length})
                </Text>
                <View style={styles.optionGrid}>
                  {world.dishes.map((dish) => {
                    const active = dish.id === activeDish.id;
                    return (
                      <Pressable
                        key={dish.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`Chọn món ${dish.name}`}
                        onPress={(e) => handleSelectDish(dish.id, e)}
                        style={[
                          styles.optionCardGrid,
                          phone && styles.optionCardPhone,
                          active && styles.optionCardActive,
                        ]}
                        {...(Platform.OS === "web"
                          ? ({ dataSet: { dishOption: dish.id } } as object)
                          : {})}
                      >
                        <View style={styles.optionThumb}>
                          <Image
                            source={nativeImageSource(dish.imageUrl) ?? { uri: "" }}
                            contentFit="cover"
                            style={StyleSheet.absoluteFill}
                          />
                        </View>
                        <View style={styles.optionTextWrap}>
                          <Text
                            style={[
                              styles.optionTitle,
                              active && styles.optionTitleActive,
                            ]}
                            numberOfLines={1}
                          >
                            {dish.name}
                          </Text>
                          <Text style={styles.optionSub} numberOfLines={1}>
                            {dish.tagline}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          )}
        </View>

        {/* RIGHT COLUMN (~46%): Traditional Clothing, Monuments & Cultural Heritage */}
        {activeCulture && (
          <View
            style={[styles.rightCol, compact && styles.colFull]}
            {...(Platform.OS === "web"
              ? ({ dataSet: { culturePanel: world.id } } as object)
              : {})}
          >
            <View style={styles.panelCard}>
              <View style={styles.panelHeaderRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>
                    {activeCulture.category}
                  </Text>
                </View>
                <Text style={styles.associatedText} numberOfLines={1}>
                  {activeCulture.associatedDestination}
                </Text>
              </View>

              <View ref={cultureStageRef} style={styles.mediaFrame43}>
                <RadialWipeStage
                  activeKey={activeCulture.id}
                  source={nativeImageSource(activeCulture.imageUrl) ?? { uri: "" }}
                  accentColor={world.accentColor}
                  originPct={cultureWipeOrigin}
                  style={StyleSheet.absoluteFill}
                />
              </View>

              <View
                style={styles.storyBody}
                {...(Platform.OS === "web"
                  ? ({ dataSet: { activeCulture: activeCulture.id } } as object)
                  : {})}
              >
                <Text style={styles.panelOverline}>
                  TRANG PHỤC · DI TÍCH & DI SẢN BẢN ĐỊA
                </Text>
                <Text style={styles.itemTitle}>{activeCulture.title}</Text>
                <Text style={styles.itemParagraph}>
                  {activeCulture.description}
                </Text>

                <View style={styles.significanceBox}>
                  <Text style={styles.metaHeading}>
                    GIÁ TRỊ & Ý NGHĨA DI SẢN
                  </Text>
                  <Text style={styles.detailCopy}>
                    {activeCulture.culturalSignificance}
                  </Text>
                </View>

                <View style={styles.itemFooterRow}>
                  <MapsLink destination={activeCulture.mapsQuery} />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      openAiPrompt(
                        `Kể chi tiết lịch sử, giá trị văn hóa và gợi ý tham quan ${activeCulture.title} (${activeCulture.category}) gắn với ${activeCulture.associatedDestination}.`,
                      )
                    }
                    style={styles.outlineAiButton}
                  >
                    <Ionicons
                      name="sparkles-outline"
                      size={15}
                      color="#075782"
                    />
                    <Text style={styles.outlineAiButtonText}>
                      Hỏi AI về di sản này
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.credit}>
                  Ảnh: {activeCulture.attribution} · {activeCulture.license}
                </Text>
              </View>

              {/* Culture / Clothing / Monument Selector List (stable DOM across SSR & hydration) */}
              <View style={styles.selectorDivider}>
                <Text style={styles.metaHeading}>
                  DI SẢN & TRANG PHỤC TẠI {world.name.toUpperCase()} (
                  {world.cultureItems.length})
                </Text>

                <View style={styles.cultureList}>
                  {world.cultureItems.map((item) => {
                    const active = item.id === activeCulture.id;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`Chọn di sản ${item.title}`}
                        onPress={(e) => handleSelectCulture(item.id, e)}
                        style={[
                          styles.cultureListItem,
                          active && styles.optionCardActive,
                        ]}
                        {...(Platform.OS === "web"
                          ? ({ dataSet: { cultureOption: item.id } } as object)
                          : {})}
                      >
                        <View style={styles.optionThumb}>
                          <Image
                            source={nativeImageSource(item.imageUrl) ?? { uri: "" }}
                            contentFit="cover"
                            style={StyleSheet.absoluteFill}
                          />
                        </View>
                        <View style={styles.optionTextWrap}>
                          <Text style={styles.cultureOptionCategory} numberOfLines={1}>
                            {item.category} · {item.associatedDestination}
                          </Text>
                          <Text
                            style={[
                              styles.optionTitle,
                              active && styles.optionTitleActive,
                            ]}
                            numberOfLines={1}
                          >
                            {item.title}
                          </Text>
                          <Text style={styles.optionSub} numberOfLines={1}>
                            {item.description}
                          </Text>
                        </View>
                        <Ionicons
                          name={active ? "checkmark-circle" : "chevron-forward"}
                          size={18}
                          color={active ? "#087fba" : "#94a3b8"}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionShell: {
    marginTop: 48,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#dde7f0",
    padding: 32,
    gap: 28,
  },
  sectionShellCompact: {
    marginTop: 32,
    padding: 16,
    borderRadius: 14,
    gap: 20,
  },
  headerBlock: {
    gap: 16,
  },
  headerTopRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 220,
    gap: 8,
  },
  overline: {
    color: "#087fba",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  sectionTitle: {
    color: "#103c5b",
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  sectionTitlePhone: {
    fontSize: 24,
    lineHeight: 31,
  },
  regionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  regionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  regionPillText: {
    color: "#075782",
    fontSize: 12,
    fontWeight: "700",
  },
  destRail: {
    gap: 8,
    paddingVertical: 4,
  },
  destPill: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  destPillActive: {
    backgroundColor: "#103c5b",
    borderColor: "#103c5b",
  },
  destPillText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "700",
  },
  destPillTextActive: {
    color: "#ffffff",
  },
  columns: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
  },
  columnsCompact: {
    flexDirection: "column",
    gap: 20,
  },
  leftCol: {
    flex: 54,
    minWidth: 0,
    gap: 20,
  },
  rightCol: {
    flex: 46,
    minWidth: 0,
  },
  colFull: {
    flex: 0,
    width: "100%",
  },
  dossierCard: {
    backgroundColor: "#f7fafc",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dde7f0",
    padding: 20,
    gap: 16,
  },
  dossierTop: {
    flexDirection: "row",
    gap: 16,
    alignItems: "flex-start",
  },
  dossierTopPhone: {
    flexDirection: "column",
  },
  dossierThumb: {
    width: 144,
    height: 112,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#dbe7f0",
  },
  dossierThumbPhone: {
    width: "100%",
    height: 170,
  },
  dossierMeta: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  dossierSub: {
    color: "#087fba",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  dossierTitle: {
    color: "#103c5b",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  dossierStory: {
    color: "#334155",
    fontSize: 14,
    lineHeight: 22,
  },
  dossierActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  aiButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#087fba",
  },
  aiButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  detailButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  detailButtonText: {
    color: "#075782",
    fontSize: 13,
    fontWeight: "700",
  },
  panelCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dde7f0",
    padding: 20,
    gap: 18,
  },
  panelHeaderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  panelLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  panelOverline: {
    color: "#087fba",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  panelCountText: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "600",
  },
  categoryBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#e2f3fc",
    borderWidth: 1,
    borderColor: "#bae0f5",
  },
  categoryBadgeText: {
    color: "#075782",
    fontSize: 11,
    fontWeight: "800",
  },
  associatedText: {
    color: "#52667a",
    fontSize: 12,
    fontWeight: "600",
    flexShrink: 1,
  },
  mediaFrame43: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#e2edf5",
    position: "relative",
  },
  storyBody: {
    gap: 12,
  },
  titleLine: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  itemTitle: {
    color: "#103c5b",
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  locationChipText: {
    color: "#075782",
    fontSize: 12,
    fontWeight: "600",
  },
  itemTagline: {
    color: "#075782",
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 22,
  },
  itemParagraph: {
    color: "#334155",
    fontSize: 14,
    lineHeight: 22,
  },
  metaSection: {
    gap: 8,
  },
  metaHeading: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  tagWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  hairlineTag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  hairlineTagText: {
    color: "#103c5b",
    fontSize: 12,
    fontWeight: "600",
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  detailBox: {
    flex: 1,
    minWidth: 200,
    backgroundColor: "#f7fafc",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e6eef5",
    padding: 12,
    gap: 5,
  },
  significanceBox: {
    backgroundColor: "#f3f9fd",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d6eaf7",
    padding: 12,
    gap: 5,
  },
  detailCopy: {
    color: "#334155",
    fontSize: 13,
    lineHeight: 20,
  },
  itemFooterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
  outlineAiButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#bae0f5",
  },
  outlineAiButtonText: {
    color: "#075782",
    fontSize: 13,
    fontWeight: "700",
  },
  credit: {
    color: "#64748b",
    fontSize: 11,
  },
  selectorDivider: {
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#edf3f8",
  },
  horizontalOptionRail: {
    gap: 10,
    paddingVertical: 2,
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionCardCompact: {
    width: 220,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 9,
    borderRadius: 12,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  optionCardGrid: {
    flex: 1,
    minWidth: 185,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  optionCardPhone: {
    minWidth: "100%",
  },
  optionCardActive: {
    backgroundColor: "#f0f8fd",
    borderColor: "#087fba",
  },
  optionThumb: {
    width: 50,
    height: 50,
    borderRadius: 9,
    overflow: "hidden",
    backgroundColor: "#dbe7f0",
  },
  optionTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  optionTitle: {
    color: "#103c5b",
    fontSize: 13,
    fontWeight: "700",
  },
  optionTitleActive: {
    color: "#087fba",
  },
  optionSub: {
    color: "#64748b",
    fontSize: 11,
  },
  cultureList: {
    gap: 10,
  },
  cultureListItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#f7fafc",
    borderWidth: 1,
    borderColor: "#dde7f0",
  },
  cultureOptionCategory: {
    color: "#087fba",
    fontSize: 10,
    fontWeight: "800",
  },
});
