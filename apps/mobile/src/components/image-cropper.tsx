import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useMemo, useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/context/theme";
import {
  cropRect,
  exportRect,
  fitFrame,
  initialView,
  maxZoom,
  panBy,
  zoomBy,
  type CropRect,
  type CropView,
} from "@/services/imageCrop";
import type { Photo } from "@/services/prepareImage";
import type { TravelThemeTokens } from "@/services/theme-tokens";

const ASPECTS: { label: string; value: number | null }[] = [
  { label: "Gốc", value: null },
  { label: "Vuông", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:4", value: 3 / 4 },
  { label: "16:9", value: 16 / 9 },
];
const ZOOM_STEP = 1.25;
const KEY_PAN = 24;
const STAGE_PADDING = 16;

interface Touch {
  x: number;
  y: number;
  /** Distance between two fingers; 0 while dragging with one. */
  spread: number;
}

function readTouch(event: GestureResponderEvent): Touch {
  const { touches, pageX, pageY } = event.nativeEvent;
  if (touches.length < 2) return { x: pageX, y: pageY, spread: 0 };
  const [a, b] = touches;
  return {
    x: (a.pageX + b.pageX) / 2,
    y: (a.pageY + b.pageY) / 2,
    spread: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY),
  };
}

/** The frame stays still while the photo moves under it: what is inside the frame is what AI sees. */
export function ImageCropper({
  photo,
  view: savedView,
  busy = false,
  onApply,
  onClose,
}: {
  photo: Photo;
  view?: CropView | null;
  busy?: boolean;
  onApply: (rect: CropRect, view: CropView) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const styles = useMemo(() => makeStyles(tokens), [tokens]);
  const [view, setView] = useState<CropView>(() => savedView ?? initialView(photo));
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const last = useRef<Touch | null>(null);

  const frame = fitFrame(photo, view.aspect, {
    width: Math.max(0, stage.width - STAGE_PADDING * 2),
    height: Math.max(0, stage.height - STAGE_PADDING * 2),
  });
  const left = (stage.width - frame.width) / 2;
  const top = (stage.height - frame.height) / 2;
  const rect = cropRect(photo, view);
  const scale = frame.width / rect.width;
  const limit = maxZoom(photo, view.aspect);

  const zoom = (factor: number) => setView((current) => zoomBy(photo, current, factor));
  const pan = (dx: number, dy: number) =>
    setView((current) => panBy(photo, current, dx, dy, frame.width));

  function move(event: GestureResponderEvent) {
    const next = readTouch(event);
    const previous = last.current;
    last.current = next;
    // Adding or lifting a finger moves the midpoint; restart from there instead of jumping.
    if (!previous || (previous.spread > 0) !== (next.spread > 0)) return;
    if (next.spread > 0) zoom(next.spread / previous.spread);
    pan(next.x - previous.x, next.y - previous.y);
  }

  // Mouse wheel and keyboard exist only in browsers, so React Native's View does not type them.
  const webProps: object =
    Platform.OS === "web"
      ? {
          tabIndex: 0,
          onWheel: (event: { deltaY: number }) => zoom(Math.exp(-event.deltaY / 500)),
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            const actions: Record<string, () => void> = {
              ArrowLeft: () => pan(KEY_PAN, 0),
              ArrowRight: () => pan(-KEY_PAN, 0),
              ArrowUp: () => pan(0, KEY_PAN),
              ArrowDown: () => pan(0, -KEY_PAN),
              "+": () => zoom(ZOOM_STEP),
              "=": () => zoom(ZOOM_STEP),
              "-": () => zoom(1 / ZOOM_STEP),
            };
            const action = actions[event.key];
            if (!action) return;
            event.preventDefault();
            action();
          },
        }
      : {};

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>Chọn vùng để nhận diện</Text>
          <Text style={styles.hint}>Kéo để di chuyển, chụm hai ngón hoặc cuộn chuột để phóng to.</Text>
        </View>
        <View
          {...webProps}
          testID="crop-stage"
          accessibilityLabel="Ảnh đang chỉnh. Dùng phím mũi tên để di chuyển, phím cộng và trừ để phóng to, thu nhỏ."
          style={[styles.stage, Platform.OS === "web" && (styles.webStage as object)]}
          onLayout={({ nativeEvent }) =>
            setStage({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
          }
          onStartShouldSetResponder={() => !busy}
          onMoveShouldSetResponder={() => !busy}
          onResponderTerminationRequest={() => false}
          onResponderGrant={(event) => { last.current = readTouch(event); }}
          onResponderStart={(event) => { last.current = readTouch(event); }}
          onResponderMove={move}
          onResponderRelease={() => { last.current = null; }}
          onResponderTerminate={() => { last.current = null; }}
        >
          {frame.width > 0 && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Image
                source={{ uri: photo.uri }}
                contentFit="fill"
                style={{
                  position: "absolute",
                  left: left - rect.x * scale,
                  top: top - rect.y * scale,
                  width: photo.width * scale,
                  height: photo.height * scale,
                }}
              />
              <View style={[styles.shade, { left: 0, right: 0, top: 0, height: top }]} />
              <View style={[styles.shade, { left: 0, right: 0, bottom: 0, height: top }]} />
              <View style={[styles.shade, { left: 0, width: left, top, height: frame.height }]} />
              <View style={[styles.shade, { right: 0, width: left, top, height: frame.height }]} />
              <View style={[styles.frame, { left, top, width: frame.width, height: frame.height }]}>
                <View style={[styles.gridLine, styles.gridColumn, { left: "33.33%" }]} />
                <View style={[styles.gridLine, styles.gridColumn, { left: "66.66%" }]} />
                <View style={[styles.gridLine, styles.gridRow, { top: "33.33%" }]} />
                <View style={[styles.gridLine, styles.gridRow, { top: "66.66%" }]} />
              </View>
            </View>
          )}
        </View>
        <View style={styles.controls}>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thu nhỏ"
              disabled={busy || view.zoom <= 1}
              style={[styles.round, view.zoom <= 1 && styles.dimmed]}
              onPress={() => zoom(1 / ZOOM_STEP)}
            >
              <Ionicons name="remove" size={22} color={tokens.accent} />
            </Pressable>
            <Text accessibilityLiveRegion="polite" style={styles.zoom}>{Math.round(view.zoom * 100)}%</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Phóng to"
              disabled={busy || view.zoom >= limit}
              style={[styles.round, view.zoom >= limit && styles.dimmed]}
              onPress={() => zoom(ZOOM_STEP)}
            >
              <Ionicons name="add" size={22} color={tokens.accent} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.reset}
              onPress={() => setView(initialView(photo))}
            >
              <Text style={styles.chipText}>Đặt lại</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {ASPECTS.map(({ label, value }) => {
              const selected = view.aspect === value;
              return (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={`Khung ${label}`}
                  accessibilityState={{ selected }}
                  disabled={busy}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => setView(initialView(photo, value))}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={[styles.action, styles.cancel]}
              onPress={onClose}
            >
              <Text style={styles.chipText}>Hủy</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={[styles.action, styles.apply, busy && styles.dimmed]}
              onPress={() => onApply(exportRect(photo, view), view)}
            >
              <Text style={styles.applyText}>{busy ? "Đang cắt ảnh…" : "Dùng vùng này"}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (t: TravelThemeTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.bg, paddingHorizontal: 16, gap: 16 },
    header: { gap: 4, width: "100%", maxWidth: 720, alignSelf: "center" },
    title: { fontSize: 22, fontWeight: "700", color: t.ink },
    hint: { fontSize: 14, lineHeight: 21, color: t.inkMuted },
    stage: {
      flex: 1,
      minHeight: 160,
      width: "100%",
      maxWidth: 960,
      alignSelf: "center",
      overflow: "hidden",
      borderRadius: t.radiusLg,
      backgroundColor: t.night,
    },
    webStage: { touchAction: "none", userSelect: "none", cursor: "grab" } as object,
    shade: { position: "absolute", backgroundColor: "rgba(0, 0, 0, 0.6)" },
    frame: { position: "absolute", borderWidth: 2, borderColor: t.inkOnPhoto },
    gridLine: { position: "absolute", backgroundColor: "rgba(255, 255, 255, 0.35)" },
    gridColumn: { top: 0, bottom: 0, width: 1 },
    gridRow: { left: 0, right: 0, height: 1 },
    controls: { gap: 12, width: "100%", maxWidth: 560, alignSelf: "center" },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
    round: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: t.surfaceAlt,
    },
    zoom: { minWidth: 56, textAlign: "center", fontSize: 16, fontWeight: "700", color: t.ink },
    reset: { minHeight: 48, justifyContent: "center", paddingHorizontal: 12 },
    chips: { flexGrow: 1, justifyContent: "center", gap: 8 },
    chip: {
      minHeight: 44,
      minWidth: 56,
      paddingHorizontal: 14,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: t.radiusMd,
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: t.surface,
    },
    chipSelected: { backgroundColor: t.accent, borderColor: t.accent },
    chipText: { color: t.accent, fontWeight: "700", fontSize: 15 },
    chipTextSelected: { color: t.onAccent },
    action: {
      flex: 1,
      minHeight: 52,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: t.radiusBtn,
    },
    cancel: { backgroundColor: t.surfaceAlt },
    apply: { flex: 2, backgroundColor: t.accent },
    applyText: { color: t.onAccent, fontWeight: "800", fontSize: 15 },
    dimmed: { opacity: 0.45 },
  });
