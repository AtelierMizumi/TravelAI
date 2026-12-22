import { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { AdminButton, AdminPanel, adminList } from "@/components/admin/list-ui";
import { useTheme } from "@/context/theme";
import { provinceFor } from "@/services/provinces";
import {
  Action,
  Card,
  ErrorText,
  Field,
  money,
  Nav,
  serviceTime,
  ui,
  useAction,
  ThemedText as Text,
} from "@/components/ui";
import { useResource } from "@/hooks/use-resource";
import { api, operationKey } from "@/services/api";
import type { Booking, CatalogItem, Offer, User } from "@/services/types";
type LegacyBooking = { id: number; userId?: number; userName?: string; tourName?: string; hotelName?: string; bookingDate?: string; checkIn?: string; status?: string; guests?: number; price?: number };
type BookingRow = { key: string; group: string; name: string; kind: "TOUR" | "HOTEL"; province: string; date: string; time: string; customer: string; status: string; guests?: number; current?: Booking; legacy?: LegacyBooking };
function dateParts(value?: string) {
  if (!value) return { date: "", time: "" };
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return { date: value, time: "" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };
  const values = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date).map(part => [part.type, part.value]));
  return { date: `${values.year}-${values.month}-${values.day}`, time: `${values.hour}:${values.minute}` };
}
export function AdminBookings() {
  const { tokens } = useTheme();
  const resource = useResource<Booking[]>("/booking/bookings");
  const legacyTours = useResource<LegacyBooking[]>("/tour-bookings");
  const legacyHotels = useResource<LegacyBooking[]>("/hotel-bookings");
  const offers = useResource<Offer[]>("/booking/admin/offers");
  const tours = useResource<CatalogItem[]>("/admin/catalog/tours");
  const hotels = useResource<CatalogItem[]>("/admin/catalog/hotels");
  const users = useResource<User[]>("/users");
  const [kind, setKind] = useState<"TOUR" | "HOTEL">("TOUR");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [timeFrom, setTimeFrom] = useState("");
  const [timeTo, setTimeTo] = useState("");
  const [province, setProvince] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showProvinces, setShowProvinces] = useState(false);
  const [open, setOpen] = useState("");
  const [selectedBooking, setSelectedBooking] = useState("");
  const rows: BookingRow[] = [];
  for (const booking of resource.data || []) {
    const itinerary = booking.itinerary;
    if (!itinerary || (itinerary.kind !== "TOUR" && itinerary.kind !== "HOTEL")) continue;
    const offer = offers.data?.find(item => item.id === itinerary.selection.offeringId && item.kind === itinerary.kind);
    const catalog = (itinerary.kind === "TOUR" ? tours.data : hotels.data)?.find(item => item.id === offer?.legacyId);
    const owner = users.data?.find(item => item.id === booking.ownerId);
    rows.push({ key: booking.id, group: `offer:${itinerary.selection.offeringId}`, name: itinerary.name, kind: itinerary.kind, province: provinceFor(catalog?.province || catalog?.location) || "", ...dateParts(itinerary.start), customer: owner?.name || `Khách #${booking.ownerId}`, status: booking.status, guests: itinerary.selection.guests, current: booking });
  }
  for (const type of ["TOUR", "HOTEL"] as const) for (const booking of (type === "TOUR" ? legacyTours.data : legacyHotels.data) || []) {
    const name = (type === "TOUR" ? booking.tourName : booking.hotelName) || "Chưa xác định dịch vụ";
    rows.push({ key: `legacy:${type}:${booking.id}`, group: `legacy:${type}:${name}`, name, kind: type, province: "", ...dateParts(type === "TOUR" ? booking.bookingDate : booking.checkIn), customer: booking.userName || (booking.userId ? `Khách #${booking.userId}` : "Chưa có tên"), status: booking.status || "Chưa rõ", guests: booking.guests, legacy: booking });
  }
  const validDate = (value: string) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  const validTime = (value: string) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const valid = validDate(from) && validDate(to) && validTime(timeFrom) && validTime(timeTo) && (!from || !to || from <= to) && (!timeFrom || !timeTo || timeFrom <= timeTo);
  const statuses = [...new Set(rows.filter(row => row.kind === kind && row.status).map(row => row.status))];
  const provinces = [...new Set(rows.filter(row => row.kind === kind && row.province).map(row => row.province))].sort((a,b) => a.localeCompare(b,"vi"));
  const groups = new Map<string, BookingRow[]>();
  for (const row of rows) {
    if (!valid || row.kind !== kind || (statusFilter && row.status !== statusFilter) || !`${row.name} ${row.customer} ${row.key}`.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")) || (province && (province === "unknown" ? !!row.province : row.province !== province)) || (from && (!row.date || row.date < from)) || (to && (!row.date || row.date > to)) || (timeFrom && (!row.time || row.time < timeFrom)) || (timeTo && (!row.time || row.time > timeTo))) continue;
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group)!.push(row);
  }
  const error = resource.error || legacyTours.error || legacyHotels.error || offers.error || tours.error || hotels.error || users.error;
  return <>
    <ErrorText message={error ? `Một số dữ liệu không tải được: ${error}` : ""} />
    <Card><Text style={ui.heading}>Đặt chỗ theo dịch vụ</Text><Text style={adminList.sub}>Chọn tour hoặc khách sạn để xem người đặt. Lọc theo giờ Việt Nam.</Text><View style={ui.row}>{(["TOUR", "HOTEL"] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: kind === value }} onPress={() => { setKind(value); setProvince(""); setStatusFilter(""); setOpen(""); }} style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 10, backgroundColor: kind === value ? tokens.accent : tokens.surfaceAlt }}><Text style={{ color: kind === value ? tokens.onAccent : tokens.accent, fontWeight: "700" }}>{value === "TOUR" ? "Tour" : "Khách sạn"}</Text></Pressable>)}</View>
      <View style={ui.row}><Text style={ui.label}>Trạng thái:</Text>{["", ...statuses].map(value => <Pressable key={value || "all"} accessibilityRole="button" accessibilityState={{ selected: statusFilter === value }} onPress={() => setStatusFilter(value)} style={{ paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: statusFilter === value ? tokens.accentSoft : tokens.surfaceAlt }}><Text style={[adminList.sub, statusFilter === value && { color: tokens.accent, fontWeight: "700" }]}>{value || "Tất cả"}</Text></Pressable>)}</View>
      <Field label="Tìm dịch vụ, người đặt hoặc mã" value={query} onChangeText={setQuery} />
      <View style={ui.row}><AdminButton title={province === "unknown" ? "Chưa xác định tỉnh" : province || "Tất cả tỉnh/thành"} icon="location-outline" onPress={() => setShowProvinces(!showProvinces)} />{!!province && <AdminButton title="Xóa tỉnh" icon="close-outline" onPress={() => setProvince("")} />}</View>
      {showProvinces && <View style={ui.row}>{[...provinces, "unknown"].map(value => <AdminButton key={value} title={value === "unknown" ? "Chưa xác định" : value} icon="location-outline" onPress={() => {setProvince(value);setShowProvinces(false);}} />)}</View>}
      <View style={ui.row}>{[["Từ ngày (YYYY-MM-DD)",from,setFrom],["Đến ngày (YYYY-MM-DD)",to,setTo],["Từ giờ (HH:mm)",timeFrom,setTimeFrom],["Đến giờ (HH:mm)",timeTo,setTimeTo]].map(([label,value,setter]) => <View key={label as string} style={{ minWidth: 160, flexGrow: 1 }}><Field label={label as string} value={value as string} onChangeText={setter as (value: string) => void} placeholder={String(label).includes("ngày") ? "2026-11-16" : "08:30"} /></View>)}</View>
      {!valid && <Text style={ui.error}>Nhập ngày YYYY-MM-DD và giờ HH:mm hợp lệ; điểm bắt đầu phải trước điểm kết thúc.</Text>}
      <Text style={adminList.hint}>Hồ sơ thiếu tỉnh hoặc giờ không xuất hiện khi áp dụng bộ lọc tương ứng.</Text>
    </Card>
    <AdminPanel title={`${groups.size} dịch vụ · ${[...groups.values()].reduce((sum, group) => sum + group.length, 0)} hồ sơ`}>
      {[...groups.entries()].sort((a,b) => a[1][0].name.localeCompare(b[1][0].name,"vi")).map(([key, group]) => <View key={key}><View style={adminList.row}><View style={adminList.body}><Text style={adminList.name}>{group[0].name}</Text><Text style={adminList.sub}>{group[0].province || "Chưa xác định tỉnh/thành"}{group[0].legacy ? " · Hồ sơ cũ" : ""} · {group.length} hồ sơ</Text></View><AdminButton title={open === key ? "Thu gọn" : "Xem người đặt"} icon={open === key ? "chevron-up-outline" : "chevron-down-outline"} onPress={() => { setOpen(open === key ? "" : key); setSelectedBooking(""); }} /></View>
        {open === key && group.map(row => <View key={row.key} style={[adminList.row, { backgroundColor: tokens.surfaceAlt }]}><View style={adminList.body}><Text style={adminList.name}>{row.customer}</Text><Text style={adminList.sub}>{row.date || "Chưa có ngày"} · {row.time || "Chưa có giờ"} · {row.guests ?? "—"} khách · {row.status}</Text><Text selectable style={adminList.hint}>Mã: {row.key}{row.legacy && row.legacy.price != null ? ` · Giá hồ sơ cũ ${money(row.legacy.price)}` : ""}</Text></View>{row.current && <AdminButton title={selectedBooking === row.key ? "Đóng" : "Chi tiết / xử lý"} icon="document-text-outline" onPress={() => setSelectedBooking(selectedBooking === row.key ? "" : row.key)} />}{row.current && selectedBooking === row.key && <View style={{ width: "100%" }}><BookingActions key={`${row.current.id}/${row.current.revision}`} booking={row.current} reload={resource.reload} /></View>}</View>)}
      </View>)}
      {!groups.size && <Text style={adminList.empty}>{resource.loading || legacyTours.loading || legacyHotels.loading ? "Đang tải…" : "Không tìm thấy đặt chỗ phù hợp."}</Text>}
    </AdminPanel>
  </>;
}

function BookingActions({
  booking,
  reload,
}: {
  booking: Booking;
  reload: () => void;
}) {
  const [reason, setReason] = useState("");
  const [release, setRelease] = useState("");
  const [confirm, setConfirm] = useState("");
  const action = useAction();
  const attempt = useRef<{ payload: string; key: string } | null>(null);
  async function mutate(operation: string, body: unknown) {
    const payload = JSON.stringify({ operation, body });
    if (!attempt.current || attempt.current.payload !== payload)
      attempt.current = { payload, key: operationKey() };
    await api(`/booking/bookings/${booking.id}/${operation}`, {
      method: "POST",
      body,
      key: attempt.current.key,
    });
    reload();
  }
  return (
    <Card>
      <Text style={ui.heading}>
        {booking.itinerary.name} · {booking.status}
      </Text>
      <Text style={ui.text}>
        Khách #{booking.ownerId} · {serviceTime(booking.itinerary.start)} ·{" "}
        {money(booking.totalPaid)}
      </Text>
      <Nav href={{ pathname: "/bookings/[id]", params: { id: booking.id } }}>
        Chi tiết và lịch sử
      </Nav>
      <Field
        label="Lý do xử lý"
        multiline
        value={reason}
        onChangeText={setReason}
      />
      <Field
        label="Nhập ID đặt chỗ để xác nhận thao tác"
        value={confirm}
        onChangeText={setConfirm}
        autoCapitalize="none"
      />
      <Text selectable style={ui.text}>
        {booking.id}
      </Text>
      <ErrorText message={action.error} />
      {booking.status === "CONFIRMED" && (
        <>
          <Action
            secondary
            title="Hủy do không cung cấp dịch vụ, hoàn 100% SIMULATED"
            disabled={action.busy || !reason.trim() || confirm !== booking.id}
            onPress={() =>
              action.run(() =>
                mutate("cancel", {
                  reason: "SERVICE_UNAVAILABLE",
                  description: reason,
                }),
              )
            }
          />
          <Text style={ui.label}>Phân bổ hiện tại</Text>
          {(booking.itinerary.resources || []).map(resource => <Text key={resource.key} selectable style={adminList.sub}>{resource.key} · {resource.quantity} chỗ · {serviceTime(resource.start)}</Text>)}
          <Field
            label="Resource key tương lai có thể bán lại, mỗi key một dòng (để trống để giữ phân bổ)"
            multiline
            value={release}
            onChangeText={setRelease}
          />
          <Action
            secondary
            title="Ghi nhận no-show, hoàn 0 SIMULATED"
            disabled={action.busy || !reason.trim() || confirm !== booking.id}
            onPress={() =>
              action.run(() =>
                mutate("no-show", {
                  reason,
                  releaseResources: release
                    .split("\n")
                    .map((value) => value.trim())
                    .filter(Boolean),
                }),
              )
            }
          />
        </>
      )}
      {booking.status === "NO_SHOW" && (
        <Action
          title="Sửa no-show, khôi phục đủ chỗ"
          disabled={action.busy || !reason.trim() || confirm !== booking.id}
          onPress={() =>
            action.run(() => mutate("correct-no-show", { reason }))
          }
        />
      )}
    </Card>
  );
}
