import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { router, type Href } from "expo-router";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { MapsLink } from "@/components/maps-link";
import { MotionEntry } from "@/components/motion-entry";
import { useHydrated } from "@/hooks/use-hydrated";
import { SAMPLE_JOURNEY_PLANS } from "@/services/vietnam-culture-food";

const webTransition = (value: string) =>
  Platform.OS === "web" ? ({ transition: value } as any) : undefined;

export function TasteAndCultureSections() {
  const hydrated = useHydrated();
  const { width } = useWindowDimensions();
  const compact = !hydrated || width < 820;

  const [planId, setPlanId] = useState(SAMPLE_JOURNEY_PLANS[0].id);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);

  const plan =
    SAMPLE_JOURNEY_PLANS.find((p) => p.id === planId) ||
    SAMPLE_JOURNEY_PLANS[0];

  const openAiItinerary = (prompt: string) => {
    router.push({
      pathname: "/ai-chat",
      params: { prompt },
    } as unknown as Href);
  };

  return (
    <View style={styles.root}>
      <MotionEntry section="plan-your-journey">
        <View style={[styles.editorialSection, compact && styles.editorialSectionCompact]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.eyebrow}>05 · PLAN YOUR JOURNEY</Text>
            <Text style={[styles.displayTitle, compact && styles.displayTitleCompact]}>
              Lịch trình kết hợp Cảnh đẹp & Ẩm thực
            </Text>
            <Text style={styles.lead}>
              Chọn khung giờ trong ngày để xem gợi ý trải nghiệm và mở trực tiếp Trợ lý Lập lịch trình AI của TravelAI.
            </Text>
          </View>

          <View style={styles.planTabs}>
            {SAMPLE_JOURNEY_PLANS.map((item) => {
              const active = item.id === plan.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setPlanId(item.id);
                    setActiveSlotIdx(0);
                  }}
                  style={[
                    styles.regionTab,
                    active && styles.regionTabActive,
                    webTransition("border-color 240ms ease"),
                  ]}
                >
                  <Text
                    style={[
                      styles.regionTabText,
                      active && styles.regionTabTextActive,
                    ]}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.planCard}>
            <View style={[styles.planHeader, !compact && styles.planHeaderWide]}>
              <View style={styles.planMeta}>
                <Text style={styles.dishRegionLabel}>
                  {plan.region} · {plan.duration}
                </Text>
                <Text style={styles.planTitle}>{plan.title}</Text>
                <Text style={styles.lead}>{plan.summary}</Text>
              </View>
              <View style={styles.bannerActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openAiItinerary(plan.aiPrompt)}
                  style={[
                    styles.editorialAiBtn,
                    webTransition("background-color 220ms ease"),
                  ]}
                >
                  <Ionicons name="sparkles" size={16} color="#ffffff" />
                  <Text style={styles.editorialAiBtnText}>
                    Tùy chỉnh với Lập lịch trình AI
                  </Text>
                </Pressable>
                <MapsLink destination={plan.mapsDestination} />
              </View>
            </View>

            <View style={styles.timelineGrid}>
              {plan.slots.map((slot, idx) => {
                const active = activeSlotIdx === idx;
                return (
                  <View
                    key={`${plan.id}-${slot.timeOfDay}`}
                    style={[styles.slotWrap, compact && styles.slotCardCompact]}
                  >
                    <View
                      {...(Platform.OS === "web"
                        ? ({
                            dataSet: {
                              journeySlot: String(idx),
                              active: String(active),
                            },
                          } as object)
                        : {})}
                      style={[
                        styles.slotCard,
                        active && styles.slotCardActive,
                        webTransition("border-color 240ms ease, background-color 240ms ease"),
                      ]}
                    >
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => setActiveSlotIdx(idx)}
                        style={styles.slotPressable}
                      >
                        <View style={styles.slotTopRow}>
                          <Text
                            style={[
                              styles.slotTime,
                              active && styles.slotTimeActive,
                            ]}
                          >
                            {slot.timeOfDay}
                          </Text>
                          <Ionicons
                            name={active ? "checkmark-circle" : "ellipse-outline"}
                            size={17}
                            color={active ? "#087fba" : "#cbd5e1"}
                          />
                        </View>
                        <Text style={styles.slotTitle}>{slot.title}</Text>
                        {slot.activities.map((act) => (
                          <Text key={act} style={styles.slotActivity}>
                            • {act}
                          </Text>
                        ))}
                        <View style={styles.slotDish}>
                          <Ionicons
                            name="restaurant-outline"
                            size={13}
                            color="#087fba"
                          />
                          <Text style={styles.slotDishText}>
                            {slot.dishHighlight}
                          </Text>
                        </View>
                      </Pressable>
                      {active && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            openAiItinerary(
                              `Lên gợi ý chi tiết cho ${slot.timeOfDay} (${slot.title}) trong hành trình ${plan.title} tại ${plan.region}, bao gồm trải nghiệm ${slot.activities.join(", ")} và thưởng thức ${slot.dishHighlight}.`,
                            )
                          }
                          style={styles.slotAiBtn}
                        >
                          <Ionicons
                            name="sparkles-outline"
                            size={14}
                            color="#075782"
                          />
                          <Text style={styles.slotAiBtnText}>
                            Hỏi AI khung giờ này ↗
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </MotionEntry>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { marginTop: 64, marginBottom: 24 },
  editorialSection: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#dde7f0",
    padding: 36,
    gap: 24,
  },
  editorialSectionCompact: { padding: 18, borderRadius: 14, gap: 18 },
  sectionHeader: { gap: 10, maxWidth: 740 },
  eyebrow: {
    color: "#087fba",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
  },
  displayTitle: {
    color: "#103c5b",
    fontSize: 34,
    lineHeight: 42,
    fontWeight: "800",
    letterSpacing: -0.9,
  },
  displayTitleCompact: { fontSize: 25, lineHeight: 32 },
  lead: { color: "#52667a", fontSize: 15, lineHeight: 24 },
  dishRegionLabel: {
    color: "#087fba",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  planTabs: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e6eef5",
  },
  regionTab: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 4,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  regionTabActive: { borderBottomColor: "#087fba" },
  regionTabText: { color: "#64748b", fontSize: 14, fontWeight: "600" },
  regionTabTextActive: { color: "#103c5b", fontWeight: "800" },
  planCard: {
    backgroundColor: "#f7fafc",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dde7f0",
    padding: 22,
    gap: 22,
  },
  planHeader: { gap: 16 },
  planHeaderWide: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 24,
  },
  planMeta: { flex: 1, minWidth: 0, gap: 6 },
  planTitle: {
    color: "#103c5b",
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  bannerActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
  },
  editorialAiBtn: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#087fba",
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  editorialAiBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  timelineGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  slotWrap: { width: "23%", minWidth: 220, flexGrow: 1 },
  slotCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#dde7f0",
    borderTopWidth: 3,
    borderTopColor: "#cbd5e1",
    padding: 18,
    gap: 8,
  },
  slotCardActive: {
    backgroundColor: "#f3f9fd",
    borderColor: "#bae0f5",
    borderTopColor: "#087fba",
  },
  slotCardCompact: { width: "100%", minWidth: 0 },
  slotPressable: { gap: 8 },
  slotTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  slotTime: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.1,
  },
  slotTimeActive: { color: "#087fba" },
  slotTitle: { color: "#103c5b", fontSize: 16, fontWeight: "800" },
  slotActivity: { color: "#475569", fontSize: 13, lineHeight: 20 },
  slotDish: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e8f0f6",
  },
  slotDishText: { color: "#075782", fontSize: 12, fontWeight: "700", flex: 1 },
  slotAiBtn: {
    marginTop: 8,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#bae0f5",
  },
  slotAiBtnText: { color: "#075782", fontSize: 12, fontWeight: "700" },
});
