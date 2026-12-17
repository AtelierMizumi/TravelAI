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
import type {
  MarketplaceShop,
  ShopRevenueResponse,
} from "@/services/marketplace";
import type { CatalogItem } from "@/services/types";
import { useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

export default function ShopDashboardScreen() {
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 960;
  const myShop = useResource<MarketplaceShop>("/marketplace/shops/me", 0, true);
  const shopId = myShop.data?.id;
  const shopTours = useResource<CatalogItem[]>(
    shopId ? `/marketplace/shops/${shopId}/tours` : null,
    0,
    true,
  );
  const revenue = useResource<ShopRevenueResponse>(
    shopId ? `/marketplace/shops/${shopId}/revenue` : null,
    0,
    true,
  );
  const action = useAction();

  const [shopName, setShopName] = useState("");
  const [shopDesc, setShopDesc] = useState("");
  const [tourName, setTourName] = useState("");
  const [tourLocation, setTourLocation] = useState("");
  const [tourPrice, setTourPrice] = useState("1500000");
  const [payoutAmount, setPayoutAmount] = useState("");
  const [bankSummary, setBankSummary] = useState("");

  return (
    <Screen title="Shop Dashboard & Doanh thu" protected>
      {!myShop.data ? (
        <Card>
          <Text style={[styles.kicker, { color: tokens.accent }]}>
            ĐỐI TÁC LỮ HÀNH
          </Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Đăng ký hồ sơ Shop</Text>
          <Text style={[ui.text, { color: tokens.ink }]}>
            Tạo shop để đăng bán tour và theo dõi ledger doanh thu nội bộ.
          </Text>
          <Field label="Tên shop" value={shopName} onChangeText={setShopName} />
          <Field
            label="Mô tả"
            multiline
            value={shopDesc}
            onChangeText={setShopDesc}
          />
          <ErrorText message={action.error} />
          <Action
            title="Tạo Shop"
            disabled={action.busy || !shopName.trim()}
            onPress={() =>
              action.run(async () => {
                await api("/marketplace/shops", {
                  method: "POST",
                  body: { name: shopName, description: shopDesc },
                });
                myShop.reload();
              })
            }
          />
        </Card>
      ) : (
        <View style={styles.container}>
          <Card>
            <Text style={[styles.kicker, { color: tokens.accent }]}>
              PARTNER STUDIO · DOANH THU
            </Text>
            <View style={styles.shopHead}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[ui.heading, { color: tokens.ink }]}>
                  {myShop.data.name}
                </Text>
                <Text style={[ui.text, { color: tokens.ink }]}>
                  Slug: {myShop.data.slug} · Trạng thái: {myShop.data.status}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: tokens.accentSoft, borderColor: tokens.accent },
                ]}
              >
                <Text style={[styles.statusPillText, { color: tokens.accent }]}>
                  {myShop.data.status}
                </Text>
              </View>
            </View>

            {revenue.data && (
              <>
                <View style={styles.kpiGrid}>
                  <View
                    style={[
                      styles.kpiTile,
                      {
                        backgroundColor: tokens.surfaceAlt,
                        borderColor: tokens.border,
                        borderRadius: tokens.radiusMd,
                      },
                    ]}
                  >
                    <Text style={[styles.kpiLabel, { color: tokens.inkMuted }]}>
                      Tổng booking
                    </Text>
                    <Text style={[styles.kpiValue, { color: tokens.ink }]}>
                      {revenue.data.totalBookings}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.kpiTile,
                      {
                        backgroundColor: tokens.surfaceAlt,
                        borderColor: tokens.border,
                        borderRadius: tokens.radiusMd,
                      },
                    ]}
                  >
                    <Text style={[styles.kpiLabel, { color: tokens.inkMuted }]}>
                      Tổng doanh thu ledger
                    </Text>
                    <Text style={[styles.kpiValue, { color: tokens.ink }]}>
                      {money(revenue.data.totalRevenue)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.kpiTile,
                      {
                        backgroundColor: tokens.accentSoft,
                        borderColor: tokens.accent,
                        borderRadius: tokens.radiusMd,
                      },
                    ]}
                  >
                    <Text style={[styles.kpiLabel, { color: tokens.inkMuted }]}>
                      Số dư nội bộ khả dụng
                    </Text>
                    <Text style={[styles.kpiValue, { color: tokens.accent }]}>
                      {money(revenue.data.availableBalance)}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.disclaimerBox,
                    {
                      backgroundColor: tokens.warningSoft,
                      borderColor: tokens.warning,
                      borderRadius: tokens.radiusSm,
                    },
                  ]}
                >
                  <Text style={[styles.disclaimer, { color: tokens.warning }]}>
                    {revenue.data.payoutDisclaimer}
                  </Text>
                </View>
              </>
            )}
          </Card>

          <View style={[styles.columns, compact && styles.columnsCompact]}>
            <View style={[styles.column, compact && styles.colFull]}>
              <Card>
                <Text style={[styles.kicker, { color: tokens.accent }]}>
                  DANH MỤC TOUR
                </Text>
                <Text style={[ui.heading, { color: tokens.ink }]}>
                  Thêm tour thuộc Shop
                </Text>
                <Field
                  label="Tên tour"
                  value={tourName}
                  onChangeText={setTourName}
                />
                <Field
                  label="Địa điểm"
                  value={tourLocation}
                  onChangeText={setTourLocation}
                />
                <Field
                  label="Giá (VND)"
                  value={tourPrice}
                  onChangeText={setTourPrice}
                  keyboardType="numeric"
                />
                <ErrorText message={action.error} />
                <Action
                  title="Đăng tour mới"
                  disabled={action.busy || !tourName.trim()}
                  onPress={() =>
                    action.run(async () => {
                      await api(`/marketplace/shops/${myShop.data!.id}/tours`, {
                        method: "POST",
                        body: {
                          name: tourName,
                          location: tourLocation,
                          price: Number(tourPrice),
                          durationDays: 2,
                          maxGuests: 15,
                        },
                      });
                      setTourName("");
                      shopTours.reload();
                    })
                  }
                />
                <View style={styles.list}>
                  {(shopTours.data || []).map((tour) => (
                    <View
                      key={tour.id}
                      style={[styles.row, { borderTopColor: tokens.border }]}
                    >
                      <Text style={[styles.rowTitle, { color: tokens.ink }]}>
                        {tour.name}
                      </Text>
                      <Text style={[styles.rowMeta, { color: tokens.inkMuted }]}>
                        {money(tour.price)} · {tour.status}
                      </Text>
                    </View>
                  ))}
                </View>
              </Card>
            </View>

            <View style={[styles.column, compact && styles.colFull]}>
              <Card>
                <Text style={[styles.kicker, { color: tokens.accent }]}>
                  ĐỐI SOÁT RÚT TIỀN
                </Text>
                <Text style={[ui.heading, { color: tokens.ink }]}>
                  Yêu cầu rút tiền (PoC Manual Review)
                </Text>
                <Field
                  label="Số tiền yêu cầu (VND)"
                  value={payoutAmount}
                  onChangeText={setPayoutAmount}
                  keyboardType="numeric"
                />
                <Field
                  label="Ghi chú tài khoản nhận (tùy chọn)"
                  value={bankSummary}
                  onChangeText={setBankSummary}
                />
                <Action
                  title="Gửi yêu cầu PENDING_REVIEW"
                  disabled={action.busy || !payoutAmount.trim()}
                  onPress={() =>
                    action.run(async () => {
                      await api(
                        `/marketplace/shops/${myShop.data!.id}/payout-requests`,
                        {
                          method: "POST",
                          body: {
                            amount: Number(payoutAmount),
                            bankSummary,
                          },
                        },
                      );
                      setPayoutAmount("");
                      revenue.reload();
                    })
                  }
                />
                <View style={styles.list}>
                  {(revenue.data?.payoutRequests || []).map((p) => (
                    <View
                      key={p.id}
                      style={[styles.row, { borderTopColor: tokens.border }]}
                    >
                      <Text style={[styles.rowTitle, { color: tokens.ink }]}>
                        #{p.id} · {money(p.amount)} · {p.status}
                      </Text>
                      {!!p.adminNote && (
                        <Text style={[ui.text, { color: tokens.ink }]}>
                          Admin: {p.adminNote}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              </Card>
            </View>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20 },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  shopHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 },
  statusPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  statusPillText: { fontSize: 12, fontWeight: "700" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 4 },
  kpiTile: { flexGrow: 1, flexBasis: 190, borderWidth: 1, padding: 14, gap: 4 },
  kpiLabel: { fontSize: 12, fontWeight: "600" },
  kpiValue: { fontSize: 18, fontWeight: "800", fontVariant: ["tabular-nums"] },
  disclaimerBox: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  disclaimer: { fontSize: 12, lineHeight: 18 },
  columns: { flexDirection: "row", alignItems: "flex-start", gap: 24, width: "100%" },
  columnsCompact: { flexDirection: "column", gap: 20 },
  column: { flex: 1, minWidth: 0 },
  colFull: { width: "100%", flex: undefined },
  list: { marginTop: 8 },
  row: { borderTopWidth: 1, paddingVertical: 10, gap: 2 },
  rowTitle: { fontWeight: "700", fontSize: 14, fontVariant: ["tabular-nums"] },
  rowMeta: { fontSize: 13, fontVariant: ["tabular-nums"] },
});
