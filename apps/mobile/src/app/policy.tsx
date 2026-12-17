import { Platform, StyleSheet, Text, View } from "react-native";
import { Card, Screen, ui } from "@/components/ui";
import { useTheme } from "@/context/theme";

export default function Policy() {
  const { tokens } = useTheme();
  const statStyle = [
    s.statCard,
    {
      borderColor: tokens.border,
      backgroundColor: tokens.surface,
      borderRadius: tokens.radiusLg,
    },
  ];
  const valueStyle = [
    s.statValue,
    {
      color: tokens.accent,
      ...(Platform.OS === "web" ? ({ fontFamily: "var(--font-display)" } as unknown as object) : {}),
    },
  ];
  const labelStyle = [s.statLabel, { color: tokens.inkMuted }];

  return (
    <Screen
      title="Chính sách đặt chỗ SIMULATED"
      eyebrow="QUY ĐỊNH & MINH BẠCH · TRAVELAI"
      subtitle="Tổng hợp quy tắc xác nhận, hoàn hủy và đổi lịch được áp dụng thống nhất trên hệ thống."
    >
      <View style={s.highlights}>
        <View style={statStyle}>
          <Text style={valueStyle}>SIMULATED</Text>
          <Text style={labelStyle}>Mọi giao dịch thanh toán & hoàn tiền</Text>
        </View>
        <View style={statStyle}>
          <Text style={valueStyle}>65% / 35%</Text>
          <Text style={labelStyle}>Hoàn tiền / Phí giữ khi hủy tự nguyện</Text>
        </View>
        <View style={statStyle}>
          <Text style={valueStyle}>20%</Text>
          <Text style={labelStyle}>Phí đổi lịch trên giá đặt ban đầu</Text>
        </View>
      </View>

      <Card>
        <View style={s.chapter}>
          <Text style={[ui.eyebrow, { color: tokens.accent }]}>01 · QUY TRÌNH XÁC NHẬN</Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Trước khi thanh toán</Text>
          <View style={[ui.divider, { backgroundColor: tokens.border }]} />
          <Text style={[ui.text, { color: tokens.ink }]}>
            Bạn cần xem và xác nhận dịch vụ, thời gian, số khách, ghế hoặc
            phòng, tổng tiền và chính sách. Tất cả thanh toán, số dư và hoàn
            tiền đều là SIMULATED.
          </Text>
        </View>
      </Card>

      <Card>
        <View style={s.chapter}>
          <Text style={[ui.eyebrow, { color: tokens.accent }]}>02 · ĐIỀU KIỆN HOÀN TIỀN</Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Hủy đặt chỗ</Text>
          <View style={[ui.divider, { backgroundColor: tokens.border }]} />
          <Text style={[ui.text, { color: tokens.ink }]}>
            Hủy tự nguyện hợp lệ được hoàn 65% số tiền SIMULATED đã thanh toán
            và giữ lại 35% phí SIMULATED. Khi quản trị hủy vì không cung cấp
            được dịch vụ, số tiền SIMULATED được hoàn 100%. Điều kiện và thời
            hạn cụ thể được hiển thị trong đặt chỗ.
          </Text>
        </View>
      </Card>

      <Card>
        <View style={s.chapter}>
          <Text style={[ui.eyebrow, { color: tokens.accent }]}>03 · THAY ĐỔI LỊCH TRÌNH</Text>
          <Text style={[ui.heading, { color: tokens.ink }]}>Đổi lịch</Text>
          <View style={[ui.divider, { backgroundColor: tokens.border }]} />
          <Text style={[ui.text, { color: tokens.ink }]}>
            Đổi lịch thành công có phí SIMULATED bằng 20% số tiền đặt ban đầu.
            Chênh lệch dương chỉ áp dụng cho ngày dịch vụ mới thuộc ngày lễ
            chính thức Việt Nam; không hoàn chênh lệch âm. Tổng tiền và điều
            kiện được hiển thị trước khi xác nhận.
          </Text>
        </View>
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  highlights: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  statCard: {
    flexBasis: 200,
    flexGrow: 1,
    padding: 18,
    borderWidth: 1,
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 13,
    lineHeight: 20,
  },
  chapter: { gap: 10 },
});
