import { DateField } from "@/components/date-field";
import { validStay } from "@/services/calendar";
import { useRealtime } from "@/hooks/use-realtime";
import { operationAttempt } from "@/services/attempt";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, Switch, View } from "react-native";
import {
  Action,
  Card,
  ErrorText,
  Field,
  money,
  serviceTime,
  ui,
  useAction,
  ThemedText as Text,
} from "@/components/ui";
import { api, operationKey } from "@/services/api";
import { useMembership } from "@/context/membership";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { computeMemberPrice, getTierPalette } from "@/services/monetization-helpers";
import type { Booking, Offer, Review, Selection } from "@/services/types";

export function BookingForm({
  offer,
  current,
}: {
  offer: Offer;
  current?: Booking;
}) {
  const { mode, tokens } = useTheme();
  const membership = useMembership();
  const palette = getTierPalette(membership.tier, mode);
  const old = current?.itinerary.selection;
  const [now] = useState(() => Date.now());
  const [departure, setDeparture] = useState(old?.departure || "");
  const [checkIn, setCheckIn] = useState(old?.checkIn || "");
  const [checkOut, setCheckOut] = useState(old?.checkOut || "");
  const [guests, setGuests] = useState(String(old?.guests || 1));
  const [seats, setSeats] = useState<string[]>(old?.seats || []);
  const [roomGuests, setRoomGuests] = useState<Record<string, number>>(
    old?.roomGuests || {},
  );
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const action = useAction();
  const attempt = useRef<{ payload: string; key: string } | null>(null);
  const availability = useResource<Record<string, number>>(
    `/booking/offers/${encodeURIComponent(offer.id)}/availability${current ? `?bookingId=${encodeURIComponent(current.id)}` : ""}`,
    10_000,
  );
  const selectedDeparture = offer.departures?.find(
    (item) => item.start === departure,
  );
  function roomOccupied(roomId: string) {
    if (!checkIn || !checkOut || checkOut <= checkIn) return false;
    const prefix = `${offer.id}|R|${roomId}|`;
    return Object.entries(availability.data || {}).some(([key, used]) => {
      const date = key.slice(prefix.length);
      return (
        key.startsWith(prefix) && used > 0 && date >= checkIn && date < checkOut
      );
    });
  }
  useRealtime(availability.reload, `/topic/inventory/${offer.id}`);
  async function review() {
    const selection: Selection = {
      offeringId: offer.id,
      bookingId: current?.id,
      bookingRevision: current?.revision,
      departure: offer.kind === "TOUR" ? departure : undefined,
      checkIn: offer.kind === "HOTEL" ? checkIn : undefined,
      checkOut: offer.kind === "HOTEL" ? checkOut : undefined,
      guests: Number(guests),
      seats,
      roomGuests,
      replacementRooms: pairs,
    };
    attempt.current = operationAttempt(
      attempt.current,
      selection,
      operationKey,
    );
    const result = await api<Review>("/booking/reviews", {
      method: "POST",
      body: selection,
      key: attempt.current.key,
    });
    router.push({
      pathname: "/booking/payment",
      params: { review: result.id },
    });
  }

  const guestCount =
    Number.isInteger(Number(guests)) && Number(guests) > 0
      ? Number(guests)
      : 0;
  const stayNights =
    offer.kind === "HOTEL" && validStay(checkIn, checkOut)
      ? Math.max(
          1,
          Math.round(
            (new Date(checkOut).getTime() - new Date(checkIn).getTime()) /
              86_400_000,
          ),
        )
      : 0;
  const selectedRoomNumbers = Object.keys(roomGuests)
    .map(
      (roomId) =>
        offer.rooms?.find((room) => room.id === roomId)?.number || roomId,
    )
    .filter(Boolean);
  const estimatedSubtotal =
    offer.kind === "TOUR"
      ? selectedDeparture
        ? selectedDeparture.price * guestCount
        : 0
      : stayNights > 0
        ? Object.keys(roomGuests).reduce(
            (sum, roomId) =>
              sum +
              (offer.rooms?.find((room) => room.id === roomId)?.price || 0) *
                stayNights,
            0,
          )
        : 0;

  return (
    <Card>
      <View style={s.header}>
        <Text style={ui.eyebrow}>
          {current ? "ĐỔI LỊCH ĐẶT CHỖ" : "VÉ HÀNH TRÌNH · ĐẶT DỊCH VỤ"}
        </Text>
        <Text style={ui.heading}>
          {current ? "Chọn lịch và chỗ mới" : "Chọn lịch và chỗ"}
        </Text>
      </View>

      {current && (
        <View
          style={[
            s.noticeBox,
            {
              backgroundColor: tokens.surfaceAlt,
              borderColor: tokens.border,
              borderRadius: tokens.radiusMd,
            },
          ]}
        >
          <Text style={[ui.text, { color: tokens.ink }]}>
            Lịch hiện tại {serviceTime(current.itinerary.start)}. Số người được
            giữ nguyên {old?.guests}.{" "}
            {membership.waiveFirstRescheduleFee && current.revision === 1
              ? "💎 Đặc quyền Explorer VIP: Bạn được MIỄN PHÍ 100% phí đổi lịch lần đầu!"
              : "Phí đổi lịch bằng 20% số tiền đặt ban đầu."}{" "}
            Chênh lệch dương chỉ áp dụng ngày lễ Việt Nam. Chênh lệch âm
            không được hoàn.
          </Text>
        </View>
      )}

      {!current && membership.isPremium && (
        <View
          style={{
            backgroundColor: palette.cardBg,
            borderColor: palette.cardBorder,
            borderWidth: 1.5,
            borderRadius: tokens.radiusMd,
            padding: 12,
          }}
        >
          <Text style={{ color: palette.priceText, fontWeight: "800", fontSize: 14, lineHeight: 21 }}>
            {membership.badge} Đặc quyền {membership.planName}: Giá bên dưới sẽ tự động giảm thêm {membership.discountPercent}% khi sang bước thanh toán!
          </Text>
        </View>
      )}

      <View
        style={[
          s.summaryStrip,
          {
            backgroundColor: tokens.surfaceAlt,
            borderColor: tokens.border,
            borderRadius: tokens.radiusMd,
          },
        ]}
      >
        <Text style={[s.summaryEyebrow, { color: tokens.accent }]}>TÓM TẮT ĐẶT CHỖ</Text>
        <Text style={[s.summaryTitle, { color: tokens.ink }]}>{offer.name}</Text>
        <View style={s.summaryRows}>
          <View style={s.summaryRow}>
            <Text style={[s.summaryKey, { color: tokens.inkMuted }]}>Số khách</Text>
            <Text style={[s.summaryVal, { color: tokens.ink }]}>
              {guestCount > 0 ? `${guestCount} khách` : "Chưa hợp lệ"}
            </Text>
          </View>
          {offer.kind === "TOUR" ? (
            <>
              <View style={s.summaryRow}>
                <Text style={[s.summaryKey, { color: tokens.inkMuted }]}>Khởi hành</Text>
                <Text style={[s.summaryVal, { color: tokens.ink }]}>
                  {selectedDeparture
                    ? serviceTime(selectedDeparture.start)
                    : "Chưa chọn lịch"}
                </Text>
              </View>
              <View style={s.summaryRow}>
                <Text style={[s.summaryKey, { color: tokens.inkMuted }]}>Ghế đã chọn</Text>
                <Text style={[s.summaryVal, { color: tokens.ink }]}>
                  {seats.length ? seats.join(", ") : "Chưa chọn"}
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={s.summaryRow}>
                <Text style={[s.summaryKey, { color: tokens.inkMuted }]}>Lưu trú</Text>
                <Text style={[s.summaryVal, { color: tokens.ink }]}>
                  {stayNights > 0
                    ? `${checkIn} → ${checkOut} (${stayNights} đêm)`
                    : "Chưa chọn ngày"}
                </Text>
              </View>
              <View style={s.summaryRow}>
                <Text style={[s.summaryKey, { color: tokens.inkMuted }]}>Phòng đã chọn</Text>
                <Text style={[s.summaryVal, { color: tokens.ink }]}>
                  {selectedRoomNumbers.length
                    ? `Phòng ${selectedRoomNumbers.join(", ")}`
                    : "Chưa chọn phòng"}
                </Text>
              </View>
            </>
          )}
          <View style={[s.summaryRow, s.summaryTotalRow, { borderTopColor: tokens.border }]}>
            <Text style={[s.summaryTotalKey, { color: tokens.ink }]}>Tạm tính tham khảo</Text>
            <Text style={[s.summaryTotalVal, { color: tokens.accent }]}>
              {estimatedSubtotal > 0
                ? !current && membership.isPremium
                  ? `${money(computeMemberPrice(estimatedSubtotal, membership.discountPercent).memberPrice)} (${membership.badge})`
                  : money(estimatedSubtotal)
                : "—"}
            </Text>
          </View>
        </View>
      </View>
      <Field
        label="Số khách"
        value={guests}
        onChangeText={setGuests}
        keyboardType="number-pad"
        editable={!current}
      />

      {offer.kind === "TOUR" ? (
        <View style={s.stepBlock}>
          <Text style={ui.label}>Lịch khởi hành có thể chọn</Text>
          <Text style={ui.muted}>
            Chọn một ngày để xem giá và tình trạng giữ chỗ. Giá dưới đây là
            SIMULATED VND.
          </Text>
          <View style={s.listGap}>
            {offer.departures
              ?.filter((item) => new Date(item.start).getTime() > now)
              .map((item) => {
                const mp = computeMemberPrice(item.price, current ? 0 : membership.discountPercent);
                const priceLabel = mp.hasDiscount
                  ? `${money(mp.memberPrice)}/khách (Giá ${membership.badge} -${membership.discountPercent}%, gốc ${money(item.price)})`
                  : `${money(item.price)}/khách`;
                return (
                  <Action
                    key={item.start}
                    secondary={departure !== item.start}
                    title={`${departure === item.start ? "✓ " : ""}${serviceTime(item.start)} · ${priceLabel}`}
                    onPress={() => {
                      setDeparture(item.start);
                      setSeats([]);
                    }}
                  />
                );
              })}
          </View>
          {!!selectedDeparture?.seats?.length && (
            <View style={{ gap: 8 }}>
              <Text style={ui.label}>Sơ đồ ghế</Text>
              <View style={ui.row}>
                {selectedDeparture.seats.map((seat) => {
                  const resource = `${offer.id}|T|${departure}|${seat}`;
                  const retained =
                    current?.itinerary.start === departure &&
                    old?.seats?.includes(seat);
                  const occupied =
                    (availability.data?.[resource] || 0) > 0 && !retained;
                  return (
                    <Action
                      key={seat}
                      disabled={occupied}
                      secondary={!seats.includes(seat)}
                      title={`Ghế ${seat}${occupied ? " · đã giữ" : ""}`}
                      onPress={() =>
                        setSeats((value) =>
                          value.includes(seat)
                            ? value.filter((item) => item !== seat)
                            : [...value, seat],
                        )
                      }
                    />
                  );
                })}
              </View>
            </View>
          )}
          {selectedDeparture && !selectedDeparture.seats?.length && (
            <Text style={ui.muted}>
              Sức chứa {selectedDeparture.capacity}. Chỗ đã giữ{" "}
              {availability.data?.[`${offer.id}|T|${departure}`] || 0}. Server
              kiểm tra lại trước thanh toán.
            </Text>
          )}
        </View>
      ) : (
        <View style={s.stepBlock}>
          <DateField
            label="Ngày nhận phòng"
            value={checkIn}
            min={new Date().toLocaleDateString("sv-SE", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
            onChange={(value) => {
              setCheckIn(value);
              if (checkOut && checkOut <= value) setCheckOut("");
              setRoomGuests({});
              setPairs({});
            }}
          />
          <DateField
            label="Ngày trả phòng"
            value={checkOut}
            min={
              checkIn ||
              new Date().toLocaleDateString("sv-SE", {
                timeZone: "Asia/Ho_Chi_Minh",
              })
            }
            onChange={(value) => {
              setCheckOut(value);
              setRoomGuests({});
              setPairs({});
            }}
          />
          {!!checkIn && !!checkOut && !validStay(checkIn, checkOut) && (
            <Text style={ui.error}>
              Ngày trả phòng phải sau ngày nhận phòng ít nhất một đêm.
            </Text>
          )}
          <Text style={ui.muted}>
            Nhận phòng {offer.checkInTime}, trả phòng {offer.checkOutTime}, múi
            giờ Asia/Ho_Chi_Minh. Server kiểm tra từng đêm phòng trước khi tạo
            lượt xem lại.
          </Text>
          {offer.rooms?.map((room) => (
            <View
              key={room.id}
              style={[
                s.roomCard,
                {
                  borderColor: room.id in roomGuests ? tokens.accent : tokens.border,
                  backgroundColor: tokens.surface,
                  borderRadius: tokens.radiusMd,
                },
              ]}
            >
              <View style={ui.row}>
                <Switch
                  value={room.id in roomGuests}
                  trackColor={{ false: tokens.border, true: tokens.accent }}
                  disabled={
                    !validStay(checkIn, checkOut) || roomOccupied(room.id)
                  }
                  accessibilityLabel={`Chọn phòng ${room.number}`}
                  onValueChange={(selected) => {
                    setRoomGuests((value) => {
                      const next = { ...value };
                      if (selected) {
                        next[room.id] = Math.min(
                          room.maxGuests,
                          Math.max(
                            1,
                            Number(guests) -
                              Object.values(value).reduce(
                                (sum, count) => sum + count,
                                0,
                              ),
                          ),
                        );
                      } else {
                        delete next[room.id];
                      }
                      return next;
                    });
                    setPairs((value) => {
                      const next = { ...value };
                      delete next[room.id];
                      return next;
                    });
                  }}
                />
                <Text style={[ui.text, { flex: 1, color: tokens.ink }]}>
                  Phòng {room.number} · tối đa {room.maxGuests} khách ·{" "}
                  {!current && membership.isPremium
                    ? `${money(computeMemberPrice(room.price, membership.discountPercent).memberPrice)}/đêm (${membership.badge} -${membership.discountPercent}%, gốc ${money(room.price)})`
                    : `${money(room.price)}/đêm`}{" "}
                  ·{" "}
                  {roomOccupied(room.id)
                    ? "Đã có phòng được giữ trong khoảng ngày chọn"
                    : "Server chưa ghi nhận xung đột phòng với khoảng ngày chọn"}
                </Text>
              </View>
              {room.id in roomGuests && (
                <View style={[s.roomExtra, { borderTopColor: tokens.border }]}>
                  <Field
                    label={`Khách phòng ${room.number}`}
                    keyboardType="number-pad"
                    value={String(roomGuests[room.id])}
                    onChangeText={(value) =>
                      setRoomGuests((rooms) => ({
                        ...rooms,
                        [room.id]: Number(value),
                      }))
                    }
                  />
                  {current && (
                    <View style={{ gap: 8 }}>
                      <Text style={ui.muted}>
                        Ghép với phòng cũ để so giá từng đêm. Hiện chọn{" "}
                        {pairs[room.id] || "phòng bổ sung"}.
                      </Text>
                      <Action
                        secondary
                        title="Phòng bổ sung, không ghép"
                        onPress={() =>
                          setPairs((value) => {
                            const next = { ...value };
                            delete next[room.id];
                            return next;
                          })
                        }
                      />
                      {Object.keys(old?.roomGuests || {}).map((previous) => (
                        <Action
                          secondary={pairs[room.id] !== previous}
                          key={previous}
                          title={`Ghép phòng cũ ${offer.rooms.find((item) => item.id === previous)?.number || previous}`}
                          onPress={() =>
                            setPairs((value) => ({
                              ...value,
                              [room.id]: previous,
                            }))
                          }
                        />
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      <ErrorText message={availability.error || action.error} />
      <Action
        title="Kiểm tra chỗ và xem lại thanh toán"
        disabled={
          action.busy ||
          availability.loading ||
          !Number.isInteger(Number(guests)) ||
          Number(guests) < 1 ||
          (offer.kind === "TOUR"
            ? !selectedDeparture
            : !validStay(checkIn, checkOut) ||
              Object.keys(roomGuests).length === 0 ||
              Object.entries(roomGuests).some(
                ([id, value]) =>
                  !Number.isInteger(value) ||
                  value < 1 ||
                  value >
                    (offer.rooms?.find((room) => room.id === id)?.maxGuests ||
                      0),
              ) ||
              Object.values(roomGuests).reduce(
                (sum, count) => sum + count,
                0,
              ) !== Number(guests))
        }
        onPress={() => action.run(review)}
      />
    </Card>
  );
}

const s = StyleSheet.create({
  header: { gap: 4 },
  noticeBox: { padding: 14, borderWidth: 1 },
  summaryStrip: { padding: 16, borderWidth: 1, gap: 8 },
  summaryEyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 1.4 },
  summaryTitle: { fontSize: 16, fontWeight: "700" },
  summaryRows: { gap: 6 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  summaryKey: { fontSize: 13 },
  summaryVal: { fontSize: 13, fontWeight: "600", textAlign: "right", flexShrink: 1 },
  summaryTotalRow: { marginTop: 4, paddingTop: 8, borderTopWidth: 1 },
  summaryTotalKey: { fontSize: 13, fontWeight: "700" },
  summaryTotalVal: { fontSize: 14, fontWeight: "800" },
  stepBlock: { gap: 12 },
  listGap: { gap: 8 },
  roomCard: { padding: 16, borderWidth: 1, gap: 12 },
  roomExtra: { paddingTop: 12, borderTopWidth: 1, gap: 10 },
});
