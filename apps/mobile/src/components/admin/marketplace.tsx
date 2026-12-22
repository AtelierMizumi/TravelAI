import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { PinTabs } from "@/components/pin-ui";
import { Action, Card, ErrorText, Field, money, ui, useAction, ThemedText as Text } from "@/components/ui";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { PaymentTransactionRecord, UserSubscriptionRecord } from "@/services/marketplace";

interface ReconciliationResponse {
  confirmedBookingsCount: number;
  confirmedBookingTotal: number;
  succeededBookingPaymentTotal: number;
  shopLedgerTotal: number;
  paymentBookingBalanced: boolean;
  payoutRequests: { id: number; shopId: number; amount: number; status: string; bankSummary?: string; adminNote?: string }[];
}

interface BannerAdminRow {
  banner: { id: number; campaignId: number; title: string; placement: string; label: string; status: string };
  impressions: number;
  clicks: number;
}

export function AdminMarketplace() {
  const { tokens } = useTheme();
  const [tab, setTab] = useState("tx");
  const txs = useResource<PaymentTransactionRecord[]>("/marketplace/admin/transactions", 0, true);
  const subs = useResource<UserSubscriptionRecord[]>("/marketplace/admin/subscriptions", 0, true);
  const banners = useResource<BannerAdminRow[]>("/marketplace/admin/ads/banners", 0, true);
  const recon = useResource<ReconciliationResponse>("/marketplace/admin/reconciliation", 0, true);
  const action = useAction();

  const [campaignName, setCampaignName] = useState("");
  const [advertiser, setAdvertiser] = useState("");
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerImage, setBannerImage] = useState("/images/hero/hoi-an-streets-hero.webp");
  const [bannerTarget, setBannerTarget] = useState("/booking/tours");
  const [placement, setPlacement] = useState("HOME_TOP");

  return (
    <View style={{ gap: 14 }}>
      <PinTabs
        tabs={[
          { id: "tx", label: "Giao dịch", icon: "card-outline" },
          { id: "subs", label: "Premium", icon: "sparkles-outline" },
          { id: "ads", label: "Quảng cáo", icon: "megaphone-outline" },
          { id: "recon", label: "Đối soát Ledger", icon: "calculator-outline" },
        ]}
        value={tab}
        onChange={setTab}
      />
      <ErrorText message={action.error} />

      {tab === "tx" && (
        <Card>
          <Text style={ui.heading}>Giao dịch thanh toán Marketplace</Text>
          {(txs.data || []).map((t) => (
            <View key={t.id} style={[styles.row, { borderTopColor: tokens.border }]}>
              <Text style={[styles.title, { color: tokens.ink }]}>{t.orderRef} · {t.provider} · {t.status}</Text>
              <Text style={ui.text}>{t.orderType} #{t.targetId} · {money(t.amount)} · Code: {t.responseCode || "—"}</Text>
            </View>
          ))}
          {!(txs.data || []).length && <Text style={ui.text}>Chưa có giao dịch nào.</Text>}
        </Card>
      )}

      {tab === "subs" && (
        <Card>
          <Text style={ui.heading}>Quản lý Premium Subscriptions</Text>
          {(subs.data || []).map((s) => (
            <View key={s.id} style={[styles.row, { borderTopColor: tokens.border }]}>
              <Text style={[styles.title, { color: tokens.ink }]}>{s.orderCode} · User #{s.userId} · {s.status}</Text>
              <Text style={ui.text}>Hết hạn: {s.endAt ? new Date(s.endAt).toLocaleString("vi-VN") : "Chưa kích hoạt"}</Text>
              {s.auditNote && <Text style={[styles.muted, { color: tokens.inkMuted }]}>Audit: {s.auditNote}</Text>}
            </View>
          ))}
          {!(subs.data || []).length && <Text style={ui.text}>Chưa có gói đăng ký nào.</Text>}
        </Card>
      )}

      {tab === "ads" && (
        <Card>
          <Text style={ui.heading}>Tạo nhanh Campaign & Banner quảng cáo</Text>
          <Field label="Nhà quảng cáo" value={advertiser} onChangeText={setAdvertiser} />
          <Field label="Tên chiến dịch" value={campaignName} onChangeText={setCampaignName} />
          <Field label="Tiêu đề banner" value={bannerTitle} onChangeText={setBannerTitle} />
          <Field label="Ảnh URL" value={bannerImage} onChangeText={setBannerImage} />
          <Field label="Đích đến URL" value={bannerTarget} onChangeText={setBannerTarget} />
          <Field label="Placement (HOME_TOP hoặc TOUR_LIST)" value={placement} onChangeText={setPlacement} />
          <Action
            title="Tạo Campaign & Banner"
            disabled={action.busy || !advertiser.trim() || !campaignName.trim() || !bannerTitle.trim()}
            onPress={() =>
              action.run(async () => {
                const camp = await api<{ id: number }>("/marketplace/admin/ads/campaigns", {
                  method: "POST",
                  body: { advertiser, name: campaignName },
                });
                await api("/marketplace/admin/ads/banners", {
                  method: "POST",
                  body: {
                    campaignId: camp.id,
                    title: bannerTitle,
                    imageUrl: bannerImage,
                    targetUrl: bannerTarget,
                    placement,
                    label: "Quảng cáo",
                  },
                });
                setBannerTitle("");
                banners.reload();
              })
            }
          />
          {(banners.data || []).map(({ banner, impressions, clicks }) => (
            <View key={banner.id} style={[styles.row, { borderTopColor: tokens.border }]}>
              <Text style={[styles.title, { color: tokens.ink }]}>[{banner.label}] {banner.title} ({banner.placement})</Text>
              <Text style={ui.text}>Trạng thái: {banner.status} · Views: {impressions} · Clicks: {clicks}</Text>
              <Action
                secondary
                title={banner.status === "ACTIVE" ? "Ẩn banner" : "Hiện banner"}
                onPress={() =>
                  action.run(async () => {
                    await api(`/marketplace/admin/ads/banners/${banner.id}`, {
                      method: "PUT",
                      body: { status: banner.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
                    });
                    banners.reload();
                  })
                }
              />
            </View>
          ))}
        </Card>
      )}

      {tab === "recon" && recon.data && (
        <Card>
          <Text style={ui.heading}>Đối soát Booking / Payment / Shop Ledger</Text>
          <Text style={ui.text}>Booking CONFIRMED: {recon.data.confirmedBookingsCount} ({money(recon.data.confirmedBookingTotal)})</Text>
          <Text style={ui.text}>Payment SUCCEEDED (Booking): {money(recon.data.succeededBookingPaymentTotal)}</Text>
          <Text style={ui.text}>Tổng Shop Ledger: {money(recon.data.shopLedgerTotal)}</Text>
          <Text style={[styles.title, { color: tokens.ink }]}>
            Trạng thái đối soát: {recon.data.paymentBookingBalanced ? "KHỚP (BALANCED)" : "LỆCH — CẦN KIỂM TRA"}
          </Text>
          <Text style={[ui.heading, { marginTop: 10 }]}>Yêu cầu rút tiền (Manual Review)</Text>
          {recon.data.payoutRequests.map((p) => (
            <View key={p.id} style={[styles.row, { borderTopColor: tokens.border }]}>
              <Text style={[styles.title, { color: tokens.ink }]}>Payout #{p.id} · Shop #{p.shopId} · {money(p.amount)} · {p.status}</Text>
              {p.status === "PENDING_REVIEW" && (
                <View style={ui.row}>
                  <Action
                    title="Duyệt thủ công"
                    onPress={() =>
                      action.run(async () => {
                        await api(`/marketplace/admin/payout-requests/${p.id}`, {
                          method: "PUT",
                          body: { status: "APPROVED_MANUAL", adminNote: "Đã đối soát thủ công PoC" },
                        });
                        recon.reload();
                      })
                    }
                  />
                  <Action
                    secondary
                    title="Từ chối"
                    onPress={() =>
                      action.run(async () => {
                        await api(`/marketplace/admin/payout-requests/${p.id}`, {
                          method: "PUT",
                          body: { status: "REJECTED", adminNote: "Từ chối sau đối soát" },
                        });
                        recon.reload();
                      })
                    }
                  />
                </View>
              )}
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderTopWidth: 1, paddingVertical: 10, gap: 4 },
  title: { fontWeight: "700" },
  muted: { fontSize: 12 },
});
