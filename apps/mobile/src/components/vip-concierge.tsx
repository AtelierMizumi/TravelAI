import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Card,
  ErrorText,
  Field,
  money,
  ui,
  useAction,
} from "@/components/ui";
import { useMembership } from "@/context/membership";
import { useTheme } from "@/context/theme";
import { api } from "@/services/api";
import {
  getMonetizationAccents,
  getTierPalette,
  timelineCategoryVisual,
} from "@/services/monetization-helpers";
import type { VipItineraryDay, VipItineraryResponse, VipTimelineStop } from "@/services/types";

const POPULAR_PROVINCES = [
  "Đà Nẵng",
  "Hà Nội",
  "TP. Hồ Chí Minh",
  "Thừa Thiên Huế",
  "Quảng Ninh",
  "Lâm Đồng",
];

const STYLES = [
  { id: "LUXURY", label: "💎 Nghỉ dưỡng hạng sang" },
  { id: "CULTURE", label: "🏛️ Văn hóa & Di sản" },
  { id: "OPTIMAL", label: "⚡ Tối ưu thông minh" },
];

function fallbackStopsFromDay(day: VipItineraryDay, province: string): VipTimelineStop[] {
  if (day.timeline && day.timeline.length > 0) return day.timeline;
  return [
    { time: "08:00", category: "SIGHT", title: "Buổi sáng", subtitle: day.morning, placeLabel: province },
    { time: "14:00", category: "TOUR", title: "Buổi chiều", subtitle: day.afternoon, placeLabel: province },
    { time: "19:30", category: "NIGHT", title: "Buổi tối", subtitle: day.evening, placeLabel: province },
  ];
}

export function VipConcierge({ defaultProvince = "Đà Nẵng" }: { defaultProvince?: string }) {
  const { mode, tokens } = useTheme();
  const membership = useMembership();
  const palette = getTierPalette(membership.tier, mode);
  const accents = getMonetizationAccents(mode);
  const action = useAction();
  const [provinceState, setProvinceState] = useState<{ base: string; value: string } | null>(null);
  const province =
    provinceState && provinceState.base === defaultProvince ? provinceState.value : defaultProvince;
  const setProvince = (value: string) => setProvinceState({ base: defaultProvince, value });
  const [days, setDays] = useState(3);
  const [style, setStyle] = useState("LUXURY");
  // Plan is scoped to the province it was generated for; a province change hides it.
  const [planState, setPlanState] = useState<{
    base: string;
    plan: VipItineraryResponse;
    dayIndex: number;
  } | null>(null);
  const plan = planState && planState.base === defaultProvince ? planState.plan : null;
  const activeDayIndex = planState && planState.base === defaultProvince ? planState.dayIndex : 0;
  const setPlan = (next: VipItineraryResponse | null) =>
    setPlanState(next ? { base: defaultProvince, plan: next, dayIndex: 0 } : null);
  const setActiveDayIndex = (update: number | ((prev: number) => number)) =>
    setPlanState((prev) => {
      if (!prev || prev.base !== defaultProvince) return prev;
      const next = typeof update === "function" ? update(prev.dayIndex) : update;
      return { ...prev, dayIndex: next };
    });
  const [errorScope, setErrorScope] = useState<string>(defaultProvince);
  const mountedRef = useRef(true);
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      void Speech.stop();
    };
  }, []);

  if (!membership.isPremium) {
    const freeHero = getTierPalette("FREE", mode);
    const vipPalette = getTierPalette("VIP", mode);
    return (
      <View
        style={[
          styles.outerCard,
          {
            borderColor: vipPalette.cardBorder,
            backgroundColor: tokens.surface,
            borderRadius: tokens.radiusLg,
          },
        ]}
      >
        <View style={[styles.ribbonHeader, { backgroundColor: freeHero.heroBg }]}>
          <View style={styles.headerRow}>
            <View
              style={[
                styles.pillBadge,
                {
                  backgroundColor: vipPalette.ctaSecondaryBg,
                  borderColor: vipPalette.ctaSecondaryBorder,
                },
              ]}
            >
              <Text style={[styles.pillBadgeText, { color: vipPalette.ctaSecondaryText }]}>
                🔒 ĐẶC QUYỀN HỘI VIÊN
              </Text>
            </View>
            <Text style={[styles.tierHint, { color: freeHero.heroEyebrow }]}>
              Dành cho TravelAI Plus & Explorer VIP
            </Text>
          </View>
          <Text style={[styles.ribbonTitle, { color: freeHero.heroTitle }, displayFont]}>
            ✨ AI VIP Concierge — Lập Lịch Trình Theo Giờ & Dự Toán Tiết Kiệm
          </Text>
          <Text style={[styles.ribbonSub, { color: freeHero.heroBody }]}>
            Tài khoản Cơ Bản (Free) hiện đang khóa tính năng này. Nâng cấp để mở khóa trọn bộ trợ lý thiết kế chuyến đi hạng sang:
          </Text>
        </View>

        <View style={styles.bodyContent}>
          <View
            style={[
              styles.perkBox,
              {
                backgroundColor: tokens.surfaceAlt,
                borderColor: tokens.border,
                borderRadius: tokens.radiusMd,
              },
            ]}
          >
            <Text style={[styles.perkItem, { color: tokens.ink }]}>
              ✦ Thiết kế timeline chi tiết theo từng khung giờ (07:00, 08:00, 09:15... đến 21:00)
            </Text>
            <Text style={[styles.perkItem, { color: tokens.ink }]}>
              ✦ Tính toán trực tiếp ngân sách ưu đãi Hội viên (-5% đến -10%) cho chuyến đi
            </Text>
            <Text style={[styles.perkItem, { color: tokens.ink }]}>
              ✦ Nghe trợ lý giọng nói đọc thuyết minh toàn bộ lịch trình VIP bằng Tiếng Việt
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/subscriptions")}
            style={[
              styles.ctaButton,
              { backgroundColor: vipPalette.ctaBg, borderRadius: tokens.radiusMd },
            ]}
          >
            <Text style={[styles.ctaButtonText, { color: vipPalette.ctaText }]}>
              👑 Nâng cấp Hội viên VIP để mở khóa ngay →
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const currentDay = plan?.days[activeDayIndex] || plan?.days[0] || null;
  const stops = currentDay && plan ? fallbackStopsFromDay(currentDay, plan.province) : [];
  const accentLineColor = membership.isVip ? tokens.accentGold : tokens.accent;

  return (
    <View
      style={[
        styles.outerCard,
        {
          backgroundColor: palette.cardBg,
          borderColor: palette.cardBorder,
          borderRadius: tokens.radiusLg,
        },
      ]}
    >
      <View style={[styles.ribbonHeader, { backgroundColor: palette.heroBg }]}>
        <View style={styles.headerRow}>
          <View
            style={[
              styles.pillBadge,
              {
                backgroundColor: palette.ctaSecondaryBg,
                borderColor: palette.ctaSecondaryBorder,
              },
            ]}
          >
            <Text style={[styles.pillBadgeText, { color: palette.ctaSecondaryText }]}>
              {membership.badge} · ĐÃ MỞ KHÓA CONCIERGE
            </Text>
          </View>
          <View
            style={[
              styles.savingsPill,
              { backgroundColor: accents.savingsBg, borderColor: accents.savingsBorder },
            ]}
          >
            <Text style={[styles.savingsPillText, { color: accents.savingsText }]}>
              Ưu đãi -{membership.discountPercent}%
            </Text>
          </View>
        </View>
        <Text style={[styles.ribbonTitle, { color: palette.heroTitle }, displayFont]}>
          ✨ AI VIP Concierge — Thiết Kế Hành Trình Riêng Cho Bạn
        </Text>
        <Text style={[styles.ribbonSub, { color: palette.heroBody }]}>
          Chọn điểm đến, số ngày và phong cách trải nghiệm để API lập lịch trình chi tiết từng khung giờ kèm báo giá đặc quyền {membership.planName}.
        </Text>
      </View>

      <View style={styles.bodyContent}>
        <Text style={[styles.sectionLabel, { color: palette.headingText }]}>
          Chọn nhanh điểm đến nổi bật
        </Text>
        <View style={styles.chipRow}>
          {POPULAR_PROVINCES.map((p) => {
            const active = province === p;
            return (
              <Pressable
                key={p}
                accessibilityRole="button"
                onPress={() => setProvince(p)}
                style={[
                  styles.chip,
                  { backgroundColor: tokens.surface, borderColor: tokens.border },
                  active && { backgroundColor: palette.ctaBg, borderColor: palette.ctaBg },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: tokens.ink },
                    active && { color: palette.ctaText, fontWeight: "800" },
                  ]}
                >
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Field
          label="Tỉnh / Thành phố muốn đi"
          value={province}
          onChangeText={setProvince}
          placeholder="Nhập tên tỉnh/thành"
        />

        <Text style={[styles.sectionLabel, { color: palette.headingText }]}>
          Số ngày hành trình
        </Text>
        <View style={styles.chipRow}>
          {[2, 3, 4, 5].map((d) => {
            const active = days === d;
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                onPress={() => setDays(d)}
                style={[
                  styles.chip,
                  { backgroundColor: tokens.surface, borderColor: tokens.border },
                  active && { backgroundColor: palette.ctaBg, borderColor: palette.ctaBg },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: tokens.ink },
                    active && { color: palette.ctaText, fontWeight: "800" },
                  ]}
                >
                  {d} ngày {d - 1} đêm
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: palette.headingText }]}>
          Phong cách đặc quyền
        </Text>
        <View style={styles.chipRow}>
          {STYLES.map((s) => {
            const active = style === s.id;
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                onPress={() => setStyle(s.id)}
                style={[
                  styles.chip,
                  { backgroundColor: tokens.surface, borderColor: tokens.border },
                  active && { backgroundColor: palette.ctaBg, borderColor: palette.ctaBg },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: tokens.ink },
                    active && { color: palette.ctaText, fontWeight: "800" },
                  ]}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ErrorText message={errorScope === defaultProvince ? action.error : ""} />
        <Pressable
          accessibilityRole="button"
          disabled={action.busy || !province.trim()}
          onPress={() =>
            action.run(async () => {
              setErrorScope(defaultProvince);
              const res = await api<VipItineraryResponse>("/monetization/vip/itinerary", {
                method: "POST",
                body: { province: province.trim(), days, style },
              });
              setActiveDayIndex(0);
              setPlan(res);
            })
          }
          style={[
            styles.ctaButton,
            { backgroundColor: palette.ctaBg, borderRadius: tokens.radiusMd },
            action.busy && { opacity: 0.55 },
          ]}
        >
          <Text style={[styles.ctaButtonText, { color: palette.ctaText }]}>
            {action.busy
              ? "⏳ Đang gọi API thiết kế lịch trình theo giờ..."
              : `✨ Tạo Lịch Trình ${membership.badge} (${days}N${days - 1}Đ)`}
          </Text>
        </Pressable>

        {plan && (
          <View style={styles.resultWrap}>
            <View
              style={[
                styles.budgetBox,
                {
                  backgroundColor: palette.heroBg,
                  borderColor: palette.heroBorder,
                  borderRadius: tokens.radiusLg,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.budgetTitle, { color: palette.heroEyebrow }]}>
                  Dự toán đặc quyền tại {plan.province} ({plan.styleLabel})
                </Text>
                {plan.estimatedOriginalVnd > 0 ? (
                  <>
                    <Text style={[styles.strikeOnDark, { color: palette.heroBody }]}>
                      Giá niêm yết: {money(plan.estimatedOriginalVnd)}
                    </Text>
                    <Text style={[styles.memberTotal, { color: palette.heroTitle }]}>
                      Giá {plan.badge} (-{plan.discountPercent}%):{" "}
                      {money(plan.estimatedMemberVnd)}
                    </Text>
                    <Text style={[styles.savedHighlight, { color: accents.savingsOnDark }]}>
                      🎉 Tiết kiệm ngay {money(plan.estimatedSavedVnd)} nhờ thẻ Hội viên!
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.savedHighlight, { color: accents.savingsOnDark }]}>
                    Mọi Tour & Khách sạn bạn đặt thêm đều được giảm tự động {plan.discountPercent}%!
                  </Text>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  void Speech.stop().then(() => {
                    if (mountedRef.current) {
                      Speech.speak(plan.conciergeSummary, { language: "vi-VN" });
                    }
                  });
                }}
                style={[styles.voiceBtn, { backgroundColor: palette.heroCtaBg }]}
              >
                <Text style={[styles.voiceBtnText, { color: palette.heroCtaText }]}>
                  🔊 Nghe thuyết minh VIP
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void Speech.stop()}
                style={[styles.voiceBtn, { backgroundColor: palette.heroSubBg, borderColor: palette.heroBorder }]}
              >
                <Text style={[styles.voiceBtnText, { color: palette.heroTitle }]}>⏹ Dừng đọc</Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.plannerBoard,
                {
                  backgroundColor: tokens.surfaceAlt,
                  borderColor: tokens.border,
                  borderRadius: tokens.radiusLg,
                },
              ]}
            >
              <View style={styles.plannerHeaderRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.plannerHeading, { color: tokens.ink }, displayFont]}>
                    Kế hoạch hành trình theo giờ
                  </Text>
                  <Text style={[styles.plannerSubheading, { color: tokens.inkMuted }]}>
                    {plan.province} · {plan.days.length} ngày ·{" "}
                    {plan.aiSource === "GEMINI_AI" ? "Gemini AI sinh tự động" : "Lịch trình thông minh TravelAI"}
                  </Text>
                </View>
              </View>

              <View style={[styles.dayTabBarWrap, { borderBottomColor: tokens.border }]}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dayTabsRow}
                >
                  {plan.days.map((d, idx) => {
                    const isActive = idx === activeDayIndex;
                    return (
                      <Pressable
                        key={d.day}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isActive }}
                        onPress={() => setActiveDayIndex(idx)}
                        style={styles.dayTabItem}
                      >
                        <Text
                          style={[
                            styles.dayTabTitle,
                            { color: isActive ? tokens.ink : tokens.inkMuted },
                            isActive && { fontWeight: "900" },
                          ]}
                        >
                          Ngày {d.day}
                        </Text>
                        {!!d.dateLabel && (
                          <Text
                            style={[
                              styles.dayTabDate,
                              { color: isActive ? tokens.accent : tokens.inkMuted },
                              isActive && { fontWeight: "700" },
                            ]}
                          >
                            {d.dateLabel}
                          </Text>
                        )}
                        <View
                          style={[
                            styles.dayTabIndicator,
                            isActive && { backgroundColor: accentLineColor },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </ScrollView>
                {plan.days.length > 1 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Chuyển sang ngày tiếp theo"
                    onPress={() => setActiveDayIndex((prev) => (prev + 1) % plan.days.length)}
                    style={[
                      styles.nextDayArrow,
                      { backgroundColor: tokens.surface, borderColor: tokens.border },
                    ]}
                  >
                    <Ionicons name="chevron-forward" size={18} color={tokens.ink} />
                  </Pressable>
                )}
              </View>

              <View style={styles.timelineList}>
                {stops.map((stop, idx) => {
                  const visual = timelineCategoryVisual(stop.category, mode);
                  const isFirst = idx === 0;
                  const isLast = idx === stops.length - 1;
                  return (
                    <View key={`${currentDay?.day}-${idx}-${stop.time}`} style={styles.timelineRow}>
                      <View style={styles.railCol}>
                        <View
                          style={[
                            styles.railLineTop,
                            { backgroundColor: tokens.border },
                            idx === 0 && { backgroundColor: "transparent", borderColor: "transparent" },
                          ]}
                        />
                        <View
                          style={[
                            styles.railDot,
                            isFirst
                              ? { backgroundColor: accentLineColor, borderColor: accentLineColor }
                              : { backgroundColor: tokens.surfaceAlt, borderColor: tokens.accent },
                          ]}
                        />
                        <View
                          style={[
                            styles.railLineBottom,
                            { backgroundColor: tokens.border },
                            isLast && { backgroundColor: "transparent", borderColor: "transparent" },
                          ]}
                        />
                      </View>

                      <View
                        style={[
                          styles.stopCard,
                          {
                            backgroundColor: tokens.surface,
                            borderColor: tokens.border,
                            borderRadius: tokens.radiusMd,
                            shadowColor: tokens.night,
                          },
                        ]}
                      >
                        <View style={[styles.stopIconCircle, { backgroundColor: visual.bg }]}>
                          <Ionicons name={visual.icon} size={20} color={visual.fg} />
                        </View>
                        <View style={styles.stopMainCol}>
                          <Text style={[styles.stopTitle, { color: tokens.ink }]}>{stop.title}</Text>
                          <Text style={[styles.stopSubtitle, { color: tokens.inkMuted }]}>{stop.subtitle}</Text>
                        </View>
                        <View style={styles.stopMetaCol}>
                          <Text style={[styles.stopTime, { color: tokens.inkMuted }]}>{stop.time}</Text>
                          {!!stop.placeLabel && (
                            <Text style={[styles.stopPlace, { color: tokens.accent }]} numberOfLines={2}>
                              {stop.placeLabel}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {(plan.recommendedTours.length > 0 || plan.recommendedHotels.length > 0) && (
              <Card>
                <Text style={[ui.heading, { color: tokens.ink }]}>
                  Dịch vụ khớp lịch trình với Giá Đặc Quyền
                </Text>
                {plan.recommendedTours.map((t) => (
                  <Pressable
                    key={`T-${t.id}`}
                    onPress={() =>
                      router.push({ pathname: "/booking/tours/[id]", params: { id: String(t.id) } })
                    }
                    style={[styles.recRow, { borderBottomColor: tokens.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.recName, { color: tokens.ink }]}>🧭 {t.name}</Text>
                      <Text style={[styles.recStrike, { color: tokens.inkMuted }]}>{money(t.originalPrice)}</Text>
                    </View>
                    <Text style={[styles.recVipPrice, { color: palette.priceText }]}>
                      {money(t.memberPrice)} (-{plan.discountPercent}%) →
                    </Text>
                  </Pressable>
                ))}
                {plan.recommendedHotels.map((h) => (
                  <Pressable
                    key={`H-${h.id}`}
                    onPress={() =>
                      router.push({
                        pathname: "/booking/hotels/[id]",
                        params: { id: String(h.id) },
                      })
                    }
                    style={[styles.recRow, { borderBottomColor: tokens.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.recName, { color: tokens.ink }]}>🏨 {h.name}</Text>
                      <Text style={[styles.recStrike, { color: tokens.inkMuted }]}>{money(h.originalPrice)}</Text>
                    </View>
                    <Text style={[styles.recVipPrice, { color: palette.priceText }]}>
                      {money(h.memberPrice)} (-{plan.discountPercent}%) →
                    </Text>
                  </Pressable>
                ))}
              </Card>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerCard: {
    borderWidth: 1.5,
    overflow: "hidden",
  },
  ribbonHeader: {
    padding: 20,
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pillBadge: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillBadgeText: {
    fontWeight: "900",
    fontSize: 12,
    letterSpacing: 0.3,
  },
  savingsPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  savingsPillText: {
    fontWeight: "800",
    fontSize: 12,
  },
  tierHint: { fontSize: 12, fontWeight: "800" },
  ribbonTitle: { fontSize: 20, fontWeight: "800", lineHeight: 27 },
  ribbonSub: { fontSize: 14, lineHeight: 21 },
  bodyContent: {
    padding: 20,
    gap: 12,
  },
  perkBox: {
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  perkItem: { fontSize: 14, lineHeight: 22, fontWeight: "600" },
  sectionLabel: { fontSize: 14, fontWeight: "800" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: "600" },
  ctaButton: {
    marginTop: 4,
    minHeight: 46,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaButtonText: { fontWeight: "800", fontSize: 14 },
  resultWrap: { gap: 14, marginTop: 6 },
  budgetBox: {
    borderWidth: 1.5,
    padding: 18,
    gap: 12,
  },
  budgetTitle: { fontSize: 15, fontWeight: "800" },
  strikeOnDark: {
    fontSize: 13,
    textDecorationLine: "line-through",
    opacity: 0.9,
  },
  memberTotal: { fontSize: 20, fontWeight: "900" },
  savedHighlight: {
    fontSize: 14,
    fontWeight: "800",
  },
  voiceBtn: {
    alignSelf: "flex-start",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  voiceBtnText: { fontSize: 14, fontWeight: "900" },
  plannerBoard: {
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  plannerHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  plannerHeading: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  plannerSubheading: {
    fontSize: 13,
    fontWeight: "600",
  },
  dayTabBarWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  dayTabsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 24,
    paddingRight: 12,
  },
  dayTabItem: {
    paddingBottom: 10,
    alignItems: "center",
    minWidth: 68,
    position: "relative",
  },
  dayTabTitle: { fontSize: 15, fontWeight: "700" },
  dayTabDate: { fontSize: 12, marginTop: 2 },
  dayTabIndicator: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -1,
    height: 3,
    borderRadius: 3,
    backgroundColor: "transparent",
  },
  nextDayArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    marginBottom: 6,
  },
  timelineList: { gap: 0 },
  timelineRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
  },
  railCol: { width: 24, alignItems: "center" },
  railLineTop: { width: 2, height: 22 },
  railDot: { width: 13, height: 13, borderRadius: 7, borderWidth: 2.5 },
  railLineBottom: { width: 2, flex: 1, minHeight: 22 },
  stopCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  stopIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  stopMainCol: { flex: 1, gap: 3 },
  stopTitle: { fontSize: 15, fontWeight: "800" },
  stopSubtitle: { fontSize: 13, lineHeight: 19 },
  stopMetaCol: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 6,
    maxWidth: 135,
  },
  stopTime: { fontSize: 13, fontWeight: "700" },
  stopPlace: { fontSize: 12, fontWeight: "800", textAlign: "right" },
  recRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  recName: { fontWeight: "700", fontSize: 14 },
  recStrike: { fontSize: 12, textDecorationLine: "line-through" },
  recVipPrice: { fontWeight: "900", fontSize: 14 },
});
