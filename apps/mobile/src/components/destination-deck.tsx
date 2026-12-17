import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Link } from "expo-router";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { DepthSurface } from "@/components/depth-surface";
import { ImageCredit } from "@/components/image-credit";
import { RadialWipeStage } from "@/components/radial-wipe-stage";
import { landmarkImage } from "@/services/landmark-media";
import { horizontalDrag, nextSlide } from "@/services/depth-motion";
import { computeDeckSpread, stepPendulum } from "@/services/hoa-banner-motion";
import type { Place } from "@/services/types";

export const DESTINATION_AUTOPLAY_MS = 4500;

export function DestinationDeck({ places }: { places: Place[] }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [photoHovered, setPhotoHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [swayDeg, setSwayDeg] = useState(0);
  const [lensPos, setLensPos] = useState({ x: 160, y: 120, finePointer: false });
  const [wipeOrigin, setWipeOrigin] = useState({ x: 50, y: 50 });
  const [tabHidden, setTabHidden] = useState(false);
  const [cycle, setCycle] = useState(0);
  const reduced = useReducedMotion();

  const count = places.length;
  const current = index % Math.max(count, 1);
  const place = places[current];

  const touchStartRef = useRef<{
    x: number;
    y: number;
    locked: "none" | "horizontal" | "vertical";
  } | null>(null);
  const mouseDragRef = useRef<{ startX: number; moved: boolean } | null>(null);
  const suppressClickUntilRef = useRef(0);

  // hoa-kit (`rack3d.js`) damped pendulum wind state — auto-sleeps when settled
  const pendulumRef = useRef({ angle: 0, velocity: 0, push: 0, lastX: null as number | null });
  const pendulumRafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  // Smooth follower lens state (`#cursor.is-view` from hoa-kit `main.js`)
  const lensTargetRef = useRef({ x: 160, y: 120 });
  const lensCurrentRef = useRef({ x: 160, y: 120 });
  const lensRafRef = useRef<number | null>(null);

  const kickPendulum = useCallback(
    (impulse: number) => {
      if (Platform.OS !== "web" || reduced) return;
      pendulumRef.current.push += impulse;
      if (pendulumRafRef.current !== null) return;
      lastTickRef.current = performance.now();
      const tick = (now: number) => {
        const dt = Math.min((now - lastTickRef.current) / 1000, 0.05);
        lastTickRef.current = now;
        const st = pendulumRef.current;
        const next = stepPendulum(st.angle, st.velocity, st.push, dt, 10.5, 1.85, 0.48);
        st.angle = next.angle;
        st.velocity = next.velocity;
        st.push *= 0.82;
        setSwayDeg(Number((next.angle * 9.5).toFixed(2)));
        if (next.settled) {
          pendulumRafRef.current = null;
          setSwayDeg(0);
        } else {
          pendulumRafRef.current = window.requestAnimationFrame(tick);
        }
      };
      pendulumRafRef.current = window.requestAnimationFrame(tick);
    },
    [reduced],
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") {
        if (pendulumRafRef.current !== null) window.cancelAnimationFrame(pendulumRafRef.current);
        if (lensRafRef.current !== null) window.cancelAnimationFrame(lensRafRef.current);
      }
    };
  }, []);

  const step = useCallback(
    (direction: number, originX = direction >= 0 ? 78 : 22, originY = 50) => {
      if (count < 2) return;
      setWipeOrigin({ x: originX, y: originY });
      setIndex((value) => nextSlide(value, direction, count));
      setCycle((c) => c + 1);
      kickPendulum(direction >= 0 ? -4.2 : 4.2);
    },
    [count, kickPendulum],
  );

  const jumpTo = useCallback(
    (targetIdx: number) => {
      if (count < 2 || targetIdx === current) return;
      const dir = targetIdx > current ? 1 : -1;
      setWipeOrigin({ x: dir > 0 ? 72 : 28, y: 82 });
      setIndex(((targetIdx % count) + count) % count);
      setCycle((c) => c + 1);
      kickPendulum(dir > 0 ? -3.4 : 3.4);
    },
    [count, current, kickPendulum],
  );

  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Desktop mouse drag across window so releasing outside card still completes cleanly
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const onMouseMove = (e: MouseEvent) => {
      const drag = mouseDragRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      if (Math.abs(dx) > 6) drag.moved = true;
      setDragOffset(Math.max(-96, Math.min(96, dx * 0.48)));
    };
    const onMouseUp = (e: MouseEvent) => {
      const drag = mouseDragRef.current;
      if (!drag) return;
      mouseDragRef.current = null;
      const dx = e.clientX - drag.startX;
      setDragging(false);
      setDragOffset(0);
      if (drag.moved) {
        suppressClickUntilRef.current = Date.now() + 260;
      }
      if (Math.abs(dx) > 45) {
        step(dx < 0 ? 1 : -1, dx < 0 ? 82 : 18, 50);
      } else if (Math.abs(dx) > 8) {
        kickPendulum(dx * 0.08);
      }
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [kickPendulum, step]);

  const autoplayActive = count > 1 && !hovered && !dragging && !tabHidden && !reduced;
  useEffect(() => {
    if (!autoplayActive) return;
    const timer = setInterval(() => {
      setWipeOrigin({ x: 65, y: 48 });
      setIndex((value) => nextSlide(value, 1, count));
    }, DESTINATION_AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [autoplayActive, count, cycle]);

  const nativeTouchHandlers =
    Platform.OS !== "web"
      ? {
          onTouchStart: (e: any) => {
            const touch = e.nativeEvent?.touches?.[0];
            if (touch) {
              touchStartRef.current = {
                x: touch.pageX,
                y: touch.pageY,
                locked: "none",
              };
            }
          },
          onTouchEnd: (e: any) => {
            const start = touchStartRef.current;
            touchStartRef.current = null;
            const touch = e.nativeEvent?.changedTouches?.[0];
            if (!start || !touch) return;
            const dx = touch.pageX - start.x;
            const dy = touch.pageY - start.y;
            if (horizontalDrag(dx, dy) && Math.abs(dx) > 40) {
              step(dx < 0 ? 1 : -1);
            }
          },
        }
      : {};

  if (!place) return null;

  const dragRatio = dragOffset / 96;
  const midSpread = computeDeckSpread(1, reduced ? 0 : dragRatio, reduced ? 0 : swayDeg);
  const backSpread = computeDeckSpread(2, reduced ? 0 : dragRatio, reduced ? 0 : swayDeg);

  const webHandlers =
    Platform.OS === "web"
      ? {
        onMouseEnter: () => setHovered(true),
        onMouseMove: (e: any) => {
          if (reduced || dragging) return;
          const prevX = pendulumRef.current.lastX;
          if (prevX !== null) {
            const vx = e.clientX - prevX;
            if (Math.abs(vx) > 2) {
              kickPendulum(Math.max(-5, Math.min(5, vx * 0.09)));
            }
          }
          pendulumRef.current.lastX = e.clientX;
        },
        onMouseLeave: () => {
          setHovered(false);
          setPhotoHovered(false);
          pendulumRef.current.lastX = null;
        },
        onMouseDown: (e: any) => {
          if (e.button !== 0) return;
          if (e.target?.closest?.("a, button, [role='button']")) return;
          mouseDragRef.current = { startX: e.clientX, moved: false };
          setDragging(true);
        },
        onClickCapture: (e: any) => {
          if (Date.now() < suppressClickUntilRef.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        },
        onTouchStart: (e: any) => {
          if (e.touches?.length === 1) {
            touchStartRef.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
              locked: "none",
            };
          }
        },
        onTouchMove: (e: any) => {
          const start = touchStartRef.current;
          if (!start || e.touches?.length !== 1) return;
          const dx = e.touches[0].clientX - start.x;
          const dy = e.touches[0].clientY - start.y;
          if (start.locked === "none" && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
            start.locked = Math.abs(dx) > Math.abs(dy) * 1.2 ? "horizontal" : "vertical";
          }
          if (start.locked === "horizontal") {
            setDragging(true);
            setDragOffset(Math.max(-90, Math.min(90, dx * 0.45)));
          }
        },
        onTouchEnd: (e: any) => {
          const start = touchStartRef.current;
          touchStartRef.current = null;
          setDragging(false);
          setDragOffset(0);
          if (!start || e.changedTouches?.length !== 1) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (horizontalDrag(dx, dy) && Math.abs(dx) > 40) {
            step(dx < 0 ? 1 : -1, dx < 0 ? 80 : 20, 50);
          }
        },
        onKeyDown: (e: any) => {
          if (e.key === "ArrowRight") step(1);
          else if (e.key === "ArrowLeft") step(-1);
        },
        tabIndex: 0,
        dataSet: { destinationDeck: "true" },
      }
      : {};

  const webPhotoHandlers =
    Platform.OS === "web"
      ? {
        onMouseEnter: () => {
          if (reduced) return;
          const fine =
            typeof window !== "undefined" &&
            window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
          setPhotoHovered(Boolean(fine));
        },
        onMouseMove: (e: any) => {
          if (reduced) return;
          const rect = e.currentTarget?.getBoundingClientRect?.();
          if (!rect) return;
          lensTargetRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          };
          if (lensRafRef.current === null && typeof window !== "undefined") {
            const tickLens = () => {
              const cur = lensCurrentRef.current;
              const tgt = lensTargetRef.current;
              const nx = cur.x + (tgt.x - cur.x) * 0.24;
              const ny = cur.y + (tgt.y - cur.y) * 0.24;
              lensCurrentRef.current = { x: nx, y: ny };
              setLensPos({ x: Math.round(nx), y: Math.round(ny), finePointer: true });
              if (Math.hypot(tgt.x - nx, tgt.y - ny) > 0.6) {
                lensRafRef.current = window.requestAnimationFrame(tickLens);
              } else {
                lensRafRef.current = null;
              }
            };
            lensRafRef.current = window.requestAnimationFrame(tickLens);
          }
        },
        onMouseLeave: () => setPhotoHovered(false),
      }
      : {};

  const totalTiltDeg = reduced ? 0 : dragOffset * 0.03 + swayDeg * 0.36;

  const webCardStyle =
    Platform.OS === "web"
      ? ({
        cursor: dragging ? "grabbing" : "grab",
        userSelect: "none",
        touchAction: "pan-y",
        transformOrigin: "50% 8%",
        transform: [
          { translateX: dragOffset },
          { rotate: `${totalTiltDeg.toFixed(2)}deg` },
        ],
        transition: dragging
          ? "none"
          : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 360ms ease",
        boxShadow: hovered
          ? "0 26px 52px rgba(7, 87, 130, 0.22)"
          : "0 18px 34px rgba(7, 87, 130, 0.14)",
      } as any)
      : undefined;

  const backSheetWebStyle =
    Platform.OS === "web" && !reduced
      ? ({
        opacity: backSpread.opacity,
        transform: [
          { translateX: backSpread.translateX },
          { translateY: backSpread.translateY },
          { scale: backSpread.scale },
          { rotate: `${backSpread.rotateDeg}deg` },
        ],
        transition: dragging ? "none" : "transform 460ms cubic-bezier(0.22, 0.8, 0.22, 1)",
      } as any)
      : undefined;

  const midSheetWebStyle =
    Platform.OS === "web" && !reduced
      ? ({
        opacity: midSpread.opacity,
        transform: [
          { translateX: midSpread.translateX },
          { translateY: midSpread.translateY },
          { scale: midSpread.scale },
          { rotate: `${midSpread.rotateDeg}deg` },
        ],
        transition: dragging ? "none" : "transform 420ms cubic-bezier(0.22, 0.8, 0.22, 1)",
      } as any)
      : undefined;

  return (
    <View
      style={s.stage}
      accessibilityRole="region"
      accessibilityLabel={`Khám phá địa điểm nổi bật, ${current + 1} trên ${count}`}
      {...(webHandlers as object)}
    >
      {/* hoa-kit `.hero__arch` inspired coastal heritage arch backdrop */}
      <LinearGradient
        pointerEvents="none"
        colors={["#d6effc", "#eaf7fe", "rgba(234,247,254,0)"]}
        style={s.arch}
      />

      <View pointerEvents="none" style={[s.sheet, s.back, backSheetWebStyle]} />
      <View pointerEvents="none" style={[s.sheet, s.middle, midSheetWebStyle]} />

      <DepthSurface>
        <Animated.View {...nativeTouchHandlers} style={[s.card, webCardStyle]}>
          <View style={s.photo} {...(webPhotoHandlers as object)}>
            <RadialWipeStage
              activeKey={String(place.id)}
              source={landmarkImage(place)}
              accentColor="#38bdf8"
              originPct={wipeOrigin}
              hovered={hovered && !dragging}
              style={StyleSheet.absoluteFill}
            >
              <LinearGradient
                pointerEvents="none"
                colors={["rgba(7,32,54,0.42)", "transparent", "rgba(7,32,54,0.28)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.top}>
                <Text style={s.badge}>VIỆT NAM · NHỮNG ĐIỀU ĐÁNG KHÁM PHÁ</Text>
                <Ionicons name="compass-outline" size={26} color="white" />
              </View>

              {/* hoa-kit `#cursor.is-view` follower lens pill on fine-pointer desktop */}
              {Platform.OS === "web" && photoHovered && lensPos.finePointer && !dragging && !reduced && (
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: `${lensPos.x}px`,
                    top: `${lensPos.y}px`,
                    width: "74px",
                    height: "74px",
                    marginLeft: "-37px",
                    marginTop: "-37px",
                    borderRadius: "999px",
                    backgroundColor: "rgba(8, 127, 186, 0.88)",
                    backdropFilter: "blur(6px)",
                    WebkitBackdropFilter: "blur(6px)",
                    border: "1px solid rgba(255,255,255,0.45)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    pointerEvents: "none",
                    boxShadow: "0 10px 24px rgba(7, 45, 72, 0.32)",
                  }}
                >
                  <span
                    style={{
                      color: "#ffffff",
                      fontSize: "9.5px",
                      fontWeight: 800,
                      letterSpacing: "1.4px",
                      textTransform: "uppercase",
                    }}
                  >
                    Khám phá
                  </span>
                </div>
              )}
            </RadialWipeStage>
          </View>

          <Animated.View
            key={place.id}
            entering={reduced ? undefined : FadeIn.duration(360)}
            style={s.caption}
          >
            <Text style={s.overline}>ĐIỂM DỪNG CHÂN TIẾP THEO</Text>
            <Text style={s.title} numberOfLines={1}>
              {place.name}
            </Text>
            <Link
              href={{ pathname: "/destination/[id]", params: { id: place.id } }}
              style={s.link}
            >
              Khám phá điểm đến ↗
            </Link>
          </Animated.View>
        </Animated.View>
      </DepthSurface>

      <View style={s.controls}>
        <Text style={s.hint} numberOfLines={1}>
          {dragging
            ? "Thả để chuyển điểm đến"
            : hovered
              ? "Rê chuột cảm nhận gió nhẹ · kéo ngang để chuyển"
              : "Tự động chuyển · kéo hoặc bấm mũi tên"}
        </Text>

        {/* hoa-kit `.rack__dots` expanding pill indicator + accessible prev/next controls */}
        <View style={s.navCluster}>
          {count > 1 && (
            <View style={s.dots}>
              {places.map((item, idx) => {
                const active = idx === current;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Chọn điểm đến ${idx + 1}: ${item.name}`}
                    onPress={() => jumpTo(idx)}
                    style={s.dotHit}
                  >
                    <View style={[s.dot, active && s.dotActive]} />
                  </Pressable>
                );
              })}
            </View>
          )}
          <View style={s.stepButtons}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Điểm đến trước"
              disabled={count < 2}
              onPress={() => step(-1, 20, 50)}
              style={[s.stepBtn, count < 2 && s.stepBtnDisabled]}
            >
              <Ionicons name="chevron-back" size={15} color="#075782" />
            </Pressable>
            <Text accessibilityLiveRegion="polite" style={s.counter}>
              {`${String(current + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Điểm đến tiếp theo"
              disabled={count < 2}
              onPress={() => step(1, 80, 50)}
              style={[s.stepBtn, count < 2 && s.stepBtnDisabled]}
            >
              <Ionicons name="chevron-forward" size={15} color="#075782" />
            </Pressable>
          </View>
        </View>
      </View>
      <ImageCredit place={place} />
    </View>
  );
}

const s = StyleSheet.create({
  stage: {
    padding: 18,
    paddingTop: 28,
    paddingBottom: 10,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    overflow: "hidden",
    position: "relative",
  },
  arch: {
    position: "absolute",
    left: "9%",
    right: "9%",
    top: 10,
    bottom: 52,
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  sheet: {
    position: "absolute",
    left: 28,
    right: 28,
    top: 34,
    height: "76%",
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "#acdff7",
  },
  back: { backgroundColor: "#c4eafa" },
  middle: { backgroundColor: "#e2f3fc" },
  card: {
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#d8edf8",
    shadowColor: "#075782",
    shadowOpacity: 0.18,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 18 },
    elevation: 7,
  },
  photo: { height: 300, backgroundColor: "#0c2d42", overflow: "hidden", position: "relative" },
  top: {
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  badge: {
    color: "white",
    backgroundColor: "rgba(7, 87, 130, 0.88)",
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 20,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    flexShrink: 1,
  },
  caption: { padding: 24, gap: 8, minHeight: 132 },
  overline: { color: "#087fba", fontSize: 10, letterSpacing: 2, fontWeight: "800" },
  title: { color: "#103c5b", fontSize: 29, fontWeight: "800", letterSpacing: -1 },
  link: { color: "#075782", fontWeight: "700", fontSize: 14, paddingVertical: 6 },
  controls: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 16,
    marginBottom: 8,
  },
  hint: { flex: 1, minWidth: 160, color: "#54738b", fontSize: 11 },
  navCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dotHit: {
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#b8d9ec",
  },
  dotActive: {
    width: 20,
    backgroundColor: "#087fba",
  },
  stepButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#eaf6fd",
    borderWidth: 1,
    borderColor: "#c8e4f4",
    alignItems: "center",
    justifyContent: "center",
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  counter: { color: "#075782", fontSize: 12, fontWeight: "700" },
});
