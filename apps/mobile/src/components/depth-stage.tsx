import { type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";

/** Static ocean shell. Viewer interaction belongs inside the viewer, never on the page. */
export function DepthStage({ children }: PropsWithChildren) {
  return <View style={s.viewport} testID="depth-viewport">
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[s.orbit, s.far]}><View style={s.meridian} /><View style={s.equator} /></View>
      <View style={[s.orbit, s.near]}><View style={s.innerOrbit} /></View>
      <View style={s.horizon} />
    </View>
    <View testID="depth-camera" style={s.camera}>{children}</View>
  </View>;
}

const s = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden", backgroundColor: "#f7fafc" },
  camera: { flex: 1 },
  orbit: { position: "absolute", borderWidth: 1, borderColor: "rgba(186, 224, 245, 0.22)", borderRadius: 500 },
  far: { width: 610, height: 610, right: -300, top: -120, backgroundColor: "rgba(226, 243, 252, 0.24)" },
  meridian: { width: "55%", height: "100%", borderRadius: 500, borderWidth: 1, borderColor: "rgba(186, 224, 245, 0.16)", alignSelf: "center" },
  equator: { position: "absolute", top: "34%", height: "32%", width: "100%", borderRadius: 500, borderWidth: 1, borderColor: "rgba(186, 224, 245, 0.16)" },
  near: { width: 430, height: 430, left: -290, top: "48%", backgroundColor: "rgba(226, 243, 252, 0.18)", borderWidth: 28, borderColor: "rgba(240, 248, 253, 0.3)" },
  innerOrbit: { margin: 36, flex: 1, borderRadius: 500, borderWidth: 1, borderColor: "rgba(186, 224, 245, 0.18)" },
  horizon: { position: "absolute", top: "72%", left: "12%", width: "80%", height: 1, backgroundColor: "rgba(203, 230, 246, 0.22)" },
});
