import { useTheme } from "@/context/theme";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Action, ui } from "./ui";
import { isoDay, monthDays } from "@/services/calendar";

export function DateField({
  label,
  value,
  onChange,
  min,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
}) {
  const { tokens } = useTheme();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(new Date());
  const year = month.getFullYear();
  const index = month.getMonth();
  function show() {
    const initial = value || min;
    setMonth(initial ? new Date(`${initial}T12:00:00`) : new Date());
    setOpen(true);
  }
  return (
    <View style={{ gap: 8 }}>
      <Text style={[ui.label, { color: tokens.ink }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || "Chọn ngày"}`}
        onPress={show}
        style={[
          styles.input,
          {
            borderColor: tokens.border,
            backgroundColor: tokens.surface,
            borderRadius: tokens.radiusMd,
          },
        ]}
      >
        <Text style={[ui.text, { color: tokens.ink }]}>
          {value ? value.split("-").reverse().join("/") : "Chọn ngày trên lịch"}  ▦
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.overlay}>
          <View
            style={[
              styles.panel,
              {
                backgroundColor: tokens.surface,
                borderColor: tokens.border,
                borderRadius: tokens.radiusLg,
              },
            ]}
            accessibilityViewIsModal
          >
            <Text accessibilityRole="header" style={[ui.heading, { color: tokens.ink }]}>
              {label}
            </Text>
            <View style={styles.bar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tháng trước"
                onPress={() => setMonth(new Date(year, index - 1, 1))}
                style={styles.arrow}
              >
                <Text style={{ color: tokens.ink, fontSize: 18 }}>‹</Text>
              </Pressable>
              <Text style={[ui.label, { color: tokens.ink }]}>
                Tháng {index + 1} năm {year}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tháng sau"
                onPress={() => setMonth(new Date(year, index + 1, 1))}
                style={styles.arrow}
              >
                <Text style={{ color: tokens.ink, fontSize: 18 }}>›</Text>
              </Pressable>
            </View>
            <View style={styles.grid}>
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => (
                <View key={day} style={styles.cell}>
                  <Text style={[ui.label, { color: tokens.inkMuted }]}>{day}</Text>
                </View>
              ))}
              {monthDays(year, index).map((day, cell) => {
                const date = day ? isoDay(year, index, day) : "";
                const disabled = !day || (!!min && date < min);
                const selected = date === value;
                return (
                  <Pressable
                    key={cell}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={date || "Ngày trống"}
                    accessibilityState={{ disabled, selected }}
                    onPress={() => {
                      onChange(date);
                      setOpen(false);
                    }}
                    style={[
                      styles.cell,
                      { borderRadius: tokens.radiusSm },
                      selected && { backgroundColor: tokens.accent },
                      disabled && { opacity: 0.3 },
                    ]}
                  >
                    <Text style={{ color: selected ? tokens.onAccent : tokens.ink }}>
                      {day || ""}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Action secondary title="Đóng lịch" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, paddingHorizontal: 15, paddingVertical: 13, minHeight: 48, justifyContent: "center" },
  overlay: { flex: 1, backgroundColor: "rgba(18, 24, 23, 0.56)", justifyContent: "center", alignItems: "center", padding: 16 },
  panel: { width: "100%", maxWidth: 390, borderWidth: 1, padding: 18, gap: 14 },
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  arrow: { padding: 12, minWidth: 44, alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "14.2857%", minHeight: 44, alignItems: "center", justifyContent: "center" },
});
