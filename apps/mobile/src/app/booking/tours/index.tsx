import { View } from "react-native";
import { AdBanner } from "@/components/ad-banner";
import { Catalog } from "@/components/catalog";
export default function Tours() {
  return (
    <View style={{ flex: 1 }}>
      <AdBanner placement="TOUR_LIST" />
      <Catalog kind="tours" />
    </View>
  );
}
