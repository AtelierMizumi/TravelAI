import { useState } from "react";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AdminButton } from "@/components/admin/list-ui";
import { Action, Card, ErrorText, Field, ui, useAction, ThemedText as Text } from "@/components/ui";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import { clearHeroSyncCache } from "@/services/hero-sync";
import type { CatalogItem, Place, ImmersiveScene } from "@/services/types";
import { provinceFor, provinces } from "@/services/provinces";
type Kind = "tours" | "hotels" | "places";
export function AdminCatalog({ kind }: { kind: Kind }) {
  const { tokens } = useTheme();
  const resource = useResource<(CatalogItem & Place)[]>(kind === "places" ? "/places" : `/admin/catalog/${kind}`);
  const [selected, setSelected] = useState<(CatalogItem & Place) | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("");
  const [showProvinces, setShowProvinces] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState(0);
  const availableProvinces = [...new Set((resource.data || []).map(item => provinceFor(item.province || item.location)).filter((value): value is string => !!value))].sort((a,b) => a.localeCompare(b, "vi"));
  const validPrice = !maxPrice.trim() || (Number.isFinite(Number(maxPrice)) && Number(maxPrice) >= 0);
  const filtered = (resource.data || []).filter(item => `${item.name || ""} ${item.location || ""} ${item.province || ""}`.toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi")) && (!provinceFilter || provinceFor(item.province || item.location) === provinceFilter) && (!statusFilter || item.status === statusFilter) && (kind === "places" || (validPrice && (!maxPrice.trim() || (item.price != null && item.price <= Number(maxPrice))) && (!minRating || (item.rating != null && item.rating >= minRating)))));
  return (
    <>
      <ErrorText message={resource.error} />
      <View style={{ alignItems: "flex-start" }}><AdminButton title={kind === "tours" ? "Thêm tour" : kind === "hotels" ? "Thêm khách sạn" : "Thêm địa điểm"} icon="add-outline" tone="primary" onPress={() => {setSelected(null);setCreating(true);}} /></View>
      {(creating || selected) && (
        <CatalogEditor
          key={selected?.id || "new"}
          kind={kind}
          item={selected}
          done={() => {
            setSelected(null);
            setCreating(false);
            resource.reload();
          }}
        />
      )}
      <View style={[catalogStyles.panel, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <View style={[catalogStyles.panelHead, { borderBottomColor: tokens.border }]}><View><Text style={[catalogStyles.title, { color: tokens.ink }]}>Danh sách {kind === "hotels" ? "khách sạn" : kind === "tours" ? "tour" : "địa điểm"}</Text><Text style={[catalogStyles.hint, { color: tokens.inkMuted }]}>{filtered.length} kết quả</Text></View><View style={{ minWidth: 180, flexGrow: 1, maxWidth: 350 }}><Field label="Tìm theo tên hoặc địa điểm" value={search} onChangeText={setSearch} /></View></View>
        <View style={[catalogStyles.filterBox, { borderBottomColor: tokens.border }]}><View style={ui.row}><AdminButton title={provinceFilter || "Tất cả tỉnh/thành"} icon="location-outline" onPress={() => setShowProvinces(!showProvinces)} />{!!provinceFilter && <AdminButton title="Xóa tỉnh" icon="close-outline" onPress={() => setProvinceFilter("")} />}{kind !== "places" && <>{["", "active", "inactive"].map(value => <Pressable accessibilityRole="button" accessibilityState={{ selected: statusFilter === value }} key={value || "all"} onPress={() => setStatusFilter(value)} style={[catalogStyles.filterChip, { backgroundColor: statusFilter === value ? tokens.accentSoft : tokens.surfaceAlt }]}><Text style={[catalogStyles.statusText, { color: statusFilter === value ? tokens.accent : tokens.inkMuted }]}>{value === "active" ? "Hoạt động" : value === "inactive" ? "Ngừng hoạt động" : "Tất cả trạng thái"}</Text></Pressable>)}</>}</View>
          {showProvinces && <ScrollView nestedScrollEnabled style={{ maxHeight: 150 }}><View style={ui.row}>{availableProvinces.map(value => <Pressable key={value} accessibilityRole="button" onPress={() => { setProvinceFilter(value); setShowProvinces(false); }} style={[catalogStyles.filterChip, { backgroundColor: tokens.surfaceAlt }]}><Text style={[catalogStyles.statusText, { color: tokens.inkMuted }]}>{value}</Text></Pressable>)}</View></ScrollView>}
          {kind !== "places" && <View style={ui.row}><View style={{ minWidth: 180, flexGrow: 1, maxWidth: 260 }}><Field label="Giá tối đa · SIMULATED VND" value={maxPrice} onChangeText={setMaxPrice} keyboardType="numeric" /></View><View style={{ gap: 6 }}><Text style={ui.label}>Điểm danh mục tối thiểu</Text><View style={ui.row}>{[0, 3, 4, 5].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: minRating === value }} onPress={() => setMinRating(value)} style={[catalogStyles.filterChip, { backgroundColor: minRating === value ? tokens.accentSoft : tokens.surfaceAlt }]}><Text style={[catalogStyles.statusText, { color: minRating === value ? tokens.accent : tokens.inkMuted }]}>{value ? `${value}+ ★` : "Tất cả"}</Text></Pressable>)}</View></View></View>}
          {!validPrice && <Text style={ui.error}>Giá tối đa phải là số không âm.</Text>}
        </View>
        {resource.loading && <Text style={[catalogStyles.empty, { color: tokens.inkMuted }]}>Đang tải dữ liệu…</Text>}
        {!resource.loading && !filtered.length && <Text style={[catalogStyles.empty, { color: tokens.inkMuted }]}>Không tìm thấy kết quả phù hợp.</Text>}
        {filtered.map(item => <View key={item.id} style={[catalogStyles.itemRow, { borderBottomColor: tokens.border }]}><View style={[catalogStyles.itemIcon, { backgroundColor: tokens.accentSoft }]}><Ionicons name={kind === "hotels" ? "bed-outline" : kind === "tours" ? "compass-outline" : "location-outline"} size={20} color={tokens.accent} /></View><View style={catalogStyles.itemInfo}><Text style={[catalogStyles.itemName, { color: tokens.ink }]}>{item.name}</Text><Text style={[catalogStyles.hint, { color: tokens.inkMuted }]}>{item.location || item.province || "Chưa xác định địa điểm"} · ID {item.id}</Text></View>{kind !== "places" && <View style={catalogStyles.itemMeta}><Text style={[catalogStyles.itemName, { color: tokens.ink }]}>{typeof item.price === "number" ? `${item.price.toLocaleString("vi-VN")} VND · SIMULATED` : "—"}</Text><Text style={[catalogStyles.hint, { color: tokens.inkMuted }]}>{item.status === "active" ? "Đang hoạt động" : item.status === "inactive" ? "Ngừng hoạt động" : item.status || "Chưa xác định"}</Text></View>}<Pressable accessibilityRole="button" accessibilityLabel={`Chỉnh sửa ${item.name}`} onPress={() => {setSelected(item);setCreating(false);}} style={[catalogStyles.edit, { backgroundColor: tokens.accentSoft }]}><Text style={[catalogStyles.editText, { color: tokens.accent }]}>Chỉnh sửa</Text></Pressable></View>)}
      </View>
    </>
  );
}
function CatalogEditor({
  kind,
  item,
  done,
}: {
  kind: Kind;
  item: (CatalogItem & Place) | null;
  done: () => void;
}) {
  const { tokens } = useTheme();
  const [scenes] = useState<ImmersiveScene[]>(item?.scenes || []);
  const [name, setName] = useState(item?.name || "");
  const [location, setLocation] = useState(item?.location || "");
  const [province, setProvince] = useState(item?.province || "");
  const [choosingProvince, setChoosingProvince] = useState(false);
  const [heroOrder, setHeroOrder] = useState(
    item?.heroOrder != null ? String(item.heroOrder) : "",
  );
  const [heroTagline, setHeroTagline] = useState(item?.heroTagline || "");
  const [heroAccent, setHeroAccent] = useState(item?.heroAccent || "");
  const [description, setDescription] = useState(item?.description || "");
  const [image, setImage] = useState(item?.image || item?.imageUrl || "");
  const [price, setPrice] = useState(item ? String(item.price ?? "") : "");
  const [rating, setRating] = useState(item ? String(item.rating ?? "") : "");
  const [capacity, setCapacity] = useState(
    item
      ? String(kind === "hotels" ? (item.rooms ?? "") : (item.maxGuests ?? ""))
      : "",
  );
  const [duration, setDuration] = useState(
    item ? String(item.durationDays ?? "") : "",
  );
  const [status, setStatus] = useState(item?.status || "active");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const action = useAction();
  async function chooseImage() {
    const selection = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (selection.canceled) return;
    const asset = selection.assets[0];
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > 800) context.resize(asset.width >= asset.height ? { width: 800, height: null } : { width: null, height: 800 });
    const rendered = await context.renderAsync();
    const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.65, base64: true });
    if (!result.base64 || result.base64.length > 1_330_000) throw new Error("Ảnh quá lớn, vui lòng chọn ảnh khác.");
    setImage(`data:image/jpeg;base64,${result.base64}`);
  }
  return (
    <Card>
      <Field label="Tên" value={name} onChangeText={setName} />
      {kind === "places" && (
        <>
          <Action
            secondary
            title={
              province
                ? `Tỉnh/thành: ${province}`
                : "Chọn tỉnh/thành cho Hero & Khám phá"
            }
            onPress={() => setChoosingProvince(!choosingProvince)}
          />
          {choosingProvince && (
            <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
              <View style={ui.row}>
                {["", ...Object.keys(provinces)].map((value) => (
                  <Pressable
                    accessibilityRole="button"
                    key={value || "none"}
                    onPress={() => {
                      setProvince(value);
                      setChoosingProvince(false);
                    }}
                    style={{ padding: 10 }}
                  >
                    <Text style={ui.link}>{value || "Chưa xác định"}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}
          <Field
            label="Thứ tự Hero (tùy chọn, ví dụ 1, 2, 3)"
            keyboardType="number-pad"
            value={heroOrder}
            onChangeText={setHeroOrder}
          />
          <Field
            label="Màu nhấn Hero (mã hex, ví dụ #F2B863)"
            value={heroAccent}
            onChangeText={setHeroAccent}
          />
          <Field
            label="Câu dẫn ngắn Hero (tùy chọn)"
            value={heroTagline}
            onChangeText={setHeroTagline}
          />
        </>
      )}
      {kind !== "places" && (
        <>
          <Field label="Địa điểm" value={location} onChangeText={setLocation} />
          {kind === "hotels" && (
            <>
              <Action
                secondary
                title={
                  province
                    ? `Tỉnh/thành: ${province}`
                    : "Chọn tỉnh/thành hiện tại"
                }
                onPress={() => setChoosingProvince(!choosingProvince)}
              />
              {choosingProvince && (
                <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                  <View style={ui.row}>
                    {["", ...Object.keys(provinces)].map((value) => (
                      <Pressable
                        accessibilityRole="button"
                        key={value || "none"}
                        onPress={() => {
                          setProvince(value);
                          setChoosingProvince(false);
                        }}
                        style={{ padding: 10 }}
                      >
                        <Text style={ui.link}>{value || "Chưa xác định"}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              )}
            </>
          )}
          <Field
            label="Giá danh mục SIMULATED VND"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />
          <Field
            label="Đánh giá"
            keyboardType="numeric"
            value={rating}
            onChangeText={setRating}
          />
          <Field
            label={
              kind === "hotels" ? "Số phòng trong danh mục" : "Số khách tối đa"
            }
            keyboardType="number-pad"
            value={capacity}
            onChangeText={setCapacity}
          />
          {kind === "tours" && (
            <Field
              label="Thời lượng ngày"
              keyboardType="number-pad"
              value={duration}
              onChangeText={setDuration}
            />
          )}
          <Text style={ui.label}>Trạng thái dịch vụ</Text>
          <View style={ui.row}>{["active", "inactive"].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: status === value }} onPress={() => setStatus(value)} style={[catalogStyles.statusButton, { borderColor: tokens.border }, status === value && { backgroundColor: tokens.accent, borderColor: tokens.accent }]}><Text style={[catalogStyles.statusText, { color: status === value ? tokens.onAccent : tokens.inkMuted }]}>{value === "active" ? "Đang hoạt động" : "Ngừng hoạt động"}</Text></Pressable>)}</View>
        </>
      )}
      <Field
        label="Mô tả"
        value={description}
        onChangeText={setDescription}
        multiline
      />
      <Text style={ui.heading}>Ảnh đại diện</Text>
      {!!image && <Image source={{ uri: image }} contentFit="contain" style={ui.image} />}
      <Action secondary title={image ? "Chọn ảnh khác" : "Chọn ảnh từ thiết bị"} disabled={action.busy} onPress={() => action.run(chooseImage)} />
      {!!image && <Action secondary title="Bỏ ảnh" disabled={action.busy} onPress={() => setImage("")} />}
      <Text style={ui.text}>Ảnh được nén và lưu khi bạn nhấn Lưu.</Text>
      <Text style={ui.text}>
        Lịch bán và phòng/ghế thực tế được cấu hình riêng trong mục Chính sách
        và tồn chỗ, liên kết bằng ID danh mục này.
      </Text>
      <ErrorText message={action.error} />
      <Action
        title="Lưu"
        disabled={action.busy || !name.trim()}
        onPress={() =>
          action.run(async () => {
            const parsedHeroOrder =
              heroOrder.trim() && Number.isFinite(Number(heroOrder.trim()))
                ? Math.trunc(Number(heroOrder.trim()))
                : null;
            const body =
              kind === "places"
                ? {
                    name,
                    province: province || null,
                    heroOrder: parsedHeroOrder,
                    heroTagline: heroTagline.trim() || null,
                    heroAccent: heroAccent.trim() || null,
                    description,
                    imageUrl: image,
                    scenes,
                  }
                : {
                    name,
                    ...(kind === "hotels" ? { scenes } : {}),
                    location,
                    province,
                    description,
                    image,
                    price: Number(price),
                    rating: Number(rating),
                    rooms: Number(capacity),
                    maxGuests: Number(capacity),
                    durationDays: Number(duration),
                    status,
                  };
            await api(item ? `/${kind}/${item.id}` : `/${kind}`, {
              method: item ? "PUT" : "POST",
              body,
            });
            clearHeroSyncCache();
            done();
          })
        }
      />
      {item && (
        <Action
          secondary
          title={confirmDelete ? "Xác nhận xóa" : "Xóa"}
          disabled={action.busy}
          onPress={() =>
            confirmDelete
              ? action.run(async () => {
                  await api(`/${kind}/${item.id}`, { method: "DELETE" });
                  done();
                })
              : setConfirmDelete(true)
          }
        />
      )}
      <Action secondary title="Đóng" onPress={done} />
    </Card>
  );
}

const catalogStyles = StyleSheet.create({
  filterBox: { padding: 16, gap: 12, borderBottomWidth: 1 }, filterChip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  panel: { borderWidth: 1, borderRadius: 20, overflow: "hidden" },
  panelHead: { padding: 20, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, borderBottomWidth: 1 },
  title: { fontWeight: "800", fontSize: 17 }, hint: { fontSize: 12, marginTop: 5 }, empty: { padding: 24, textAlign: "center" },
  itemRow: { padding: 16, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12, borderBottomWidth: 1 }, itemIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" }, itemInfo: { flexGrow: 1, flexBasis: 180 }, itemMeta: { flexGrow: 1, flexBasis: 155 }, itemName: { fontSize: 14, fontWeight: "700" },
  edit: { borderRadius: 11, paddingHorizontal: 14, paddingVertical: 10 }, editText: { fontWeight: "700", fontSize: 13 }, statusButton: { borderWidth: 1, borderRadius: 11, padding: 12 }, statusText: { fontWeight: "700", fontSize: 13 },
});
