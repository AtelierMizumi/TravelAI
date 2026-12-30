import { MotionEntry } from "@/components/motion-entry";
import { MotionScroll } from "@/components/motion-scroll";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect } from "expo-router";
import { api } from "@/services/api";
import type { Place } from "@/services/types";
import * as Linking from "expo-linking";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
  Text,
  View,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/context/theme";
import { CapturePhoto } from "@/components/capture-photo";
import { ImageCropper } from "@/components/image-cropper";
import { LiveScan } from "@/components/live-scan";
import { createRecognitionSession, type RecognitionResult } from "@/services/recognition";
import { searchPlaces } from "@/services/place-search";
import { suggestedPlaceQuery } from "@/services/suggestion";
import type { TravelThemeTokens } from "@/services/theme-tokens";
import type { CropRect, CropView } from "@/services/imageCrop";
import { measureImage, prepareImage, type Photo } from "@/services/prepareImage";

export default function RecognitionScreen() {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const styles = useMemo(() => makeStyles(tokens), [tokens]);
  const [uri, setUri] = useState<string | null>(null);
  // The untouched photo: every crop starts from it, so adjusting twice never loses detail.
  const [original, setOriginal] = useState<Photo | null>(null);
  const [cropPhoto, setCropPhoto] = useState<Photo | null>(null);
  const [cropView, setCropView] = useState<CropView | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RecognitionResult | null>(null);
  const [matchedPlace, setMatchedPlace] = useState<Place | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [placeQuery, setPlaceQuery] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [placeError, setPlaceError] = useState("");
  const [placesBusy, setPlacesBusy] = useState(false);
  const [showLiveScan, setShowLiveScan] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const [recognitionSession] = useState(createRecognitionSession);

  useEffect(() => () => pending.current?.abort(), []);
  useFocusEffect(useCallback(() => () => {
    pending.current?.abort();
    setShowCamera(false);
    setShowLiveScan(false);
  }, []));

  async function chooseImage() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const selection = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
      if (selection.canceled) return;
      const asset = selection.assets[0];
      await selectPhoto(asset.uri, asset.width, asset.height);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không mở được ảnh.");
    } finally { setBusy(false); }
  }

  function showPrepared(preparedUri: string) {
    recognitionSession.reset();
    setUri(preparedUri);
    setConsent(false);
    setResult(null);
    setMatchedPlace(null);
    setSelectedPlace(null);
    setManualOpen(false);
    setPlaceQuery("");
  }

  async function selectPhoto(imageUri: string, width: number, height: number) {
    const photo = { uri: imageUri, width, height };
    showPrepared(await prepareImage(photo));
    setOriginal(photo);
    setCropView(null);
  }

  async function openCropper() {
    if (!original || busy) return;
    setBusy(true);
    setError("");
    try {
      // Pickers may report the size before EXIF rotation; the crop needs the displayed one.
      setCropPhoto({ uri: original.uri, ...(await measureImage(original.uri)) });
    } catch {
      setError("Không mở được ảnh để chỉnh. Hãy chọn lại ảnh.");
    } finally {
      setBusy(false);
    }
  }

  async function applyCrop(rect: CropRect, view: CropView) {
    if (!cropPhoto || busy) return;
    setBusy(true);
    setError("");
    try {
      showPrepared(await prepareImage(cropPhoto, rect));
      setCropView(view);
    } catch {
      setError("Không cắt được ảnh. Hãy thử lại hoặc chọn ảnh khác.");
    } finally {
      setCropPhoto(null);
      setBusy(false);
    }
  }

  async function recognize() {
    if (!uri || !consent || busy) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    setResult(null);
    setMatchedPlace(null);
    setSelectedPlace(null);
    setManualOpen(false);
    setPlaceQuery("");
    const timeout = setTimeout(() => controller.abort(), 90_000);
    try {
      // Quota is admitted atomically by the authenticated backend gateway.
      const response = await recognitionSession.recognize(uri, controller.signal);
      if (!controller.signal.aborted) {
        setResult(response);
        const suggestion = suggestedPlaceQuery(response);
        if (suggestion) {
          setPlaceQuery(suggestion);
          void openPlacePicker();
        }
        if (response.landmarkCode && response.recognitionStatus === "identified") {
          try {
            const place = await api<Place>(`/places/resolve?landmarkCode=${encodeURIComponent(response.landmarkCode)}`, { signal: controller.signal });
            if (!controller.signal.aborted) setMatchedPlace(place);
          } catch {
            if (!controller.signal.aborted) setError("Không tải được danh mục địa điểm từ backend.");
          }
        }
      }
    } catch (failure) {
      if (pending.current === controller) {
        setError(
          controller.signal.aborted
            ? "Yêu cầu đã dừng hoặc quá thời gian. Bạn có thể thử lại."
            : failure instanceof Error
              ? failure.message
              : "Không kết nối được AI Service.",
        );
      }
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  async function openPlacePicker() {
    setManualOpen(true);
    setSelectedPlace(null);
    setPlaceError("");
    if (places) return;
    setPlacesBusy(true);
    try {
      const data = await api<Place[]>("/places");
      if (!Array.isArray(data)) throw new Error("Danh mục địa điểm không hợp lệ.");
      setPlaces(data.filter((place) => typeof place?.id === "number" && typeof place.name === "string"));
    } catch {
      setPlaceError("Không tải được danh mục địa điểm. Vui lòng thử lại.");
    } finally {
      setPlacesBusy(false);
    }
  }

  function changeConsent(value: boolean) {
    setConsent(value);
    if (!value) pending.current?.abort();
  }

  return (
    <MotionScroll
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 100 },
      ]}
    >
      <MotionEntry section="detection-intro"><View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="sparkles" size={28} color={tokens.accent} />
        </View>
        <Text style={styles.heading}>
          Khám phá qua hình ảnh
        </Text>
        <Text style={styles.body}>
          Một bức ảnh có thể mở ra cả hành trình. Chọn ảnh hoặc chụp một địa
          điểm để TravelAI giúp bạn khám phá.
        </Text>
      </View>
      </MotionEntry><MotionEntry section="detection-upload"><View style={styles.upload}>
        <Ionicons name="images-outline" size={36} color={tokens.accent} />
        <Text style={styles.title}>Bắt đầu với một bức ảnh</Text>
        <Text style={styles.helper}>
          Ảnh địa danh, thiên nhiên, món ăn hoặc vật phẩm văn hóa
        </Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            style={styles.primary}
            disabled={busy}
            onPress={() => chooseImage()}
          >
            <Ionicons name="image-outline" size={20} color={tokens.onAccent} />
            <Text style={styles.primaryText}>Chọn ảnh từ thiết bị</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.secondary}
            disabled={busy}
            onPress={() => { setShowLiveScan(false); setShowCamera(true); }}
          >
            <Ionicons name="camera-outline" size={20} color={tokens.accent} />
            <Text style={styles.secondaryText}>Mở camera chụp ngay</Text>
          </Pressable>
        </View>
      </View>
      </MotionEntry>{showCamera && <CapturePhoto onSelect={selectPhoto} onClose={() => setShowCamera(false)} />}
      {uri && (
        <Image
          source={{ uri }}
          contentFit="contain"
          style={styles.preview}
          accessibilityLabel="Ảnh đã chọn để nhận diện"
        />
      )}
      {uri && (
        <View style={styles.adjust}>
          <Pressable
            accessibilityRole="button"
            style={[styles.secondary, busy && { opacity: 0.45 }]}
            disabled={busy}
            onPress={() => void openCropper()}
          >
            <Ionicons name="crop-outline" size={20} color={tokens.accent} />
            <Text style={styles.secondaryText}>Cắt và phóng to ảnh</Text>
          </Pressable>
          <Text style={styles.helper}>
            {cropView
              ? "Đang dùng vùng ảnh bạn đã chọn."
              : "Chọn riêng vùng có địa danh để AI nhận diện rõ hơn."}
          </Text>
        </View>
      )}
      {cropPhoto && (
        <ImageCropper
          photo={cropPhoto}
          view={cropView}
          busy={busy}
          onApply={(rect, view) => void applyCrop(rect, view)}
          onClose={() => setCropPhoto(null)}
        />
      )}
      {uri && (
        <View style={styles.permission}>
          <Switch
            value={consent}
            trackColor={{ false: tokens.border, true: tokens.accent }}
            onValueChange={changeConsent}
            accessibilityLabel="Đồng ý gửi ảnh đến Google Cloud Vision"
          />
          <Text style={styles.permissionText}>
            Tôi đồng ý gửi ảnh này đến Google Cloud Vision để nhận diện và xác
            nhận ảnh không chứa dữ liệu cá nhân hoặc riêng tư.
          </Text>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        style={[
          styles.primary,
          (!uri || !consent || busy) && { opacity: 0.45 },
        ]}
        disabled={!uri || !consent || busy}
        onPress={recognize}
      >
        <Ionicons name="sparkles-outline" size={20} color={tokens.onAccent} />
        <Text style={styles.primaryText}>Phân tích hình ảnh</Text>
      </Pressable>
      {busy && <ActivityIndicator color={tokens.accent} accessibilityLabel="Đang xử lý ảnh" />}
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {result && (
        <View style={styles.result}>
          <Text style={styles.status}>
            {result.recognitionStatus === "identified"
              ? "Đã nhận diện"
              : result.recognitionStatus === "predicted"
                ? "AI dự đoán"
                : "Chưa xác định"}
          </Text>
          <Text style={styles.title}>
            {result.displayName ||
              result.name ||
              "Chưa xác định được đối tượng"}
          </Text>
          <Text style={styles.body}>{result.description}</Text>
          {!!result.reason && <Text style={styles.body}>{result.reason}</Text>}
          {!!result.labels?.length && (
            <Text style={styles.body}>{result.labels.join(", ")}</Text>
          )}
          {!!result.objects?.length && (
            <Text style={styles.body}>
              Đối tượng quan sát {result.objects.join(", ")}
            </Text>
          )}
          {!!result.ocrText && (
            <Text selectable style={styles.body}>
              Văn bản trong ảnh {result.ocrText}
            </Text>
          )}
          {result.coordinates && (
            <Text selectable style={styles.body}>
              Vị trí {result.coordinates.latitude},{" "}
              {result.coordinates.longitude}
            </Text>
          )}
          {result.knowledgeUrl?.startsWith("https://") && (
            <Pressable
              accessibilityRole="link"
              style={styles.secondary}
              onPress={() => {
                void Linking.openURL(result.knowledgeUrl!).catch(() =>
                  setError("Không mở được liên kết tham khảo."),
                );
              }}
            >
              <Text style={styles.secondaryText}>
                Đọc nguồn {result.knowledgeSource || "tham khảo"} →
              </Text>
            </Pressable>
          )}
          {!!matchedPlace && <Link href={{ pathname: "/destination/[id]", params: { id: String(matchedPlace.id) } }} style={styles.secondaryText}>Xác nhận {matchedPlace.name} và xem dịch vụ →</Link>}
          <Pressable accessibilityRole="button" style={styles.secondary} disabled={placesBusy} onPress={() => void openPlacePicker()}>
            <Text style={styles.secondaryText}>{manualOpen ? "Tải lại danh mục địa điểm" : "Chọn hoặc xác nhận địa điểm"}</Text>
          </Pressable>
          {manualOpen && (
            <View style={styles.picker}>
              <Text style={styles.body}>Tìm và chọn đúng địa điểm trong danh mục để xem tour, khách sạn cùng tỉnh.</Text>
              <TextInput accessibilityLabel="Tên địa điểm hoặc tỉnh thành" value={placeQuery} onChangeText={(text) => { setPlaceQuery(text); setSelectedPlace(null); }} placeholder="Ví dụ: Chợ Bến Thành" placeholderTextColor={tokens.muted} style={styles.input} />
              {placesBusy && <ActivityIndicator color={tokens.accent} accessibilityLabel="Đang tải danh mục địa điểm" />}
              {!!placeError && <Text accessibilityRole="alert" style={styles.error}>{placeError}</Text>}
              {places && placeQuery.trim().length >= 2 && searchPlaces(places, placeQuery).length === 0 && <Text style={styles.body}>Chưa tìm thấy địa điểm trong danh mục. Hãy thử tên khác.</Text>}
              {places && searchPlaces(places, placeQuery).map((place) => (
                <Pressable key={place.id} accessibilityRole="button" accessibilityState={{ selected: selectedPlace?.id === place.id }} onPress={() => setSelectedPlace(place)} style={[styles.placeOption, selectedPlace?.id === place.id && styles.placeSelected]}>
                  <Text style={styles.secondaryText}>{place.name}{place.province ? ` · ${place.province}` : ""}</Text>
                </Pressable>
              ))}
              {selectedPlace && <Link href={{ pathname: "/destination/[id]", params: { id: String(selectedPlace.id) } }} style={styles.secondaryText}>Xác nhận {selectedPlace.name} và xem dịch vụ →</Link>}
            </View>
          )}
          <Text style={styles.body}>Nguồn xử lý {result.engine}</Text>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        style={styles.secondary}
        onPress={() => setShowLiveScan(!showLiveScan)}
      >
        <Ionicons name="scan-outline" size={20} color={tokens.accent} />
        <Text style={styles.secondaryText}>
          {showLiveScan ? "Đóng quét camera" : "Quét camera trực tiếp"}
        </Text>
      </Pressable>
      {showLiveScan && <LiveScan />}
    </MotionScroll>
  );
}

const makeStyles = (t: TravelThemeTokens) => StyleSheet.create({
  hero: { gap: 12, paddingVertical: 12 },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: t.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  upload: {
    alignItems: "center",
    gap: 12,
    padding: 32,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: t.border,
    borderRadius: 24,
    backgroundColor: t.surface,
  },
  helper: { color: t.muted, textAlign: "center", lineHeight: 21 },
  primary: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: t.accent,
  },
  primaryText: { color: t.onAccent, fontWeight: "800", fontSize: 15 },
  secondary: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: t.surfaceAlt,
  },
  secondaryText: { color: t.accent, fontWeight: "700", fontSize: 15 },
  screen: { flex: 1, backgroundColor: t.bg },
  content: {
    paddingHorizontal: 24,
    gap: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  heading: { fontSize: 28, fontWeight: "700", color: t.ink },
  title: { fontSize: 22, fontWeight: "600", color: t.ink },
  body: { fontSize: 16, lineHeight: 25, color: t.inkMuted },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
  },
  preview: {
    width: "100%",
    height: 280,
    borderRadius: 16,
    backgroundColor: t.surfaceAlt,
  },
  adjust: { gap: 8 },
  permission: { flexDirection: "row", alignItems: "center", gap: 12 },
  permissionText: { flex: 1, color: t.inkMuted, lineHeight: 23 },
  result: { padding: 20, backgroundColor: t.surface, borderRadius: 16, gap: 12 },
  picker: { gap: 10, paddingTop: 8 },
  input: { borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 12, color: t.ink, backgroundColor: t.surface },
  placeOption: { padding: 12, borderRadius: 12, backgroundColor: t.surfaceAlt },
  placeSelected: { backgroundColor: t.accentSoft, borderWidth: 1, borderColor: t.accent },
  status: { color: t.accent, fontWeight: "600" },
  error: { color: t.danger, lineHeight: 24 },
});
