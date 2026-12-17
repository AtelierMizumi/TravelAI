import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { detectWebGLSupport } from "@/components/kage/kage-navigation";
import {
  mapClientPointToFrame,
  THREEUI_CANONICAL_SOURCE_URL,
  THREEUI_REPO_URL,
  TRAVEL_BANNER_CONTENT,
} from "./travel-3d-banner-logic";

const FRAME_SANDBOX =
  "allow-downloads allow-forms allow-modals allow-popups allow-same-origin allow-scripts";
const BACKGROUND_PRESENTATION_STYLE_ID = "threeui-background-presentation";

/**
 * Exact ThreeUI LandingPageFrame background presentation helper:
 * isolates the original WebGL canvas (#gl) and atmospheric scrims (#vignette, #grain)
 * while keeping the canonical kage.html file 100% byte-exact on disk.
 */
function applyThreeUIBackgroundPresentation(frame: HTMLIFrameElement | null) {
  const doc = frame?.contentDocument;
  if (!doc) return;

  doc.getElementById(BACKGROUND_PRESENTATION_STYLE_ID)?.remove();
  doc.querySelectorAll("[data-threeui-background-layer]").forEach((el) => {
    el.removeAttribute("data-threeui-background-layer");
    el.removeAttribute("data-threeui-background-fill");
  });

  const canvas = doc.querySelector<HTMLElement>("#gl");
  if (!canvas) return;

  canvas.setAttribute("data-threeui-background-layer", "");
  canvas.setAttribute("data-threeui-background-fill", "");
  doc.querySelectorAll<HTMLElement>("#vignette, #grain").forEach((el) => {
    el.setAttribute("data-threeui-background-layer", "");
  });

  doc.documentElement.setAttribute("data-threeui-presentation", "background");
  const style = doc.createElement("style");
  style.id = BACKGROUND_PRESENTATION_STYLE_ID;
  style.textContent = `
    html[data-threeui-presentation="background"],
    html[data-threeui-presentation="background"] body {
      width: 100% !important;
      height: 100% !important;
      min-height: 100% !important;
      overflow: hidden !important;
    }
    html[data-threeui-presentation="background"] body * {
      visibility: hidden !important;
      pointer-events: none !important;
    }
    html[data-threeui-presentation="background"] [data-threeui-background-layer],
    html[data-threeui-presentation="background"] [data-threeui-background-layer] * {
      visibility: visible !important;
    }
    html[data-threeui-presentation="background"] [data-threeui-background-fill] {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      max-width: none !important;
      max-height: none !important;
      margin: 0 !important;
      transform: none !important;
    }
  `;
  doc.head.appendChild(style);

  frame.contentWindow?.requestAnimationFrame(() => {
    frame.contentWindow?.dispatchEvent(new Event("resize"));
  });
}

export function Travel3DBanner({ onScrollDown }: { onScrollDown?: () => void }) {
  const { width, height } = useWindowDimensions();
  const compact = width < 768;
  const reducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const [webglSupported] = useState(() => detectWebGLSupport());

  // Dispose WebGL context cleanly when leaving the homepage
  useEffect(() => {
    const frame = frameRef.current;
    return () => {
      if (!frame) return;
      try {
        const glCanvas = frame.contentDocument?.querySelector("canvas");
        if (glCanvas) {
          const gl = glCanvas.getContext("webgl2") || glCanvas.getContext("webgl");
          gl?.getExtension("WEBGL_lose_context")?.loseContext();
        }
        frame.src = "about:blank";
      } catch {
        // Safe cleanup
      }
    };
  }, []);

  // Forward subtle mouse & touch movement to the ThreeUI WebGL scene without blocking native scroll
  const forwardPointerToScene = useCallback(
    (clientX: number, clientY: number) => {
      if (reducedMotion) return;
      const host = containerRef.current;
      const win = frameRef.current?.contentWindow;
      if (!host || !win) return;
      const mapped = mapClientPointToFrame(clientX, clientY, host.getBoundingClientRect());
      if (!mapped) return;
      try {
        win.dispatchEvent(
          new PointerEvent("pointermove", {
            clientX: mapped.x,
            clientY: mapped.y,
            bubbles: true,
          }),
        );
      } catch {
        // Ignore if frame is still initializing
      }
    },
    [reducedMotion],
  );

  // Sync page scroll progress gently into the ThreeUI background depth when visible
  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const onWindowScroll = () => {
      const win = frameRef.current?.contentWindow;
      const doc = frameRef.current?.contentDocument;
      if (!win || !doc) return;
      const ratio = Math.max(0, Math.min(1, window.scrollY / Math.max(1, window.innerHeight)));
      const maxFrameScroll = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
      if (maxFrameScroll > 0) {
        // Gently glide through the opening depth without hijacking page scroll
        win.scrollTo({ top: Math.round(ratio * maxFrameScroll * 0.18), behavior: "auto" });
      }
    };
    window.addEventListener("scroll", onWindowScroll, { passive: true });
    return () => window.removeEventListener("scroll", onWindowScroll);
  }, [reducedMotion]);

  const handleScrollToContent = () => {
    if (onScrollDown) {
      onScrollDown();
      return;
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: Math.max(height - 72, 560), behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const fullHeight = Math.max(height - 68, 560);

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => forwardPointerToScene(e.clientX, e.clientY)}
      onTouchMove={(e) => {
        if (e.touches.length === 1) {
          forwardPointerToScene(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      style={{
        position: "relative",
        width: "100%",
        minHeight: `${fullHeight}px`,
        height: "calc(100svh - 68px)",
        overflow: "hidden",
        backgroundColor: "#07131e",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Exact ThreeUI WebGL 3D Canvas Layer (pointer-events: none preserves 100% native page scroll) */}
      {webglSupported ? (
        <iframe
          ref={frameRef}
          title="TravelAI 3D Atmospheric Scene (ThreeUI)"
          src={THREEUI_CANONICAL_SOURCE_URL}
          sandbox={FRAME_SANDBOX}
          loading="eager"
          onLoad={(event) => {
            applyThreeUIBackgroundPresentation(event.currentTarget);
            setReady(true);
          }}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            border: 0,
            backgroundColor: "#07131e",
            opacity: ready ? 1 : 0,
            transition: reducedMotion ? "none" : "opacity 450ms ease",
            pointerEvents: "none",
          }}
        />
      ) : (
        <LinearGradient
          colors={["#071828", "#0c2d48", "#114b68"]}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Atmospheric contrast veil so TravelAI typography is crisp on all screen sizes */}
      <LinearGradient
        colors={["rgba(5,16,28,0.62)", "rgba(5,16,28,0.34)", "rgba(5,16,28,0.82)"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Top subtle source attribution bar */}
      <View style={[styles.topBar, compact && styles.topBarCompact]}>
        <View style={styles.brandBadge}>
          <Ionicons name="sparkles" size={14} color="#38bdf8" />
          <Text style={styles.brandBadgeText}>{TRAVEL_BANNER_CONTENT.eyebrow}</Text>
        </View>
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(THREEUI_REPO_URL)}
          style={styles.sourceChip}
        >
          <Ionicons name="logo-github" size={14} color="#e2e8f0" />
          <Text style={styles.sourceChipText}>ThreeUI · MengTo/threeui</Text>
        </Pressable>
      </View>

      {/* Steady, full-viewport TravelAI Hero Content (no wobble/tilt) */}
      <View style={[styles.centerWrap, compact && styles.centerWrapCompact]}>
        <Text style={[styles.heroTitle, compact && styles.heroTitleCompact]}>
          {TRAVEL_BANNER_CONTENT.title}
        </Text>
        <Text style={[styles.heroSubtitle, compact && styles.heroSubtitleCompact]}>
          {TRAVEL_BANNER_CONTENT.subtitle}
        </Text>

        <View style={styles.ctaRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(TRAVEL_BANNER_CONTENT.primaryCta.href as Href)}
            style={styles.primaryCta}
          >
            <Text style={styles.primaryCtaText}>{TRAVEL_BANNER_CONTENT.primaryCta.label}</Text>
            <Ionicons name="arrow-forward" size={18} color="#ffffff" />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(TRAVEL_BANNER_CONTENT.secondaryCta.href as Href)}
            style={styles.secondaryCta}
          >
            <Ionicons name="sparkles-outline" size={17} color="#f8fafc" />
            <Text style={styles.secondaryCtaText}>{TRAVEL_BANNER_CONTENT.secondaryCta.label}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/experience" as Href)}
            style={styles.ghostCta}
          >
            <Ionicons name="cube-outline" size={16} color="#bae6fd" />
            <Text style={styles.ghostCtaText}>Xem toàn cảnh 3D</Text>
          </Pressable>
        </View>
      </View>

      {/* Bottom scroll cue to smoothly enter the TravelAI content below */}
      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={handleScrollToContent}
          style={styles.scrollCue}
        >
          <Text style={styles.scrollCueText}>Cuộn xuống để khám phá TravelAI</Text>
          <Ionicons name="chevron-down" size={18} color="#e2e8f0" />
        </Pressable>
      </View>
    </div>
  );
}

const styles = StyleSheet.create({
  topBar: {
    zIndex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 32,
    paddingTop: 22,
    gap: 12,
  },
  topBarCompact: {
    paddingHorizontal: 16,
    paddingTop: 16,
    flexWrap: "wrap",
  },
  brandBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(7, 24, 42, 0.62)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
  },
  brandBadgeText: {
    color: "#e0f2fe",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.9,
  },
  sourceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  sourceChipText: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "600",
  },
  centerWrap: {
    zIndex: 2,
    width: "100%",
    maxWidth: 1120,
    alignSelf: "center",
    paddingHorizontal: 32,
    gap: 18,
  },
  centerWrapCompact: {
    paddingHorizontal: 18,
    gap: 14,
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 54,
    lineHeight: 62,
    fontWeight: "800",
    maxWidth: 820,
    letterSpacing: -0.8,
  },
  heroTitleCompact: {
    fontSize: 32,
    lineHeight: 40,
  },
  heroSubtitle: {
    color: "rgba(241, 245, 249, 0.92)",
    fontSize: 18,
    lineHeight: 28,
    maxWidth: 640,
  },
  heroSubtitleCompact: {
    fontSize: 15,
    lineHeight: 23,
  },
  ctaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
    marginTop: 8,
  },
  primaryCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#087fba",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
  },
  primaryCtaText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.32)",
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 999,
  },
  secondaryCtaText: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  ghostCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: "rgba(7, 24, 42, 0.5)",
    borderWidth: 1,
    borderColor: "rgba(186, 230, 253, 0.25)",
  },
  ghostCtaText: {
    color: "#bae6fd",
    fontSize: 13,
    fontWeight: "600",
  },
  bottomBar: {
    zIndex: 2,
    alignItems: "center",
    paddingBottom: 22,
    paddingTop: 12,
  },
  scrollCue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(7, 24, 42, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  scrollCueText: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "600",
  },
});
