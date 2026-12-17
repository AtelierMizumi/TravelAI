import { Image } from "expo-image";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { useTheme } from "@/context/theme";
import { useState } from "react";
import { Text, View } from "react-native";
import { apiBaseUrl } from "@/services/api";
import { ui } from "./ui";

export function CatalogPhoto({
  source,
  label,
  fallback,
  height = 220,
}: {
  source?: string | null;
  label: string;
  fallback?: string | null;
  height?: number;
}) {
  const { tokens } = useTheme();
  const [failed, setFailed] = useState<string[]>([]);
  const candidate = [source, fallback].find((value) => value && !failed.includes(value));
  const uri = candidate?.startsWith("/")
    ? candidate.startsWith("/images/")
      ? candidate
      : apiBaseUrl().replace(/\/api$/, "") + candidate
    : candidate;

  return (
    <View style={{ gap: 6 }}>
      {uri ? (
        <Image
          key={uri}
          source={{ uri }}
          accessibilityLabel={label}
          contentFit="cover"
          style={[ui.image, { height, borderRadius: tokens.radiusMd, backgroundColor: tokens.surfaceAlt }]}
          onError={() => setFailed((values) => [...values, candidate!])}
        />
      ) : (
        <View
          style={[
            ui.image,
            {
              height,
              borderRadius: tokens.radiusMd,
              backgroundColor: tokens.surfaceAlt,
              borderWidth: 1,
              borderColor: tokens.border,
              justifyContent: "center",
              alignItems: "center",
              gap: 10,
            },
          ]}
        >
          <Ionicons name="image-outline" size={36} color={tokens.inkMuted} />
          <Text style={[ui.label, { color: tokens.ink }]}>Chưa có ảnh phù hợp</Text>
          <Text style={{ color: tokens.inkMuted }}>
            Bạn vẫn có thể xem lịch và đặt chỗ.
          </Text>
        </View>
      )}
      {!!candidate && candidate === fallback && candidate !== source && (
        <Text style={{ color: tokens.inkMuted, fontSize: 12 }}>
          Ảnh điểm đến minh họa, không phải ảnh phòng hoặc phương tiện.
        </Text>
      )}
    </View>
  );
}
