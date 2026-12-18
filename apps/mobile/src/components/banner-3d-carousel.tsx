import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useAuth } from "@/context/auth";
import { RadialWipeStage } from "@/components/radial-wipe-stage";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import { MARKETPLACE_ENABLED } from "@/services/feature-flags";
import {
  buildHomeBannerSlides,
  compute3DTilt,
  stepSlideIndex,
  type Banner3DSlide,
} from "@/services/banner-3d";
import type { AdPlacementResponse } from "@/services/marketplace";

const AUTOPLAY_MS = 5500;

export function Banner3DCarousel() {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const compact = width < 780;
  const reducedMotion = useReducedMotion();

  const ads = useResource<AdPlacementResponse>(
    MARKETPLACE_ENABLED ? "/marketplace/ads?placement=HOME_TOP" : null,
    0,
    true,
  );
  useEffect(() => {
    if (!MARKETPLACE_ENABLED) return;
    ads.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const slides = useMemo(() => buildHomeBannerSlides(ads.data), [ads.data]);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, visible: false });
  const trackedAds = useRef<Set<number>>(new Set());

  const safeIndex = index < slides.length ? index : 0;
  const activeSlide: Banner3DSlide = slides[safeIndex];
  const nextSlide: Banner3DSlide = slides[stepSlideIndex(safeIndex, 1, slides.length)];

  // 3D Tilt & Parallax shared values (Motion Primitives + React Bits TiltedCard)
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const parallaxX = useSharedValue(0);
  const parallaxY = useSharedValue(0);

  // Slide 3D perspective transition (Motion.so + React Bits Depth Carousel)
  const slideRotateY = useSharedValue(0);
  const slideScale = useSharedValue(1);
  const slideOpacity = useSharedValue(1);

  // Anime.js-style staggered text entrance
  const badgeY = useSharedValue(0);
  const badgeOpacity = useSharedValue(1);
  const titleY = useSharedValue(0);
  const titleOpacity = useSharedValue(1);
  const subY = useSharedValue(0);
  const subOpacity = useSharedValue(1);
  const ctaY = useSharedValue(0);
  const ctaOpacity = useSharedValue(1);

  // Motion Primitives Border Trail sweep & autoplay progress bar
  const borderSweep = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    borderSweep.set(
      withRepeat(
        withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.ease) }),
        -1,
        true,
      ),
    );
  }, [borderSweep, reducedMotion]);

  const triggerSlideEntrance = useCallback(
    (direction: number) => {
      if (reducedMotion) return;
      slideRotateY.set(direction * 14);
      slideScale.set(0.96);
      slideOpacity.set(0.45);
      slideRotateY.set(withSpring(0, { stiffness: 170, damping: 18, mass: 0.9 }));
      slideScale.set(withSpring(1, { stiffness: 180, damping: 18 }));
      slideOpacity.set(withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) }));

      // Staggered Anime.js-style reveal: badge -> title -> subtitle -> CTA
      badgeY.set(14);
      badgeOpacity.set(0);
      badgeY.set(withSpring(0, { stiffness: 200, damping: 20 }));
      badgeOpacity.set(withTiming(1, { duration: 280 }));

      titleY.set(20);
      titleOpacity.set(0);
      titleY.set(withDelay(70, withSpring(0, { stiffness: 190, damping: 19 })));
      titleOpacity.set(withDelay(70, withTiming(1, { duration: 320 })));

      subY.set(22);
      subOpacity.set(0);
      subY.set(withDelay(140, withSpring(0, { stiffness: 180, damping: 20 })));
      subOpacity.set(withDelay(140, withTiming(1, { duration: 320 })));

      ctaY.set(18);
      ctaOpacity.set(0);
      ctaY.set(
        withDelay(210, withSequence(withSpring(-2, { stiffness: 240, damping: 16 }), withSpring(0))),
      );
      ctaOpacity.set(withDelay(210, withTiming(1, { duration: 300 })));
    },
    [
      badgeOpacity,
      badgeY,
      ctaOpacity,
      ctaY,
      reducedMotion,
      slideOpacity,
      slideRotateY,
      slideScale,
      subOpacity,
      subY,
      titleOpacity,
      titleY,
    ],
  );

  const goTo = useCallback(
    (deltaOrAbsolute: number, isAbsolute = false) => {
      setIndex((prev) => {
        const next = isAbsolute
          ? ((deltaOrAbsolute % slides.length) + slides.length) % slides.length
          : stepSlideIndex(prev, deltaOrAbsolute, slides.length);
        const dir = isAbsolute ? (next >= prev ? 1 : -1) : deltaOrAbsolute >= 0 ? 1 : -1;
        triggerSlideEntrance(dir);
        return next;
      });
    },
    [slides.length, triggerSlideEntrance],
  );

  // Autoplay + animated progress bar
  useEffect(() => {
    if (hovered || slides.length <= 1) return;
    progress.set(0);
    if (!reducedMotion) {
      progress.set(withTiming(1, { duration: AUTOPLAY_MS, easing: Easing.linear }));
    }
    const timer = setInterval(() => {
      goTo(1);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [goTo, hovered, progress, reducedMotion, safeIndex, slides.length]);

  // Track ad impression when an ad slide is visible
  useEffect(() => {
    if (!activeSlide.isAd || !activeSlide.adBannerId || trackedAds.current.has(activeSlide.adBannerId)) {
      return;
    }
    trackedAds.current.add(activeSlide.adBannerId);
    void api("/marketplace/ads/events", {
      method: "POST",
      body: { bannerId: activeSlide.adBannerId, eventType: "IMPRESSION", sessionId: "HOME_TOP" },
    }).catch(() => {});
  }, [activeSlide]);

  const card3DStyle = useAnimatedStyle(() => ({
    opacity: slideOpacity.value,
    transform: [
      { perspective: 1100 },
      { rotateX: `${tiltX.value}deg` },
      { rotateY: `${tiltY.value + slideRotateY.value}deg` },
      { scale: slideScale.value },
    ],
  }));

  const parallaxBgStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -parallaxX.value * 0.6 },
      { translateY: -parallaxY.value * 0.6 },
      { scale: 1.07 },
    ],
  }));

  const parallaxFgStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: parallaxX.value * 0.45 }, { translateY: parallaxY.value * 0.45 }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [{ translateY: badgeY.value }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));
  const subStyle = useAnimatedStyle(() => ({
    opacity: subOpacity.value,
    transform: [{ translateY: subY.value }],
  }));
  const ctaStyle = useAnimatedStyle(() => ({
    opacity: ctaOpacity.value,
    transform: [{ translateY: ctaY.value }],
  }));

  const borderTrailStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (borderSweep.value - 0.5) * 260 }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  const handleOpenSlide = (slide: Banner3DSlide) => {
    if (slide.isAd && slide.adBannerId) {
      void api("/marketplace/ads/events", {
        method: "POST",
        body: { bannerId: slide.adBannerId, eventType: "CLICK", sessionId: "HOME_TOP" },
      }).catch(() => {});
    }
    if (slide.targetUrl.startsWith("/")) {
      router.push(slide.targetUrl as Href);
    } else {
      void Linking.openURL(slide.targetUrl);
    }
  };

  const webPointerHandlers =
    Platform.OS === "web"
      ? {
          onMouseEnter: () => setHovered(true),
          onMouseMove: (event: any) => {
            if (reducedMotion) return;
            const rect = event.currentTarget?.getBoundingClientRect?.();
            if (!rect || rect.width <= 0 || rect.height <= 0) return;
            const relX = (event.clientX - rect.left) / rect.width;
            const relY = (event.clientY - rect.top) / rect.height;
            const next = compute3DTilt(relX * 2 - 1, relY * 2 - 1);
            tiltX.value = withSpring(next.rotateX, { stiffness: 220, damping: 20 });
            tiltY.value = withSpring(next.rotateY, { stiffness: 220, damping: 20 });
            parallaxX.value = withSpring(next.parallaxX, { stiffness: 200, damping: 22 });
            parallaxY.value = withSpring(next.parallaxY, { stiffness: 200, damping: 22 });
            setSpotlight({ x: Math.round(relX * 100), y: Math.round(relY * 100), visible: true });
          },
          onMouseLeave: () => {
            setHovered(false);
            tiltX.value = withSpring(0, { stiffness: 160, damping: 16 });
            tiltY.value = withSpring(0, { stiffness: 160, damping: 16 });
            parallaxX.value = withSpring(0, { stiffness: 160, damping: 16 });
            parallaxY.value = withSpring(0, { stiffness: 160, damping: 16 });
            setSpotlight((prev) => ({ ...prev, visible: false }));
          },
        }
      : {};

  return (
    <View style={styles.wrapper} {...(webPointerHandlers as object)}>
      <Animated.View style={[styles.stage, compact && styles.stageCompact, card3DStyle]}>
        {/* Motion Primitives: Glowing Border Trail along top rim */}
        <View style={styles.borderTrailTrack} pointerEvents="none">
          <Animated.View style={[styles.borderTrailBeam, borderTrailStyle]}>
            <LinearGradient
              colors={["transparent", activeSlide.accent, "#ffffff", activeSlide.accent, "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>

        {/* Background image with inverse 3D parallax + hoa-kit radial circle wipe */}
        <Animated.View style={[StyleSheet.absoluteFill, parallaxBgStyle]} pointerEvents="none">
          <RadialWipeStage
            activeKey={activeSlide.id}
            source={{ uri: activeSlide.imageUrl }}
            accentColor={activeSlide.accent}
            hovered={hovered}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        {/* Deep cinematic gradient scrim */}
        <LinearGradient
          colors={["rgba(7,24,42,0.86)", "rgba(7,35,61,0.58)", "rgba(7,24,42,0.30)"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* React Bits: Cursor-tracking Spotlight overlay (Web) */}
        {Platform.OS === "web" && spotlight.visible && !reducedMotion && (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundImage: `radial-gradient(420px circle at ${spotlight.x}% ${spotlight.y}%, rgba(255,255,255,0.22), transparent 62%)`,
              },
            ]}
          />
        )}

        {/* Foreground content with positive 3D parallax + Anime.js stagger */}
        <Animated.View style={[styles.body, compact && styles.bodyCompact, parallaxFgStyle]}>
          <View style={styles.copyColumn}>
            <Animated.View style={[styles.eyebrowRow, badgeStyle]}>
              {activeSlide.isAd && (
                <View style={styles.adBadge}>
                  <Text style={styles.adBadgeText}>{activeSlide.adLabel || "Quảng cáo"}</Text>
                </View>
              )}
              <View style={[styles.eyebrowPill, { borderColor: `${activeSlide.accent}88` }]}>
                <Ionicons name="sparkles" size={13} color="#fff" />
                <Text style={styles.eyebrowText}>{activeSlide.eyebrow}</Text>
              </View>
            </Animated.View>

            <Animated.Text style={[styles.title, compact && styles.titleCompact, titleStyle]}>
              {activeSlide.title}
            </Animated.Text>

            <Animated.Text style={[styles.subtitle, subStyle]} numberOfLines={2}>
              {activeSlide.subtitle}
            </Animated.Text>

            <Animated.View style={[styles.actionsRow, ctaStyle]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => handleOpenSlide(activeSlide)}
                style={[styles.ctaButton, { backgroundColor: activeSlide.accent }]}
              >
                <Text style={styles.ctaText}>{activeSlide.ctaLabel}</Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </Pressable>

              <View style={styles.navButtons}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Banner trước"
                  onPress={() => goTo(-1)}
                  style={styles.navCircle}
                >
                  <Ionicons name="chevron-back" size={18} color="#fff" />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Banner tiếp theo"
                  onPress={() => goTo(1)}
                  style={styles.navCircle}
                >
                  <Ionicons name="chevron-forward" size={18} color="#fff" />
                </Pressable>
              </View>
            </Animated.View>
          </View>

          {/* 3D Depth Preview Card for next slide on desktop/tablet */}
          {!compact && slides.length > 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Chuyển sang ${nextSlide.title}`}
              onPress={() => goTo(1)}
              style={styles.nextCard}
            >
              <Image source={{ uri: nextSlide.imageUrl }} style={styles.nextCardImg} contentFit="cover" />
              <LinearGradient
                colors={["transparent", "rgba(7,24,42,0.88)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.nextCardCopy}>
                <Text style={styles.nextCardEyebrow}>TIẾP THEO · 3D SLIDE</Text>
                <Text style={styles.nextCardTitle} numberOfLines={2}>
                  {nextSlide.title}
                </Text>
              </View>
            </Pressable>
          )}
        </Animated.View>

        {/* Bottom dots + autoplay progress bar */}
        <View style={styles.footer}>
          <View style={styles.dots}>
            {slides.map((s, i) => {
              const active = i === safeIndex;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Slide ${i + 1}`}
                  onPress={() => goTo(i, true)}
                  style={[styles.dot, active && styles.dotActive]}
                />
              );
            })}
          </View>
          <Text style={styles.counter}>
            0{safeIndex + 1} / 0{slides.length}
          </Text>
        </View>

        <View style={styles.progressTrack} pointerEvents="none">
          <Animated.View style={[styles.progressFill, { backgroundColor: activeSlide.accent }, progressStyle]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    marginVertical: 14,
  },
  stage: {
    minHeight: 280,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#07182a",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    shadowColor: "#073558",
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
    justifyContent: "space-between",
  },
  stageCompact: {
    minHeight: 250,
  },
  borderTrailTrack: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    zIndex: 4,
    overflow: "hidden",
  },
  borderTrailBeam: {
    width: 240,
    height: 3,
    alignSelf: "center",
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 24,
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 14,
    zIndex: 2,
  },
  bodyCompact: {
    flexDirection: "column",
    alignItems: "flex-start",
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  copyColumn: {
    flex: 1,
    gap: 10,
    maxWidth: 640,
  },
  eyebrowRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  adBadge: {
    backgroundColor: "#fef3c7",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  adBadgeText: {
    color: "#92400e",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  eyebrowPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  eyebrowText: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  title: {
    color: "#ffffff",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
  },
  titleCompact: {
    fontSize: 21,
    lineHeight: 27,
  },
  subtitle: {
    color: "rgba(241,245,249,0.9)",
    fontSize: 14,
    lineHeight: 21,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  ctaText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  navButtons: {
    flexDirection: "row",
    gap: 8,
  },
  navCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  nextCard: {
    width: 220,
    height: 170,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    transform: [{ perspective: 900 }, { rotateY: "-14deg" }, { scale: 0.96 }],
    justifyContent: "flex-end",
  },
  nextCardImg: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  nextCardCopy: {
    padding: 12,
    gap: 3,
  },
  nextCardEyebrow: {
    color: "#bae6fd",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  nextCardTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingBottom: 14,
    zIndex: 2,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.38)",
  },
  dotActive: {
    width: 26,
    backgroundColor: "#ffffff",
  },
  counter: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  progressTrack: {
    height: 3,
    width: "100%",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  progressFill: {
    height: "100%",
  },
});
