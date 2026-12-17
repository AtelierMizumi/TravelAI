import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { INTRO_CAPTIONS } from "./Travel3DController";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function Travel3DIntro() {
  const { height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const opening = INTRO_CAPTIONS[0];

  const ringOffset = useSharedValue(390);
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      ringOffset.value = 0;
      floatY.value = 0;
      return;
    }
    ringOffset.value = withTiming(0, {
      duration: 1150,
      easing: Easing.bezier(0.22, 0.8, 0.22, 1),
    });
    floatY.value = withRepeat(
      withTiming(-6, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [floatY, reducedMotion, ringOffset]);

  const ringAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: ringOffset.value,
  }));

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <LinearGradient
      colors={["#071828", "#0d3047", "#14485c"]}
      style={[styles.container, { minHeight: Math.max(height - 96, 480) }]}
    >
      <View style={styles.crest}>
        <Ionicons name="compass-outline" size={15} color="#fbbf24" />
        <Text style={styles.crestText}>TRAVELAI · VIỆT NAM</Text>
      </View>
      <Animated.View style={[styles.center, floatStyle]}>
        <View style={styles.ringBadge}>
          <Svg width={132} height={132} viewBox="0 0 140 140" style={styles.ringSvg}>
            <Circle
              cx={70}
              cy={70}
              r={62}
              fill="none"
              stroke="rgba(251, 191, 36, 0.18)"
              strokeWidth={1.2}
            />
            <AnimatedCircle
              cx={70}
              cy={70}
              r={62}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeDasharray="390"
              animatedProps={ringAnimatedProps}
            />
          </Svg>
          <Text style={styles.monogram}>
            T<Text style={styles.monogramDot}>·</Text>
            <Text style={styles.monogramAccent}>AI</Text>
          </Text>
        </View>
        <Text style={styles.eyebrow}>{opening.eyebrow}</Text>
        <Text style={styles.title}>{opening.title}</Text>
        <Text style={styles.subtitle}>{opening.subtitle}</Text>
      </Animated.View>
      <View style={styles.cue}>
        <Text style={styles.cueText}>Vuốt lên để vào trang chủ</Text>
        <Ionicons name="chevron-down" size={16} color="#e2e8f0" />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingHorizontal: 20,
    paddingVertical: 28,
    justifyContent: "space-between",
    alignItems: "center",
  },
  crest: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  crestText: { color: "#fef3c7", fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  center: { alignItems: "center", gap: 12 },
  ringBadge: {
    width: 132,
    height: 132,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  ringSvg: {
    position: "absolute",
    transform: [{ rotate: "-90deg" }],
  },
  monogram: { color: "#ffffff", fontSize: 24, fontWeight: "800", letterSpacing: -0.6 },
  monogramDot: { color: "#fbbf24" },
  monogramAccent: { color: "#38bdf8" },
  eyebrow: { color: "#fcd34d", fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  title: { color: "#ffffff", fontSize: 30, lineHeight: 38, fontWeight: "800", textAlign: "center" },
  subtitle: { color: "#e2e8f0", fontSize: 14, lineHeight: 22, textAlign: "center" },
  cue: { flexDirection: "row", alignItems: "center", gap: 6 },
  cueText: { color: "#e2e8f0", fontSize: 12, fontWeight: "600" },
});
