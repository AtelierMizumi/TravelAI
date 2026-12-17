import { Image, type ImageSource } from "expo-image";
import { type PropsWithChildren, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface WipeState {
  id: number;
  source: ImageSource | string | number;
  oxPct: number;
  oyPct: number;
  expanded: boolean;
}

export interface RadialWipeStageProps extends PropsWithChildren {
  activeKey: string;
  source: ImageSource | string | number;
  accentColor?: string;
  originPct?: { x: number; y: number };
  hovered?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Cross-platform radial circle wipe + dual shockwave ring transition
 * adapted from hoa-kit (`occasions.js`: `#occWipe` + `#occRingC` / `#occRingG`).
 */
export function RadialWipeStage({
  activeKey,
  source,
  accentColor = "#087fba",
  originPct,
  hovered = false,
  style,
  children,
}: RadialWipeStageProps) {
  const reducedMotion = useReducedMotion();
  const prevKeyRef = useRef(activeKey);
  const seqRef = useRef(0);

  const [baseSource, setBaseSource] = useState<ImageSource | string | number>(source);
  const [wipe, setWipe] = useState<WipeState | null>(null);

  const nativeFade = useSharedValue(1);
  const nativeScale = useSharedValue(1);
  const nativeRingR = useSharedValue(0);
  const nativeRingOpacity = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      prevKeyRef.current = activeKey;
      return;
    }
    if (prevKeyRef.current === activeKey) {
      const syncTimer = setTimeout(() => setBaseSource(source), 0);
      return () => clearTimeout(syncTimer);
    }
    prevKeyRef.current = activeKey;

    const oxPct = originPct?.x ?? 50;
    const oyPct = originPct?.y ?? 50;
    const nextId = ++seqRef.current;

    if (Platform.OS === "web") {
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        setWipe({ id: nextId, source, oxPct, oyPct, expanded: false });
        raf2 = window.requestAnimationFrame(() => {
          setWipe((cur) => (cur && cur.id === nextId ? { ...cur, expanded: true } : cur));
        });
      });
      const commitTimer = window.setTimeout(() => {
        setBaseSource(source);
        setWipe((cur) => (cur && cur.id === nextId ? null : cur));
      }, 790);
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
        window.clearTimeout(commitTimer);
      };
    }

    const startTimer = setTimeout(() => {
      setWipe({ id: nextId, source, oxPct, oyPct, expanded: true });
    }, 0);
    nativeFade.set(0);
    nativeScale.set(1.045);
    nativeRingR.set(6);
    nativeRingOpacity.set(0.85);

    nativeFade.set(withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));
    nativeScale.set(withTiming(1, { duration: 560, easing: Easing.out(Easing.cubic) }));
    nativeRingR.set(withTiming(460, { duration: 680, easing: Easing.out(Easing.exp) }));
    nativeRingOpacity.set(withTiming(0, { duration: 680, easing: Easing.out(Easing.quad) }));

    const nativeTimer = setTimeout(() => {
      setBaseSource(source);
      setWipe((cur) => (cur && cur.id === nextId ? null : cur));
    }, 700);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(nativeTimer);
    };
  }, [
    activeKey,
    nativeFade,
    nativeRingOpacity,
    nativeRingR,
    nativeScale,
    originPct?.x,
    originPct?.y,
    reducedMotion,
    source,
  ]);

  const nativeWipeStyle = useAnimatedStyle(() => ({
    opacity: nativeFade.value,
    transform: [{ scale: nativeScale.value }],
  }));

  const nativeRingProps = useAnimatedProps(() => ({
    r: nativeRingR.value,
    opacity: nativeRingOpacity.value,
  }));

  const webHoverScaleStyle =
    Platform.OS === "web"
      ? ({
          transform: [{ scale: hovered && !reducedMotion ? 1.048 : 1 }],
          transition: reducedMotion
            ? "none"
            : "transform 680ms cubic-bezier(0.22, 1, 0.36, 1)",
        } as any)
      : undefined;

  const displayedBase = reducedMotion ? source : baseSource;

  return (
    <View style={[styles.root, style]}>
      <View style={[StyleSheet.absoluteFill, webHoverScaleStyle]} pointerEvents="none">
        <Image
          source={displayedBase}
          contentFit="cover"
          transition={0}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {!reducedMotion && wipe && Platform.OS === "web" && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              clipPath: wipe.expanded
                ? `circle(150% at ${wipe.oxPct}% ${wipe.oyPct}%)`
                : `circle(0% at ${wipe.oxPct}% ${wipe.oyPct}%)`,
              WebkitClipPath: wipe.expanded
                ? `circle(150% at ${wipe.oxPct}% ${wipe.oyPct}%)`
                : `circle(0% at ${wipe.oxPct}% ${wipe.oyPct}%)`,
              transition: wipe.expanded
                ? "clip-path 760ms cubic-bezier(0.22, 0.8, 0.22, 1), -webkit-clip-path 760ms cubic-bezier(0.22, 0.8, 0.22, 1)"
                : "none",
            }}
          >
            <Image
              source={wipe.source}
              contentFit="cover"
              transition={0}
              style={StyleSheet.absoluteFill}
            />
          </div>

          <svg
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              overflow: "hidden",
            }}
          >
            <circle
              cx={`${wipe.oxPct}%`}
              cy={`${wipe.oyPct}%`}
              r={wipe.expanded ? "125%" : "2%"}
              fill="none"
              stroke={accentColor}
              strokeWidth={14}
              style={{
                opacity: wipe.expanded ? 0 : 0.28,
                transition: wipe.expanded
                  ? "r 820ms cubic-bezier(0.19, 1, 0.22, 1), opacity 820ms ease-out"
                  : "none",
              }}
            />
            <circle
              cx={`${wipe.oxPct}%`}
              cy={`${wipe.oyPct}%`}
              r={wipe.expanded ? "125%" : "2%"}
              fill="none"
              stroke="#ffffff"
              strokeWidth={1.6}
              style={{
                opacity: wipe.expanded ? 0 : 0.85,
                transition: wipe.expanded
                  ? "r 780ms cubic-bezier(0.19, 1, 0.22, 1), opacity 780ms ease-out"
                  : "none",
              }}
            />
          </svg>
        </>
      )}

      {!reducedMotion && wipe && Platform.OS !== "web" && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, nativeWipeStyle]}
          >
            <Image
              source={wipe.source}
              contentFit="cover"
              transition={0}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%">
              <AnimatedCircle
                cx={`${wipe.oxPct}%`}
                cy={`${wipe.oyPct}%`}
                fill="none"
                stroke={accentColor}
                strokeWidth={2}
                animatedProps={nativeRingProps}
              />
            </Svg>
          </View>
        </>
      )}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "relative",
    overflow: "hidden",
  },
});
