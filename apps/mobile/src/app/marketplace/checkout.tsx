import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import {
  Action,
  Card,
  ErrorText,
  Field,
  money,
  Screen,
  ui,
  useAction,
} from "@/components/ui";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import {
  bookingStatusLabel,
  isTerminalOrderStatus,
  MAX_POLL_ATTEMPTS,
  POLL_INTERVAL_MS,
  type MarketplaceBookingItem,
  type MarketplaceBookingRecord,
  type PaymentTransactionRecord,
} from "@/services/marketplace";
import type { CatalogItem } from "@/services/types";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

interface BookingDetailResponse {
  booking: MarketplaceBookingRecord;
  items: MarketplaceBookingItem[];
  transactions: PaymentTransactionRecord[];
}

export default function MarketplaceCheckoutScreen() {
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ tourId?: string; bookingId?: string }>();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 960;
  const tours = useResource<CatalogItem[]>("/tours", 0, true);
  const myBookings = useResource<BookingDetailResponse[]>(
    "/marketplace/bookings",
    0,
    true,
  );
  const action = useAction();

  const [selectedTourId, setSelectedTourId] = useState<number | null>(
    params.tourId ? Number(params.tourId) : null,
  );
  const [quantity, setQuantity] = useState("1");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [provider, setProvider] = useState<"VNPAY" | "MOMO">("VNPAY");
  const [activeBookingId, setActiveBookingId] = useState<number | null>(
    params.bookingId ? Number(params.bookingId) : null,
  );
  const [activeBooking, setActiveBooking] =
    useState<BookingDetailResponse | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    if (!activeBookingId) return;
    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function poll() {
      if (cancelled) return;
      try {
        const detail = await api<BookingDetailResponse>(
          `/marketplace/bookings/${activeBookingId}`,
        );
        if (cancelled) return;
        setActiveBooking(detail);
        attempts += 1;
        setPollCount(attempts);
        if (
          !isTerminalOrderStatus(detail.booking.status) &&
          attempts < MAX_POLL_ATTEMPTS
        ) {
          timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
        }
      } catch {
        // Ignore transient poll errors; user can tap refresh manually.
      }
    }

    void poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [activeBookingId]);

  const selectedTour =
    (tours.data || []).find((t) => t.id === selectedTourId) ||
    (tours.data || [])[0];
  const qtyNum = Math.max(1, Number.parseInt(quantity, 10) || 1);

  return (
    <Screen title="Đặt tour & Thanh toán Sandbox" protected>
      <View style={[styles.layout, compact && styles.layoutCompact]}>
        <View style={[styles.leftCol, compact && styles.colFull]}>
          <Card>
            <Text style={[styles.kicker, { color: tokens.accent }]}>
              BƯỚC 1 · CHỌN HÀNH TRÌNH
            </Text>
            <Text style={[ui.heading, { color: tokens.ink }]}>
              1. Chọn tour & số lượng
            </Text>
            <Text style={[ui.text, { color: tokens.ink }]}>
              Giá và tổng tiền luôn được xác thực phía server (NUMERIC/DECIMAL).
            </Text>

            <View style={styles.list}>
              {(tours.data || []).slice(0, 8).map((tour) => {
                const selected = selectedTour?.id === tour.id;
                return (
                  <Pressable
                    key={tour.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setSelectedTourId(tour.id)}
                    style={({ pressed }) => [
                      styles.tourOption,
                      {
                        borderColor: selected ? tokens.accent : tokens.border,
                        backgroundColor: selected ? tokens.accentSoft : tokens.surface,
                        borderRadius: tokens.radiusMd,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View style={styles.tourRowTop}>
                      <Text
                        style={[
                          styles.tourName,
                          { color: selected ? tokens.accent : tokens.ink },
                        ]}
                      >
                        {tour.name}
                      </Text>
                      {selected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={18}
                          color={tokens.accent}
                        />
                      )}
                    </View>
                    <Text style={[styles.tourPrice, { color: tokens.inkMuted }]}>
                      {money(tour.price)} · tối đa {tour.maxGuests || 10} khách
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.divider, { backgroundColor: tokens.border }]} />

            <Field
              label="Số lượng khách"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
            />
            <Field
              label="Tên liên hệ"
              value={contactName}
              onChangeText={setContactName}
            />
            <Field
              label="Số điện thoại"
              value={contactPhone}
              onChangeText={setContactPhone}
            />

            <Text style={[styles.sectionLabel, { color: tokens.ink }]}>
              Cổng thanh toán
            </Text>
            <View style={ui.row}>
              {(["VNPAY", "MOMO"] as const).map((gw) => (
                <Pressable
                  key={gw}
                  accessibilityRole="button"
                  accessibilityState={{ selected: provider === gw }}
                  onPress={() => setProvider(gw)}
                  style={[
                    styles.pill,
                    {
                      borderColor: provider === gw ? tokens.accent : tokens.border,
                      backgroundColor: provider === gw ? tokens.accent : tokens.surfaceAlt,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: provider === gw ? tokens.onAccent : tokens.ink },
                    ]}
                  >
                    {gw === "VNPAY"
                      ? "VNPay Sandbox (Chính)"
                      : "MoMo Sandbox (Tùy chọn)"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {selectedTour && (
              <View
                style={[
                  styles.subtotalBox,
                  {
                    backgroundColor: tokens.surfaceAlt,
                    borderColor: tokens.border,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <Text style={[styles.subtotalLabel, { color: tokens.inkMuted }]}>
                  Tạm tính (server sẽ tính lại)
                </Text>
                <Text style={[styles.total, { color: tokens.accent }]}>
                  {money(selectedTour.price * qtyNum)}
                </Text>
              </View>
            )}

            <ErrorText message={action.error} />
            <Action
              title={
                action.busy
                  ? "Đang tạo booking..."
                  : `Tạo booking & thanh toán qua ${provider}`
              }
              disabled={action.busy || !selectedTour}
              onPress={() =>
                action.run(async () => {
                  if (!selectedTour) return;
                  const created = await api<BookingDetailResponse>(
                    "/marketplace/bookings",
                    {
                      method: "POST",
                      body: {
                        items: [{ tourId: selectedTour.id, quantity: qtyNum }],
                        contactName,
                        contactPhone,
                      },
                    },
                  );
                  setActiveBooking(created);
                  setActiveBookingId(created.booking.id);
                  const checkout = await api<{ paymentUrl: string }>(
                    `/marketplace/bookings/${created.booking.id}/checkout`,
                    { method: "POST", body: { provider } },
                  );
                  setPaymentUrl(checkout.paymentUrl);
                  myBookings.reload();
                  await Linking.openURL(checkout.paymentUrl);
                })
              }
            />
          </Card>
        </View>

        <View style={[styles.rightCol, compact && styles.colFull]}>
          {activeBooking ? (
            <Card>
              <Text style={[styles.kicker, { color: tokens.accent }]}>
                XÁC THỰC ĐƠN HÀNG & IPN
              </Text>
              <Text style={[ui.heading, { color: tokens.ink }]}>
                2. Trạng thái booking #{activeBooking.booking.bookingCode}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: tokens.accentSoft,
                    borderColor: tokens.accent,
                  },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: tokens.accent }]}>
                  {bookingStatusLabel(activeBooking.booking.status)}
                </Text>
              </View>
              <View
                style={[
                  styles.verifyBox,
                  {
                    backgroundColor: tokens.surfaceAlt,
                    borderColor: tokens.border,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <Text style={[styles.verifyLabel, { color: tokens.inkMuted }]}>
                  Tổng tiền xác thực server
                </Text>
                <Text style={[styles.verifyAmount, { color: tokens.ink }]}>
                  {money(activeBooking.booking.totalAmount)}
                </Text>
              </View>
              <Text style={[ui.text, { color: tokens.ink }]}>
                Lưu ý: Return URL chỉ hiển thị kết quả tạm thời. Hệ thống chỉ xác nhận CONFIRMED sau khi nhận IPN hợp lệ từ server.
              </Text>
              <Text style={[styles.muted, { color: tokens.inkMuted }]}>
                Đang kiểm tra trạng thái tự động ({pollCount}/{MAX_POLL_ATTEMPTS})...
              </Text>
              <View style={ui.row}>
                {paymentUrl && (
                  <Action
                    secondary
                    title="Mở lại trang thanh toán"
                    onPress={() => void Linking.openURL(paymentUrl)}
                  />
                )}
                <Action
                  secondary
                  title="Kiểm tra lại trạng thái"
                  onPress={() =>
                    action.run(async () => {
                      const detail = await api<BookingDetailResponse>(
                        `/marketplace/bookings/${activeBooking.booking.id}`,
                      );
                      setActiveBooking(detail);
                      myBookings.reload();
                    })
                  }
                />
              </View>
            </Card>
          ) : (
            <Card>
              <Text style={[styles.kicker, { color: tokens.accent }]}>
                XÁC THỰC THANH TOÁN
              </Text>
              <Text style={[ui.heading, { color: tokens.ink }]}>
                Quy trình IPN an toàn
              </Text>
              <Text style={[ui.text, { color: tokens.ink }]}>
                Sau khi tạo đơn đặt tour, trạng thái đơn hàng và chữ ký thanh toán IPN từ cổng VNPay/MoMo Sandbox sẽ được đối soát tự động tại đây.
              </Text>
            </Card>
          )}

          <Card>
            <Text style={[styles.kicker, { color: tokens.accent }]}>SỔ ĐƠN HÀNG</Text>
            <Text style={[ui.heading, { color: tokens.ink }]}>
              Lịch sử booking Marketplace
            </Text>
            {(myBookings.data || []).map((entry) => {
              const isSelected = activeBooking?.booking.id === entry.booking.id;
              return (
                <Pressable
                  key={entry.booking.id}
                  onPress={() => {
                    setActiveBookingId(entry.booking.id);
                    setActiveBooking(entry);
                  }}
                  style={[
                    styles.historyRow,
                    {
                      borderTopColor: tokens.border,
                      borderRadius: tokens.radiusSm,
                    },
                    isSelected && { backgroundColor: tokens.accentSoft },
                  ]}
                >
                  <View style={styles.historyTop}>
                    <Text style={[styles.tourName, { color: tokens.ink }]}>
                      {entry.booking.bookingCode}
                    </Text>
                    <Text style={[styles.historyAmount, { color: tokens.accent }]}>
                      {money(entry.booking.totalAmount)}
                    </Text>
                  </View>
                  <Text style={[styles.muted, { color: tokens.inkMuted }]}>
                    {bookingStatusLabel(entry.booking.status)}
                  </Text>
                </Pressable>
              );
            })}
            {!(myBookings.data || []).length && (
              <Text style={[ui.text, { color: tokens.ink }]}>
                Chưa có booking marketplace nào.
              </Text>
            )}
          </Card>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { flexDirection: "row", alignItems: "flex-start", gap: 24, width: "100%" },
  layoutCompact: { flexDirection: "column", gap: 20 },
  leftCol: { flex: 1.2, minWidth: 0 },
  rightCol: { flex: 0.9, minWidth: 0, gap: 20 },
  colFull: { width: "100%", flex: undefined },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  list: { gap: 10 },
  tourOption: { borderWidth: 1, padding: 14, gap: 4 },
  tourRowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  tourName: { fontWeight: "700", fontSize: 14, flexShrink: 1 },
  tourPrice: { fontSize: 13, fontVariant: ["tabular-nums"] },
  divider: { height: 1, marginVertical: 4 },
  sectionLabel: { fontWeight: "700", fontSize: 13, marginTop: 4 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  pillText: { fontWeight: "600", fontSize: 13 },
  subtotalBox: { borderWidth: 1, padding: 14, gap: 4 },
  subtotalLabel: { fontSize: 12, fontWeight: "600" },
  total: { fontSize: 17, fontWeight: "800", fontVariant: ["tabular-nums"] },
  statusBadge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusBadgeText: { fontWeight: "700", fontSize: 13 },
  verifyBox: { borderWidth: 1, padding: 14, gap: 2 },
  verifyLabel: { fontSize: 12 },
  verifyAmount: { fontSize: 18, fontWeight: "800", fontVariant: ["tabular-nums"] },
  muted: { fontSize: 12, lineHeight: 18, fontVariant: ["tabular-nums"] },
  historyRow: { borderTopWidth: 1, paddingVertical: 12, paddingHorizontal: 10, gap: 4 },
  historyTop: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 },
  historyAmount: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
