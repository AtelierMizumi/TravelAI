import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { RadialWipeStage } from "@/components/radial-wipe-stage";
import { useHydrated } from "@/hooks/use-hydrated";
import { computeRadialWipeOrigin } from "@/services/hoa-banner-motion";
import type { Place } from "@/services/types";
import {
  DESTINATION_WORLDS,
  getDestinationWorldById,
  matchPlaceForDestinationWorld,
} from "@/services/vietnam-destination-worlds";

export interface ImmersiveVietnamStageProps {
  selectedWorldId: string;
  onSelectWorld: (worldId: string) => void;
  places?: Place[] | null;
}

const MAX_DRAG_OFFSET_PX = 220;
const DESKTOP_DRAG_THRESHOLD_PX = 68;
const TOUCH_SWIPE_THRESHOLD_PX = 52;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getNowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function ImmersiveVietnamStage({
  selectedWorldId,
  onSelectWorld,
  places,
}: ImmersiveVietnamStageProps) {
  const hydrated = useHydrated();
  const { width } = useWindowDimensions();
  const compact = !hydrated || width < 760;
  const reducedMotion = Boolean(useReducedMotion());

  const world = getDestinationWorldById(selectedWorldId);
  const worldCount = DESTINATION_WORLDS.length;
  const worldIndex = Math.max(
    0,
    DESTINATION_WORLDS.findIndex((item) => item.id === world.id),
  );
  const matchedPlace = matchPlaceForDestinationWorld(world, places);
  const heroUrl = compact ? world.heroMobileUrl : world.heroDesktopUrl;

  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [wipeOrigin, setWipeOrigin] = useState({ x: 50, y: 50 });

  const stageRef = useRef<any>(null);
  const pointerRafRef = useRef<number | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const inertiaRafRef = useRef<number | null>(null);
  const inertiaStateRef = useRef({ offset: 0, velocity: 0 });
  const dragOffsetLatestRef = useRef(0);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);

  const mouseDragRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityPxPerFrame: number;
    moved: boolean;
  } | null>(null);

  const touchRef = useRef<{
    x: number;
    y: number;
    axisLock: "none" | "horizontal" | "vertical";
  } | null>(null);

  const onSelectWorldRef = useRef(onSelectWorld);
  const worldIndexRef = useRef(worldIndex);

  useEffect(() => {
    onSelectWorldRef.current = onSelectWorld;
    worldIndexRef.current = worldIndex;
  }, [onSelectWorld, worldIndex]);

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }, []);

  const settleDragOffset = useCallback(
    (initialOffset: number, initialVelocity = 0) => {
      stopInertia();
      if (Platform.OS !== "web" || reducedMotion || typeof window === "undefined") {
        dragOffsetLatestRef.current = 0;
        setDragOffsetPx(0);
        return;
      }

      inertiaStateRef.current = {
        offset: initialOffset,
        velocity: clamp(initialVelocity, -24, 24),
      };

      const step = () => {
        const st = inertiaStateRef.current;
        st.velocity *= 0.82;
        st.offset = (st.offset + st.velocity) * 0.78;
        if (Math.abs(st.offset) < 0.4 && Math.abs(st.velocity) < 0.4) {
          st.offset = 0;
          st.velocity = 0;
          dragOffsetLatestRef.current = 0;
          setDragOffsetPx(0);
          inertiaRafRef.current = null;
          return;
        }
        dragOffsetLatestRef.current = st.offset;
        setDragOffsetPx(Number(st.offset.toFixed(2)));
        inertiaRafRef.current = window.requestAnimationFrame(step);
      };

      inertiaRafRef.current = window.requestAnimationFrame(step);
    },
    [reducedMotion, stopInertia],
  );

  const stepWorld = useCallback(
    (direction: 1 | -1, originX?: number, originY = 50) => {
      if (worldCount < 2) return;
      const nextIndex = (worldIndexRef.current + direction + worldCount) % worldCount;
      const nextWorld = DESTINATION_WORLDS[nextIndex];
      if (!nextWorld) return;
      setWipeOrigin({
        x: originX ?? (direction > 0 ? 84 : 16),
        y: originY,
      });
      onSelectWorldRef.current(nextWorld.id);
    },
    [worldCount],
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") {
        if (pointerRafRef.current !== null) {
          window.cancelAnimationFrame(pointerRafRef.current);
        }
        if (inertiaRafRef.current !== null) {
          window.cancelAnimationFrame(inertiaRafRef.current);
        }
        if (suppressTimerRef.current !== null) {
          window.clearTimeout(suppressTimerRef.current);
        }
      }
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    const handleWindowMouseMove = (e: MouseEvent) => {
      const drag = mouseDragRef.current;
      if (!drag) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        suppressClickRef.current = true;
      }

      const now = performance.now();
      const dtFrames = Math.max(0.5, (now - drag.lastTime) / 16.67);
      drag.velocityPxPerFrame = (e.clientX - drag.lastX) / dtFrames;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      if (!reducedMotion) {
        const clamped = clamp(dx, -MAX_DRAG_OFFSET_PX, MAX_DRAG_OFFSET_PX);
        dragOffsetLatestRef.current = clamped;
        setDragOffsetPx(clamped);
      }
    };

    const handleWindowMouseUp = (e: MouseEvent) => {
      const drag = mouseDragRef.current;
      if (!drag) return;
      mouseDragRef.current = null;
      setIsDragging(false);

      const dx = e.clientX - drag.startX;
      if (drag.moved) {
        suppressClickRef.current = true;
        if (suppressTimerRef.current !== null) {
          window.clearTimeout(suppressTimerRef.current);
        }
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
          suppressTimerRef.current = null;
        }, 240);
      }

      if (dx <= -DESKTOP_DRAG_THRESHOLD_PX) {
        stepWorld(1, 84, 50);
        settleDragOffset(dragOffsetLatestRef.current * 0.45, 0);
      } else if (dx >= DESKTOP_DRAG_THRESHOLD_PX) {
        stepWorld(-1, 16, 50);
        settleDragOffset(dragOffsetLatestRef.current * 0.45, 0);
      } else {
        settleDragOffset(dragOffsetLatestRef.current, drag.velocityPxPerFrame * 0.65);
      }
    };

    window.addEventListener("mousemove", handleWindowMouseMove);
    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleWindowMouseMove);
      window.removeEventListener("mouseup", handleWindowMouseUp);
    };
  }, [reducedMotion, settleDragOffset, stepWorld]);

  const handleStageMouseMove = (e: any) => {
    if (Platform.OS !== "web" || reducedMotion || isDragging) return;
    const rect = e.currentTarget?.getBoundingClientRect?.();
    if (!rect || !rect.width || !rect.height) return;
    const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    pointerTargetRef.current = { x: nx, y: ny };
    if (pointerRafRef.current === null && typeof window !== "undefined") {
      pointerRafRef.current = window.requestAnimationFrame(() => {
        pointerRafRef.current = null;
        setPointer(pointerTargetRef.current);
      });
    }
  };

  const handleStageMouseLeave = () => {
    if (Platform.OS !== "web") return;
    pointerTargetRef.current = { x: 0, y: 0 };
    if (pointerRafRef.current !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(pointerRafRef.current);
      pointerRafRef.current = null;
    }
    setPointer({ x: 0, y: 0 });
  };

  const handleStageMouseDown = useCallback(
    (e: any) => {
      if (Platform.OS !== "web" || e.button !== 0) return;
      if (e.target?.closest?.("a, button, [role='button']")) return;
      stopInertia();
      const now = getNowMs();
      mouseDragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastTime: now,
        velocityPxPerFrame: 0,
        moved: false,
      };
      setIsDragging(true);
    },
    [stopInertia],
  );

  const handleClickCapture = (e: any) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleTouchStart = (e: any) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    stopInertia();
    touchRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      axisLock: "none",
    };
  };

  const handleTouchMove = (e: any) => {
    const start = touchRef.current;
    const touch = e.touches?.[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (start.axisLock === "none") {
      if (Math.abs(dx) <= 8 && Math.abs(dy) <= 8) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        start.axisLock = "vertical";
        return;
      }
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        start.axisLock = "horizontal";
      } else {
        start.axisLock = "vertical";
        return;
      }
    }

    if (start.axisLock === "vertical") return;

    if (!reducedMotion) {
      const clamped = clamp(dx, -MAX_DRAG_OFFSET_PX, MAX_DRAG_OFFSET_PX);
      dragOffsetLatestRef.current = clamped;
      setDragOffsetPx(clamped);
    }
  };

  const handleTouchEnd = (e: any) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || start.axisLock !== "horizontal") return;

    const touch = e.changedTouches?.[0];
    if (!touch) {
      settleDragOffset(dragOffsetLatestRef.current, 0);
      return;
    }

    const dx = touch.clientX - start.x;
    if (dx <= -TOUCH_SWIPE_THRESHOLD_PX) {
      stepWorld(1, 84, 50);
    } else if (dx >= TOUCH_SWIPE_THRESHOLD_PX) {
      stepWorld(-1, 16, 50);
    }
    settleDragOffset(dragOffsetLatestRef.current * 0.45, 0);
  };

  const handleSelectTab = (targetId: string, e: any) => {
    if (targetId === world.id) return;
    if (Platform.OS === "web") {
      const rect = stageRef.current?.getBoundingClientRect?.();
      const cx = e?.nativeEvent?.clientX ?? e?.clientX ?? null;
      const cy = e?.nativeEvent?.clientY ?? e?.clientY ?? null;
      if (rect) {
        const origin = computeRadialWipeOrigin(
          cx,
          cy,
          rect.left,
          rect.top,
          rect.width,
          rect.height,
        );
        setWipeOrigin({ x: origin.oxPct, y: origin.oyPct });
      }
    }
    onSelectWorld(targetId);
  };

  const effectivePointerX = reducedMotion ? 0 : pointer.x;
  const effectivePointerY = reducedMotion ? 0 : pointer.y;
  const effectiveDragPx = reducedMotion ? 0 : dragOffsetPx;

  const bgTx = Number((-effectivePointerX * 16 + effectiveDragPx * 0.22).toFixed(2));
  const bgTy = Number((-effectivePointerY * 9).toFixed(2));
  const bgRotY = Number((effectivePointerX * 1.8 - effectiveDragPx * 0.008).toFixed(2));
  const bgRotX = Number((-effectivePointerY * 1.2).toFixed(2));

  const mgTx = Number((-effectivePointerX * 28 + effectiveDragPx * 0.42).toFixed(2));
  const mgTy = Number((-effectivePointerY * 14).toFixed(2));

  const fgTx = !reducedMotion && !compact ? Number((effectivePointerX * 6).toFixed(2)) : 0;
  const fgTy = !reducedMotion && !compact ? Number((effectivePointerY * 4).toFixed(2)) : 0;

  const bgLayerWebStyle =
    Platform.OS === "web"
      ? ({
          transform: reducedMotion
            ? "none"
            : `perspective(1200px) translate3d(${bgTx}px, ${bgTy}px, 0) scale(1.055) rotateY(${bgRotY}deg) rotateX(${bgRotX}deg)`,
          transition:
            reducedMotion || isDragging
              ? "none"
              : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: reducedMotion ? "auto" : "transform",
        } as any)
      : !reducedMotion
        ? {
            transform: [{ translateX: bgTx }, { translateY: bgTy }, { scale: 1.055 }],
          }
        : undefined;

  const mgLayerWebStyle =
    Platform.OS === "web"
      ? ({
          transform: reducedMotion
            ? "none"
            : `translate3d(${mgTx}px, ${mgTy}px, 0) scale(1.075)`,
          transition:
            reducedMotion || isDragging
              ? "none"
              : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: reducedMotion ? "auto" : "transform",
        } as any)
      : !reducedMotion
        ? {
            transform: [{ translateX: mgTx }, { translateY: mgTy }, { scale: 1.075 }],
          }
        : undefined;

  const fgLayerWebStyle =
    Platform.OS === "web"
      ? ({
          transform: reducedMotion
            ? "none"
            : `translate3d(${fgTx}px, ${fgTy}px, 0)`,
          transition: reducedMotion
            ? "none"
            : "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)",
        } as any)
      : !reducedMotion && !compact
        ? {
            transform: [{ translateX: fgTx }, { translateY: fgTy }],
          }
        : undefined;

  const stageWebProps =
    Platform.OS === "web"
      ? ({
          onMouseMove: handleStageMouseMove,
          onMouseLeave: handleStageMouseLeave,
          onMouseDown: handleStageMouseDown,
          onClickCapture: handleClickCapture,
          onTouchStart: handleTouchStart,
          onTouchMove: handleTouchMove,
          onTouchEnd: handleTouchEnd,
          dataSet: {
            immersiveBanner: "true",
            activeDestination: world.id,
            dragging: String(isDragging),
          },
        } as object)
      : {
          onTouchStart: handleTouchStart,
          onTouchMove: handleTouchMove,
          onTouchEnd: handleTouchEnd,
        };

  return (
    <View
      ref={stageRef}
      style={[
        styles.stage,
        { height: compact ? 520 : 590 },
        Platform.OS === "web"
          ? ({
              cursor: isDragging ? "grabbing" : "grab",
              touchAction: "pan-y",
              userSelect: "none",
            } as any)
          : null,
      ]}
      {...stageWebProps}
    >
      {/* Plane 1: Horizon / Background Layer */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, bgLayerWebStyle]}
        {...(Platform.OS === "web" ? ({ dataSet: { depthLayer: "background" } } as object) : {})}
      >
        <RadialWipeStage
          activeKey={world.id}
          source={{ uri: heroUrl }}
          accentColor={world.accentColor}
          originPct={wipeOrigin}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Plane 2: Midground Relief + Luminance Depth Layer */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, mgLayerWebStyle]}
        {...(Platform.OS === "web" ? ({ dataSet: { depthLayer: "midground" } } as object) : {})}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            Platform.OS === "web"
              ? ({
                  maskImage:
                    "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 48%, rgba(0,0,0,0) 82%)",
                  WebkitMaskImage:
                    "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 48%, rgba(0,0,0,0) 82%)",
                } as any)
              : { opacity: 0.25 },
          ]}
        >
          <Image
            source={{ uri: world.midgroundUrl }}
            contentFit="cover"
            transition={0}
            style={StyleSheet.absoluteFill}
          />
        </View>
        <Image
          source={{ uri: world.depthMapUrl }}
          contentFit="cover"
          transition={0}
          style={[
            StyleSheet.absoluteFill,
            Platform.OS === "web"
              ? ({ opacity: 0.09, mixBlendMode: "soft-light" } as any)
              : { opacity: 0.09 },
          ]}
        />
      </View>

      {/* Ocean Editorial Scrim — clear mid-frame window for vibrant photography, high-contrast top/bottom */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          "rgba(7, 24, 39, 0.36)",
          "rgba(7, 24, 39, 0.14)",
          "rgba(7, 24, 39, 0.86)",
        ]}
        locations={[0, 0.44, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Plane 3: Foreground Editorial Overlay */}
      <View
        style={[
          styles.foreground,
          compact && styles.foregroundCompact,
          fgLayerWebStyle,
        ]}
        {...(Platform.OS === "web" ? ({ dataSet: { depthLayer: "foreground" } } as object) : {})}
      >
        {/* Top Metadata & Carousel Control Bar */}
        <View style={styles.topBar}>
          <View style={styles.eyebrowGroup}>
            <View style={styles.eyebrowPill}>
              <Text style={styles.eyebrowText} numberOfLines={1}>
                KHÁM PHÁ VIỆT NAM · IMMERSIVE EDITION
              </Text>
            </View>
            <Text style={styles.coordinatesText} numberOfLines={1}>
              {world.coordinatesLabel} · {world.province}
            </Text>
          </View>

          <View style={styles.topControls}>
            {!compact && (
              <View style={styles.hintBadge}>
                <Ionicons name="move-outline" size={14} color="#bae6fd" />
                <Text style={styles.hintText}>
                  Kéo ngang hoặc chạm để khám phá 10 miền di sản
                </Text>
              </View>
            )}
            <View style={styles.arrowCluster}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Điểm đến banner trước"
                onPress={() => stepWorld(-1, 16, 50)}
                style={styles.arrowBtn}
              >
                <Ionicons name="chevron-back" size={16} color="#ffffff" />
              </Pressable>
              <Text style={styles.counterText}>
                {`${String(worldIndex + 1).padStart(2, "0")} / ${String(worldCount).padStart(2, "0")}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Điểm đến banner tiếp theo"
                onPress={() => stepWorld(1, 84, 50)}
                style={styles.arrowBtn}
              >
                <Ionicons name="chevron-forward" size={16} color="#ffffff" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Bottom Editorial Copy, CTAs & 10-Destination Selector Strip */}
        <View style={styles.bottomStack}>
          <View style={styles.editorialBlock}>
            <Text
              style={[styles.headline, compact && styles.headlineCompact]}
              numberOfLines={compact ? 3 : 2}
            >
              {`${world.name} — ${world.editorialHeadline}`.normalize("NFC")}
            </Text>
            <Text
              style={[styles.hook, compact && styles.hookCompact]}
              numberOfLines={2}
            >
              {world.shortHook.normalize("NFC")}
            </Text>

            <View style={styles.ctaRow}>
              <Link href="/detection" asChild>
                <Pressable style={styles.primaryCta}>
                  <Ionicons name="camera" size={18} color="#ffffff" />
                  <Text style={styles.primaryCtaText}>Chụp & khám phá</Text>
                  <Ionicons name="arrow-forward" size={16} color="#ffffff" />
                </Pressable>
              </Link>

              <Link href="/booking/tours" asChild>
                <Pressable style={styles.secondaryCta}>
                  <Text style={styles.secondaryCtaText}>Khám phá tour</Text>
                  <Ionicons name="arrow-forward" size={15} color="#ffffff" />
                </Pressable>
              </Link>

              {matchedPlace ? (
                <Link
                  href={{ pathname: "/destination/[id]", params: { id: matchedPlace.id } }}
                  asChild
                >
                  <Pressable style={styles.ghostCta}>
                    <Ionicons name="compass-outline" size={15} color="#e0f2fe" />
                    <Text style={styles.ghostCtaText}>{`Chi tiết ${world.name}`}</Text>
                  </Pressable>
                </Link>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/ai-chat",
                      params: { prompt: world.aiItineraryPrompt },
                    } as unknown as Href)
                  }
                  style={styles.ghostCta}
                >
                  <Ionicons name="sparkles-outline" size={15} color="#e0f2fe" />
                  <Text style={styles.ghostCtaText}>{`Lịch trình AI ${world.name}`}</Text>
                </Pressable>
              )}

              <Link href="/experience" asChild>
                <Pressable accessibilityRole="link" style={styles.subtleExperienceBtn}>
                  <Ionicons name="cube-outline" size={14} color="#bae6fd" />
                  <Text style={styles.subtleExperienceText}>3D WebGL</Text>
                </Pressable>
              </Link>
            </View>
          </View>

          <View style={styles.railWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.railContent}
              style={
                Platform.OS === "web"
                  ? ({ touchAction: "pan-x pan-y" } as any)
                  : undefined
              }
            >
              {DESTINATION_WORLDS.map((item, idx) => {
                const active = item.id === world.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Chọn điểm đến ${item.name}`}
                    onPress={(e) => handleSelectTab(item.id, e)}
                    style={[styles.destTab, active && styles.destTabActive]}
                    {...(Platform.OS === "web"
                      ? ({ dataSet: { bannerDestTab: item.id } } as object)
                      : {})}
                  >
                    <Text
                      style={[
                        styles.destTabIndex,
                        active && styles.destTabIndexActive,
                      ]}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </Text>
                    <Text
                      style={[
                        styles.destTabText,
                        active && styles.destTabTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Text style={styles.attribution} numberOfLines={1}>
              {`Ảnh thực tế: ${world.heroAttribution} (${world.heroLicense})`}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: "100%",
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#091e30",
    borderWidth: 1,
    borderColor: "#1b3f5e",
    position: "relative",
  },
  foreground: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 32,
    paddingTop: 22,
    paddingBottom: 18,
  },
  foregroundCompact: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  topBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  eyebrowGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  eyebrowPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(8, 127, 186, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(186, 230, 253, 0.32)",
    maxWidth: "100%",
  },
  eyebrowText: {
    color: "#f0f9ff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  coordinatesText: {
    color: "rgba(224, 242, 254, 0.88)",
    fontSize: 12,
    fontWeight: "600",
  },
  topControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  hintBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(7, 24, 39, 0.52)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  hintText: {
    color: "#e0f2fe",
    fontSize: 11,
    fontWeight: "600",
  },
  arrowCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(7, 24, 39, 0.56)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  counterText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    paddingHorizontal: 2,
  },
  bottomStack: {
    gap: 14,
  },
  editorialBlock: {
    maxWidth: 780,
    gap: 10,
  },
  headline: {
    color: "#ffffff",
    fontSize: 38,
    lineHeight: 45,
    fontWeight: "900",
    letterSpacing: -1.1,
  },
  headlineCompact: {
    fontSize: 23,
    lineHeight: 29,
    letterSpacing: -0.5,
  },
  hook: {
    color: "rgba(241, 245, 249, 0.92)",
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 640,
  },
  hookCompact: {
    fontSize: 13,
    lineHeight: 19,
  },
  ctaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  primaryCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: "#087fba",
    borderWidth: 1,
    borderColor: "#38bdf8",
  },
  primaryCtaText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
  secondaryCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "rgba(7, 24, 39, 0.62)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.34)",
  },
  secondaryCtaText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  ghostCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "rgba(16, 60, 91, 0.68)",
    borderWidth: 1,
    borderColor: "rgba(186, 230, 253, 0.3)",
  },
  ghostCtaText: {
    color: "#e0f2fe",
    fontSize: 13,
    fontWeight: "700",
  },
  subtleExperienceBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 40,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: "rgba(7, 24, 39, 0.42)",
    borderWidth: 1,
    borderColor: "rgba(186, 230, 253, 0.22)",
  },
  subtleExperienceText: {
    color: "#bae6fd",
    fontSize: 12,
    fontWeight: "700",
  },
  railWrap: {
    gap: 7,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.16)",
  },
  railContent: {
    gap: 8,
    paddingVertical: 2,
  },
  destTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "rgba(7, 24, 39, 0.56)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  destTabActive: {
    backgroundColor: "#ffffff",
    borderColor: "#ffffff",
  },
  destTabIndex: {
    color: "rgba(186, 230, 253, 0.85)",
    fontSize: 10,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  destTabIndexActive: {
    color: "#087fba",
  },
  destTabText: {
    color: "#f1f5f9",
    fontSize: 12,
    fontWeight: "700",
  },
  destTabTextActive: {
    color: "#103c5b",
    fontWeight: "800",
  },
  attribution: {
    color: "rgba(226, 232, 240, 0.72)",
    fontSize: 11,
  },
});
