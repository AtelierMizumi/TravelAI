import * as Linking from "expo-linking";
import { Text } from "react-native";
import { useTheme } from "@/context/theme";
import { parseImageAttribution } from "@/services/image-attribution";
import { landmarkCredit } from "@/services/landmark-media";
import type { Place } from "@/services/types";

export function ImageCredit({ place }: { place: Place }) {
  const { tokens } = useTheme();
  const curated = landmarkCredit(place);
  const credit = curated
    ? { text: `${curated.text} · Wikimedia`, url: curated.source }
    : place.imageAttribution
      ? parseImageAttribution(place.imageAttribution)
      : null;
  if (!credit) return null;
  const style = { fontSize: 12, color: tokens.muted, lineHeight: 18 };
  const { text, url } = credit;
  if (!url) return <Text style={style}>Ảnh: {text}</Text>;
  return (
    <Text accessibilityRole="link" onPress={() => void Linking.openURL(url)} style={style}>
      Ảnh: {text} ↗
    </Text>
  );
}
