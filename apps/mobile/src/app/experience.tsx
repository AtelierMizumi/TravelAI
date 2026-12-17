import { ScrollView, StyleSheet } from "react-native";
import { Travel3DIntro } from "@/components/intro-3d/Travel3DIntro";
import { useTheme } from "@/context/theme";

export default function ExperienceRoute() {
  const { tokens } = useTheme();
  return (
    <ScrollView style={[styles.page, { backgroundColor: tokens.bg }]} contentContainerStyle={styles.content}>
      <Travel3DIntro />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
});
