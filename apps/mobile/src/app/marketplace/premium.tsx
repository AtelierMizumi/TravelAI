import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import {
  Action,
  Card,
  ErrorText,
  money,
  Screen,
  ui,
  useAction,
} from "@/components/ui";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type {
  SubscriptionPlanRecord,
  UserSubscriptionRecord,
} from "@/services/marketplace";
import { Linking, StyleSheet, Text, useWindowDimensions, View } from "react-native";

interface MySubscriptionResponse {
  premium: boolean;
  adsDisabled: boolean;
  expiresAt?: string | null;
  activePlan?: SubscriptionPlanRecord | null;
  history: UserSubscriptionRecord[];
}

export default function PremiumScreen() {
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 820;
  const plans = useResource<SubscriptionPlanRecord[]>(
    "/marketplace/subscriptions/plans",
    0,
    true,
  );
  const status = useResource<MySubscriptionResponse>(
    "/marketplace/subscriptions/me",
    0,
    true,
  );
  const action = useAction();
  const isPremium = !!status.data?.premium;

  return (
    <Screen title="TravelAI Premium" protected>
      <Card>
        <Text style={[styles.kicker, { color: tokens.accent }]}>
          TRẠNG THÁI HỘI VIÊN
        </Text>
        <View
          style={[
            styles.statusBanner,
            {
              backgroundColor: isPremium ? tokens.accentSoft : tokens.surfaceAlt,
              borderColor: isPremium ? tokens.accent : tokens.border,
              borderRadius: tokens.radiusMd,
            },
          ]}
        >
          <View
            style={[
              styles.statusIcon,
              {
                backgroundColor: tokens.surface,
                borderColor: tokens.border,
                borderRadius: tokens.radiusMd,
              },
            ]}
          >
            <Ionicons
              name={isPremium ? "sparkles" : "compass-outline"}
              size={22}
              color={tokens.accent}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[ui.heading, { color: tokens.ink }]}>
              Trạng thái gói của bạn
            </Text>
            <Text style={[styles.status, { color: tokens.accent }]}>
              {isPremium
                ? "Đang sử dụng TravelAI Premium (Đã ẩn quảng cáo)"
                : "Tài khoản Free (Có hiển thị banner quảng cáo)"}
            </Text>
            {status.data?.expiresAt && (
              <Text style={[styles.expiryText, { color: tokens.inkMuted }]}>
                Hết hạn vào:{" "}
                {new Date(status.data.expiresAt).toLocaleString("vi-VN")}
              </Text>
            )}
          </View>
        </View>
        <View style={{ alignSelf: "flex-start" }}>
          <Action
            secondary
            title="Làm mới trạng thái gói"
            onPress={status.reload}
          />
        </View>
      </Card>

      <Card>
        <Text style={[styles.kicker, { color: tokens.accent }]}>GÓI ĐẶC QUYỀN</Text>
        <Text style={[ui.heading, { color: tokens.ink }]}>Chọn gói Premium</Text>
        <Text style={[ui.text, { color: tokens.ink }]}>
          Thanh toán qua VNPay Sandbox. Gói Premium chỉ được kích hoạt sau khi server xác minh IPN hợp lệ.
        </Text>
        <ErrorText message={action.error} />
        <View style={[styles.planList, !compact && styles.planGrid]}>
          {(plans.data || []).map((plan) => (
            <View
              key={plan.code}
              style={[
                styles.planCard,
                {
                  borderColor: tokens.border,
                  backgroundColor: tokens.surfaceAlt,
                  borderRadius: tokens.radiusLg,
                },
                !compact && styles.planCardDesktop,
              ]}
            >
              <View style={styles.planTop}>
                <Text
                  style={[
                    styles.planCode,
                    { color: tokens.accent, backgroundColor: tokens.accentSoft },
                  ]}
                >
                  {plan.code}
                </Text>
                <Text style={[styles.planDuration, { color: tokens.inkMuted }]}>
                  {plan.durationDays} ngày
                </Text>
              </View>
              <Text style={[styles.planTitle, { color: tokens.ink }]}>
                {plan.name}
              </Text>
              <Text style={[styles.planPrice, { color: tokens.accent }]}>
                {money(plan.price)} / {plan.durationDays} ngày
              </Text>
              {!!plan.description && (
                <Text style={[styles.planDesc, { color: tokens.inkMuted }]}>
                  {plan.description}
                </Text>
              )}
              <View style={styles.planSpacer} />
              <Action
                title={`Mua ${plan.name} qua VNPay`}
                disabled={action.busy}
                onPress={() =>
                  action.run(async () => {
                    const res = await api<{ paymentUrl: string }>(
                      "/marketplace/subscriptions/checkout",
                      {
                        method: "POST",
                        body: { planCode: plan.code, provider: "VNPAY" },
                      },
                    );
                    status.reload();
                    await Linking.openURL(res.paymentUrl);
                  })
                }
              />
            </View>
          ))}
        </View>
      </Card>

      <Card>
        <Text style={[styles.kicker, { color: tokens.accent }]}>SỔ GIAO DỊCH</Text>
        <Text style={[ui.heading, { color: tokens.ink }]}>
          Lịch sử đăng ký Premium
        </Text>
        {(status.data?.history || []).map((sub) => (
          <View
            key={sub.id}
            style={[styles.historyRow, { borderTopColor: tokens.border }]}
          >
            <View style={styles.historyTop}>
              <Text style={[styles.planTitle, { color: tokens.ink }]}>
                {sub.orderCode} · {sub.status}
              </Text>
              <Text style={[styles.historyAmount, { color: tokens.accent }]}>
                {money(sub.amount)}
              </Text>
            </View>
            <Text style={[ui.text, { color: tokens.ink }]}>
              Số tiền: {money(sub.amount)}
            </Text>
            {!!sub.auditNote && (
              <Text style={[styles.muted, { color: tokens.inkMuted }]}>
                Ghi chú: {sub.auditNote}
              </Text>
            )}
          </View>
        ))}
        {!(status.data?.history || []).length && (
          <Text style={[ui.text, { color: tokens.ink }]}>
            Chưa có giao dịch Premium nào.
          </Text>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  statusBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 16,
    borderWidth: 1,
  },
  statusIcon: {
    width: 42,
    height: 42,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  status: { fontSize: 15, fontWeight: "700", lineHeight: 22 },
  expiryText: { fontSize: 13, fontVariant: ["tabular-nums"] },
  planList: { gap: 14, marginTop: 6 },
  planGrid: { flexDirection: "row", flexWrap: "wrap" },
  planCard: { borderWidth: 1, padding: 18, gap: 10 },
  planCardDesktop: { flexGrow: 1, flexBasis: 280 },
  planTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  planCode: {
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    letterSpacing: 0.6,
  },
  planDuration: { fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },
  planTitle: { fontSize: 16, fontWeight: "700" },
  planPrice: { fontSize: 17, fontWeight: "800", fontVariant: ["tabular-nums"] },
  planDesc: { fontSize: 14, lineHeight: 21 },
  planSpacer: { flex: 1 },
  historyRow: { borderTopWidth: 1, paddingVertical: 12, gap: 4 },
  historyTop: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 },
  historyAmount: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  muted: { fontSize: 12, lineHeight: 18 },
});
