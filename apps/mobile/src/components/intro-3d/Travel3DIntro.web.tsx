import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { detectWebGLSupport } from "@/components/kage/kage-navigation";
import { computeIrisMaskRadius } from "@/services/hoa-banner-motion";
import {
  resolveRenderMode,
  type ImmersiveLocationMetadata,
  type LandmarkHotspot,
} from "./hybrid-immersive";
import {
  evaluateRealWorldJourney,
  formatCoordinates,
  REAL_WORLD_JOURNEY_STOPS,
  type RealWorldJourneyState,
} from "./real-world-journey";
import type {
  ProjectedLandmark,
  RealWorldCanvasInstance,
  RealWorldCanvasStatus,
} from "./RealWorldJourneyCanvas.web";

export function Travel3DIntro() {
  const { width, height } = useWindowDimensions();
  const compact = width < 768;
  const reducedMotion = useReducedMotion();

  const runwayRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RealWorldCanvasInstance | null>(null);
  const jumpAnimRef = useRef<number | null>(null);

  const rawProgressRef = useRef(0);
  const velocityRef = useRef(0);
  const draggingRef = useRef(false);
  const dragModeRef = useRef<"none" | "mouse" | "touch">("none");
  const lastClientXRef = useRef(0);
  const lastScrollTopRef = useRef(0);
  const touchOriginRef = useRef<{
    x: number;
    y: number;
    locked: "none" | "horizontal" | "vertical";
  } | null>(null);

  const [webglSupported] = useState(() => detectWebGLSupport());
  const [draggingUi, setDraggingUi] = useState(false);
  const [hoiAnMeta, setHoiAnMeta] = useState<ImmersiveLocationMetadata | null>(null);
  const [projectedLandmarks, setProjectedLandmarks] = useState<ProjectedLandmark[]>([]);
  const [selectedLandmark, setSelectedLandmark] = useState<LandmarkHotspot | null>(null);
  const [status, setStatus] = useState<RealWorldCanvasStatus>({
    firstSceneReady: false,
    loadedStops: 0,
    totalStops: REAL_WORLD_JOURNEY_STOPS.length,
    failedStops: 0,
    qualityTier: "high",
  });
  const [state, setState] = useState<RealWorldJourneyState>(() => evaluateRealWorldJourney(0));

  // hoa-kit inspired Compass Ring + Radial Iris-Out curtain (`playIntro` in main.js)
  const [ringDrawn, setRingDrawn] = useState(false);
  const [irisProgress, setIrisProgress] = useState(0);
  const [irisDone, setIrisDone] = useState(false);
  // hoa-kit inspired Stop-Change Shockwave Ring + Caption transition (`occasions.js`)
  const [stopPulse, setStopPulse] = useState(false);
  const [captionEntered, setCaptionEntered] = useState(true);

  const renderMode = resolveRenderMode(hoiAnMeta);

  // Load Hybrid 3D metadata for Priority 1 prototype (Hội An)
  useEffect(() => {
    let active = true;
    fetch("/assets/immersive/hoi-an/metadata.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ImmersiveLocationMetadata | null) => {
        if (active && data) {
          setHoiAnMeta(data);
          if (data.meshUrl || data.collisionUrl) {
            void engineRef.current?.loadOptionalGltfMesh(data.meshUrl, data.collisionUrl);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateProgress = useCallback((nextRawProgress: number) => {
    rawProgressRef.current = nextRawProgress;
    engineRef.current?.setProgress(nextRawProgress);
    setState(evaluateRealWorldJourney(nextRawProgress));
  }, []);

  // Lazy-load Hybrid Three.js engine (skipped if a dedicated Gaussian Splat viewer is active)
  useEffect(() => {
    if (!webglSupported || renderMode === "gaussian_splat") return;
    let cancelled = false;
    let instance: RealWorldCanvasInstance | null = null;

    const handleResize = () => {
      if (!instance || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      instance.resize(rect.width || window.innerWidth, rect.height || window.innerHeight);
    };

    const handleVisibility = () => {
      instance?.setActive(!document.hidden);
    };

    void import("./RealWorldJourneyCanvas.web").then(({ createRealWorldJourneyCanvas }) => {
      if (cancelled || !canvasRef.current) return;
      instance = createRealWorldJourneyCanvas({
        canvas: canvasRef.current,
        reducedMotion: Boolean(reducedMotion),
        onStatusChange: (nextStatus) => {
          if (!cancelled) setStatus(nextStatus);
        },
        onLandmarksProjected: (markers) => {
          if (!cancelled) setProjectedLandmarks(markers);
        },
      });
      engineRef.current = instance;
      instance.setProgress(rawProgressRef.current);
      handleResize();
    });

    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      instance?.dispose();
      engineRef.current = null;
    };
  }, [reducedMotion, renderMode, webglSupported]);

  // Gentle, reduced inertia on release
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (!draggingRef.current && Math.abs(velocityRef.current) > 0.00004) {
        updateProgress(rawProgressRef.current + velocityRef.current);
        velocityRef.current *= 0.84;
      } else if (!draggingRef.current) {
        velocityRef.current = 0;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [updateProgress]);

  // Slow scroll wheel / touchpad walking
  useEffect(() => {
    const onScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      engineRef.current?.setActive(rect.bottom > -80 && !document.hidden);
      if (draggingRef.current) return;

      const currentTop = -rect.top;
      const deltaPx = currentTop - lastScrollTopRef.current;
      lastScrollTopRef.current = currentTop;

      if (rect.top <= 40 && rect.bottom >= window.innerHeight * 0.5 && Math.abs(deltaPx) < 350) {
        const scrollable = Math.max(1, rect.height - window.innerHeight);
        updateProgress(rawProgressRef.current + (deltaPx / scrollable) * 0.45);
      }
    };

    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", onScroll, { capture: true });
  }, [updateProgress]);

  // Laptop mouse drag: right -> walk forward slowly, left -> walk backward slowly (cyclic!)
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current || dragModeRef.current !== "mouse") return;
      const dx = e.clientX - lastClientXRef.current;
      lastClientXRef.current = e.clientX;
      const delta = dx / Math.max(1050, window.innerWidth * 2.1);
      velocityRef.current = delta * 0.35;
      updateProgress(rawProgressRef.current + delta);
    };

    const onMouseUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      dragModeRef.current = "none";
      setDraggingUi(false);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [updateProgress]);

  const jumpToStop = useCallback(
    (targetIdx: number) => {
      const total = REAL_WORLD_JOURNEY_STOPS.length;
      const currentCycleBase = Math.floor(rawProgressRef.current);
      const target = currentCycleBase + (targetIdx + 0.05) / total;
      velocityRef.current = 0;
      setSelectedLandmark(null);

      if (jumpAnimRef.current !== null) {
        window.cancelAnimationFrame(jumpAnimRef.current);
        jumpAnimRef.current = null;
      }

      if (reducedMotion) {
        updateProgress(target);
        return;
      }

      // Smooth cubic glide to selected stop (hoa-kit rack/tour style)
      const startVal = rawProgressRef.current;
      const delta = target - startVal;
      if (Math.abs(delta) < 0.002) {
        updateProgress(target);
        return;
      }
      const startTime = performance.now();
      const durationMs = 680;
      const stepGlide = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        updateProgress(startVal + delta * eased);
        if (t < 1) {
          jumpAnimRef.current = window.requestAnimationFrame(stepGlide);
        } else {
          jumpAnimRef.current = null;
        }
      };
      jumpAnimRef.current = window.requestAnimationFrame(stepGlide);
    },
    [reducedMotion, updateProgress],
  );

  useEffect(() => {
    return () => {
      if (jumpAnimRef.current !== null) {
        window.cancelAnimationFrame(jumpAnimRef.current);
      }
    };
  }, []);

  // Self-drawing compass ring + radial iris-out curtain once first scene is ready (or safety timeout)
  const showIrisCurtain =
    !reducedMotion && webglSupported && renderMode !== "gaussian_splat" && !irisDone;

  useEffect(() => {
    if (!showIrisCurtain) return;
    const drawRaf = window.requestAnimationFrame(() => setRingDrawn(true));
    const safetyTimer = window.setTimeout(() => {
      setStatus((prev) => (prev.firstSceneReady ? prev : { ...prev, firstSceneReady: true }));
    }, 3800);
    return () => {
      window.cancelAnimationFrame(drawRaf);
      window.clearTimeout(safetyTimer);
    };
  }, [showIrisCurtain]);

  useEffect(() => {
    if (!showIrisCurtain || !status.firstSceneReady) return;
    let raf = 0;
    const startAt = performance.now();
    const durationMs = 880;
    const tickIris = (now: number) => {
      const p = Math.min(1, (now - startAt) / durationMs);
      setIrisProgress(p);
      if (p < 1) {
        raf = window.requestAnimationFrame(tickIris);
      } else {
        setIrisDone(true);
      }
    };
    raf = window.requestAnimationFrame(tickIris);
    return () => window.cancelAnimationFrame(raf);
  }, [showIrisCurtain, status.firstSceneReady]);

  const skipToHomepage = useCallback(() => {
    const target = runwayRef.current?.nextElementSibling as HTMLElement | null;
    target?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [reducedMotion]);

  const activeStop =
    REAL_WORLD_JOURNEY_STOPS[
      state.blend > 0.5 ? state.nextIndex : state.currentIndex
    ] || REAL_WORLD_JOURNEY_STOPS[0];

  const prevStopIdRef = useRef(activeStop.id);
  useEffect(() => {
    if (prevStopIdRef.current === activeStop.id) return;
    prevStopIdRef.current = activeStop.id;
    if (reducedMotion) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      setCaptionEntered(false);
      setStopPulse(false);
      raf2 = window.requestAnimationFrame(() => {
        setCaptionEntered(true);
        setStopPulse(true);
      });
    });
    const pulseTimer = window.setTimeout(() => setStopPulse(false), 840);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(pulseTimer);
    };
  }, [activeStop.id, reducedMotion]);

  const irisHoleRadius = computeIrisMaskRadius(irisProgress, width || 1280, height || 800);
  const irisMaskCss =
    irisProgress > 0
      ? `radial-gradient(circle at 50% 50%, transparent ${irisHoleRadius}px, #000 ${irisHoleRadius + 2}px)`
      : undefined;

  return (
    <div
      ref={runwayRef}
      style={{
        position: "relative",
        width: "100%",
        height: reducedMotion ? "100svh" : "420svh",
        backgroundColor: "#06111c",
      }}
    >
      <div
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          const target = e.target as HTMLElement | null;
          if (target?.closest("button, a, [data-landmark-ui='true']")) return;
          draggingRef.current = true;
          dragModeRef.current = "mouse";
          lastClientXRef.current = e.clientX;
          velocityRef.current = 0;
          setDraggingUi(true);
        }}
        onMouseMove={(e) => {
          if (draggingRef.current) return;
          const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
          const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
          engineRef.current?.setPointer(nx, ny);
        }}
        onTouchStart={(e) => {
          if (e.touches.length !== 1) return;
          touchOriginRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
            locked: "none",
          };
          lastClientXRef.current = e.touches[0].clientX;
          velocityRef.current = 0;
        }}
        onTouchMove={(e) => {
          const origin = touchOriginRef.current;
          if (!origin || e.touches.length !== 1) return;
          const cx = e.touches[0].clientX;
          const cy = e.touches[0].clientY;
          if (origin.locked === "none") {
            const adx = Math.abs(cx - origin.x);
            const ady = Math.abs(cy - origin.y);
            if (adx > 10 || ady > 10) {
              origin.locked = adx > ady * 1.15 ? "horizontal" : "vertical";
            }
          }
          if (origin.locked === "horizontal") {
            draggingRef.current = true;
            dragModeRef.current = "touch";
            const dx = cx - lastClientXRef.current;
            lastClientXRef.current = cx;
            const delta = -dx / Math.max(680, window.innerWidth * 1.9);
            velocityRef.current = delta * 0.35;
            updateProgress(rawProgressRef.current + delta);
          }
        }}
        onTouchEnd={() => {
          touchOriginRef.current = null;
          draggingRef.current = false;
          dragModeRef.current = "none";
        }}
        style={{
          position: "sticky",
          top: 0,
          width: "100%",
          height: "100svh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#06111c",
          userSelect: "none",
          WebkitUserSelect: "none",
          cursor: draggingUi ? "grabbing" : "grab",
        }}
      >
        {/* Single active 3D renderer: Gaussian Splat Viewer when splatUrl exists, else Panorama+Depth fallback */}
        {renderMode === "gaussian_splat" && hoiAnMeta?.splatUrl ? (
          <iframe
            title={`Gaussian Splat — ${hoiAnMeta.name}`}
            src={hoiAnMeta.splatUrl}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: 0,
              backgroundColor: "#06111c",
            }}
          />
        ) : webglSupported ? (
          <canvas
            ref={canvasRef}
            aria-label={`Trải nghiệm đi bộ thực tế: ${activeStop.name}`}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              display: "block",
            }}
          />
        ) : (
          <img
            src={activeStop.imageUrl}
            alt={activeStop.name}
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        )}

        {/* hoa-kit inspired SVG Compass Ring + Radial Iris-Out curtain */}
        {showIrisCurtain && (
          <div
            aria-hidden={status.firstSceneReady}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 5,
              backgroundColor: "#06111c",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "16px",
              padding: "24px",
              pointerEvents: status.failedStops > 0 && !status.firstSceneReady ? "auto" : "none",
              maskImage: irisMaskCss,
              WebkitMaskImage: irisMaskCss,
            }}
          >
            <div
              style={{
                position: "relative",
                width: "184px",
                height: "184px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: `scale(${(1 + irisProgress * 2.8).toFixed(3)})`,
                opacity: Math.max(0, 1 - irisProgress * 1.25),
              }}
            >
              <svg
                viewBox="0 0 200 200"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  transform: "rotate(-90deg)",
                }}
              >
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  fill="none"
                  stroke="rgba(251, 191, 36, 0.16)"
                  strokeWidth="1"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeDasharray="553"
                  strokeDashoffset={ringDrawn ? "0" : "553"}
                  style={{
                    transition: "stroke-dashoffset 1100ms cubic-bezier(0.22, 0.8, 0.22, 1)",
                  }}
                />
              </svg>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "6px",
                  color: "#f8fafc",
                  fontWeight: 800,
                  fontSize: "28px",
                  letterSpacing: "-0.8px",
                  opacity: ringDrawn ? 1 : 0,
                  filter: ringDrawn ? "blur(0px)" : "blur(6px)",
                  transform: ringDrawn ? "translateY(0)" : "translateY(8px)",
                  transition:
                    "opacity 650ms ease, filter 650ms ease, transform 650ms cubic-bezier(0.22, 0.8, 0.22, 1)",
                }}
              >
                <span>T</span>
                <span style={{ color: "#fbbf24", fontSize: "20px" }}>·</span>
                <span style={{ color: "#38bdf8" }}>AI</span>
              </div>
            </div>
            <Text style={styles.loadingTitle}>
              {status.firstSceneReady
                ? "Mở hành trình Di sản Việt Nam"
                : "Đang chuẩn bị góc nhìn Phố cổ Hội An..."}
            </Text>
            {!status.firstSceneReady && status.failedStops === 0 && (
              <ActivityIndicator size="small" color="#38bdf8" />
            )}
            {status.failedStops > 0 && !status.firstSceneReady && (
              <Pressable
                accessibilityRole="button"
                onPress={() => engineRef.current?.retryFailed()}
                style={styles.retryBtn}
              >
                <Text style={styles.retryText}>Thử tải lại</Text>
              </Pressable>
            )}
          </div>
        )}

        {/* Dual expanding shockwave ring on stop transition (`occasions.js` style) */}
        {!reducedMotion && (
          <svg
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 2,
              overflow: "hidden",
            }}
          >
            <circle
              cx="18%"
              cy="78%"
              r={stopPulse ? "110%" : "0%"}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="12"
              style={{
                opacity: stopPulse ? 0 : 0.16,
                transition: stopPulse
                  ? "r 800ms cubic-bezier(0.19, 1, 0.22, 1), opacity 800ms ease-out"
                  : "none",
              }}
            />
            <circle
              cx="18%"
              cy="78%"
              r={stopPulse ? "110%" : "0%"}
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1.4"
              style={{
                opacity: stopPulse ? 0 : 0.55,
                transition: stopPulse
                  ? "r 760ms cubic-bezier(0.19, 1, 0.22, 1), opacity 760ms ease-out"
                  : "none",
              }}
            />
          </svg>
        )}

        {/* Cinematic readability gradient */}
        <LinearGradient
          colors={["rgba(5,14,24,0.52)", "rgba(5,14,24,0.06)", "rgba(5,14,24,0.82)"]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* 3D World-Space Anchored Landmark Discovery Pins (click opens info card without moving camera) */}
        {projectedLandmarks.map(
          (item) =>
            item.visible && (
              <button
                key={item.landmark.id}
                type="button"
                data-landmark-ui="true"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedLandmark(item.landmark);
                }}
                style={{
                  position: "absolute",
                  left: `${item.xPct}%`,
                  top: `${item.yPct}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: 4,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "999px",
                  border: "1px solid rgba(251, 191, 36, 0.7)",
                  backgroundColor: "rgba(6, 17, 28, 0.78)",
                  color: "#fef3c7",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.45)",
                }}
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "999px",
                    backgroundColor: "#fbbf24",
                  }}
                />
                {item.landmark.name}
              </button>
            ),
        )}

        {/* Selected Landmark Cultural Card (does NOT move camera) */}
        {selectedLandmark && (
          <div
            data-landmark-ui="true"
            style={{
              position: "absolute",
              top: compact ? "68px" : "76px",
              right: compact ? "14px" : "28px",
              zIndex: 6,
              width: compact ? "calc(100% - 28px)" : "340px",
              borderRadius: "18px",
              overflow: "hidden",
              backgroundColor: "rgba(9, 20, 32, 0.94)",
              border: "1px solid rgba(255,255,255,0.2)",
              boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
            }}
          >
            <img
              src={selectedLandmark.imageUrl}
              alt={selectedLandmark.name}
              style={{ width: "100%", height: "136px", objectFit: "cover", display: "block" }}
            />
            <View style={{ padding: 14, gap: 6 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: "#fbbf24", fontSize: 10, fontWeight: "800", letterSpacing: 1 }}>
                  KHÁM PHÁ ĐỊA DANH
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedLandmark(null)}
                  style={{ padding: 4 }}
                >
                  <Ionicons name="close" size={18} color="#cbd5e1" />
                </Pressable>
              </View>
              <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "800" }}>
                {selectedLandmark.name}
              </Text>
              <Text style={{ color: "#e2e8f0", fontSize: 12, lineHeight: 18 }}>
                {selectedLandmark.shortDescription}
              </Text>
              <Text style={{ color: "#94a3b8", fontSize: 11, lineHeight: 16 }}>
                {selectedLandmark.culturalNote}
              </Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push(selectedLandmark.targetRoute as Href)}
                style={{ paddingTop: 6 }}
              >
                <Text style={{ color: "#38bdf8", fontSize: 13, fontWeight: "800" }}>
                  Khám phá chi tiết ↗
                </Text>
              </Pressable>
            </View>
          </div>
        )}

        {/* Top Bar: GPS + Altitude + Quality Tier + Skip */}
        <View style={[styles.topBar, compact && styles.topBarCompact]}>
          <View style={styles.telemetryGroup}>
            <View style={styles.telemetryPill}>
              <Ionicons name="locate-outline" size={14} color="#7dd3fc" />
              <Text style={styles.telemetryText}>{formatCoordinates(state.lat, state.lng)}</Text>
            </View>
            <View style={styles.telemetryPill}>
              <Ionicons name="compass-outline" size={14} color="#fbbf24" />
              <Text style={styles.telemetryText}>
                {activeStop.sceneCode} / {String(REAL_WORLD_JOURNEY_STOPS.length).padStart(2, "0")} ·{" "}
                {state.altitudeMeters.toLocaleString("vi-VN")} m
              </Text>
            </View>
            {!compact && (
              <View style={styles.telemetryPill}>
                <Ionicons name="layers-outline" size={13} color="#a7f3d0" />
                <Text style={styles.telemetryText}>
                  {renderMode === "gaussian_splat"
                    ? "Gaussian Splat"
                    : `Hybrid 2.5D · ${status.qualityTier.toUpperCase()}`}
                </Text>
              </View>
            )}
          </View>

          <Pressable accessibilityRole="button" onPress={skipToHomepage} style={styles.skipBtn}>
            <Text style={styles.skipText}>Vào trang chủ</Text>
            <Ionicons name="arrow-down" size={14} color="#f8fafc" />
          </Pressable>
        </View>

        {/* Minimalist Location Info & Cyclic Position Dots */}
        <View style={[styles.bottomContent, compact && styles.bottomContentCompact]}>
          <div
            style={{
              maxWidth: "680px",
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              opacity: reducedMotion || captionEntered ? 1 : 0.2,
              transform:
                reducedMotion || captionEntered ? "translateY(0px)" : "translateY(10px)",
              filter: reducedMotion || captionEntered ? "blur(0px)" : "blur(5px)",
              transition: reducedMotion
                ? "none"
                : "opacity 420ms cubic-bezier(0.22, 0.8, 0.22, 1), transform 460ms cubic-bezier(0.22, 0.8, 0.22, 1), filter 420ms ease",
            }}
          >
            <Text style={styles.eyebrow}>VIỆT NAM · NHỮNG ĐIỀU ĐÁNG KHÁM PHÁ</Text>
            <Text style={styles.overline}>
              {activeStop.stageLabel.toUpperCase()} · TRẠM {activeStop.sceneCode}
            </Text>
            <Text style={[styles.title, compact && styles.titleCompact]}>{activeStop.name}</Text>
            <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>
              {activeStop.caption}
            </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push("/explore" as Href)}
              style={styles.exploreLink}
            >
              <Text style={styles.exploreLinkText}>Khám phá điểm đến ↗</Text>
            </Pressable>
          </div>

          <View style={[styles.footerRow, compact && styles.footerRowCompact]}>
            <View style={styles.dotsRow}>
              {REAL_WORLD_JOURNEY_STOPS.map((stop, idx) => {
                const active = stop.id === activeStop.id;
                return (
                  <Pressable
                    key={stop.id}
                    accessibilityRole="button"
                    accessibilityLabel={stop.name}
                    onPress={() => jumpToStop(idx)}
                    style={styles.dotBtn}
                  >
                    <View style={[styles.dot, active && styles.dotActive]} />
                    {!compact && (
                      <Text style={[styles.dotLabel, active && styles.dotLabelActive]}>
                        {stop.shortName}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.metaRight}>
              <Text style={styles.hint}>
                {compact
                  ? "Vuốt trái/phải để đi tiến hoặc lùi · Chạm điểm sáng để xem địa danh"
                  : "Giữ chuột trái kéo phải/trái để đi bộ · Nhấn điểm đánh dấu 3D để xem địa danh"}
              </Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => void Linking.openURL(activeStop.sourceUrl)}
              >
                <Text style={styles.creditText}>
                  Ảnh thực tế: {activeStop.attribution} ({activeStop.license})
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </div>
    </div>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    position: "absolute",
    inset: 0,
    zIndex: 5,
    backgroundColor: "#06111c",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 24,
  },
  loadingTitle: { color: "#f8fafc", fontSize: 15, fontWeight: "700", textAlign: "center" },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#087fba",
  },
  retryText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  topBar: {
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingTop: 18,
    gap: 10,
  },
  topBarCompact: {
    paddingHorizontal: 14,
    paddingTop: 12,
    flexWrap: "wrap",
  },
  telemetryGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  telemetryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(6, 17, 28, 0.62)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  telemetryText: { color: "#f1f5f9", fontSize: 11, fontWeight: "700", letterSpacing: 0.3 },
  skipBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(6, 17, 28, 0.68)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.24)",
  },
  skipText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  bottomContent: {
    zIndex: 2,
    paddingHorizontal: 28,
    paddingBottom: 22,
    gap: 16,
  },
  bottomContentCompact: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  infoBlock: { maxWidth: 680, gap: 5 },
  eyebrow: { color: "#7dd3fc", fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  overline: { color: "#fbbf24", fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  title: { color: "#ffffff", fontSize: 38, lineHeight: 44, fontWeight: "800", letterSpacing: -0.5 },
  titleCompact: { fontSize: 24, lineHeight: 30 },
  subtitle: { color: "rgba(241, 245, 249, 0.9)", fontSize: 14, lineHeight: 21 },
  subtitleCompact: { fontSize: 12, lineHeight: 18 },
  exploreLink: { alignSelf: "flex-start", paddingVertical: 6 },
  exploreLinkText: { color: "#38bdf8", fontSize: 14, fontWeight: "800" },
  footerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 14,
  },
  footerRowCompact: { flexDirection: "column", alignItems: "flex-start", gap: 8 },
  dotsRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  dotBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 3 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.38)" },
  dotActive: { width: 22, backgroundColor: "#38bdf8" },
  dotLabel: { color: "rgba(226,232,240,0.65)", fontSize: 11, fontWeight: "600" },
  dotLabelActive: { color: "#ffffff", fontWeight: "800" },
  metaRight: { alignItems: "flex-end", gap: 3 },
  hint: { color: "rgba(226,232,240,0.85)", fontSize: 11, fontWeight: "600" },
  creditText: { color: "rgba(203,213,225,0.72)", fontSize: 11 },
});
