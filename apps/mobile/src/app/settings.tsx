import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import {
  Action,
  Card,
  ErrorText,
  Field,
  Nav,
  Screen,
  ui,
  useAction,
} from "@/components/ui";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { api } from "@/services/api";
import { useState } from "react";
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export default function Settings() {
  const { user, signOut } = useAuth();
  const { tokens } = useTheme();
  const action = useAction();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 860;
  const [oldPassword, setOld] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const initial = user?.name?.trim().charAt(0).toUpperCase() || "T";
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  return (
    <Screen title="Cài đặt tài khoản" protected>
      <View style={[styles.layout, compact && styles.layoutCompact]}>
        <View style={[styles.leftCol, compact && styles.colFull]}>
          <Card>
            <Text style={[styles.kicker, { color: tokens.accent }]}>
              TÀI KHOẢN & ĐIỀU HƯỚNG
            </Text>
            <View style={[styles.accountRow, { borderBottomColor: tokens.border }]}>
              <View
                style={[
                  styles.avatarBox,
                  {
                    backgroundColor: tokens.accentSoft,
                    borderColor: tokens.border,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <Text style={[styles.avatarInitial, { color: tokens.accent }, displayFont]}>
                  {initial}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.userName, { color: tokens.ink }]}>{user?.name}</Text>
                <Text style={[styles.userEmail, { color: tokens.inkMuted }]}>{user?.email}</Text>
              </View>
            </View>

            <View style={styles.navList}>
              <View style={[styles.navItem, { borderBottomColor: tokens.border }]}>
                <Nav href="/profile">Thông tin cá nhân và ảnh đại diện →</Nav>
              </View>
              <View style={[styles.navItem, { borderBottomColor: tokens.border }]}>
                <Nav href="/notifications">Thông báo trong ứng dụng →</Nav>
              </View>
              <View style={[styles.navItem, { borderBottomColor: tokens.border }]}>
                <Nav href="/messages">Tin nhắn và người theo dõi →</Nav>
              </View>
              <View style={[styles.navItem, styles.navItemLast]}>
                <Nav href="/policy">Chính sách đặt chỗ SIMULATED →</Nav>
              </View>
            </View>
          </Card>
        </View>

        <View style={[styles.rightCol, compact && styles.colFull]}>
          <Card>
            <Text style={[styles.kicker, { color: tokens.accent }]}>
              BẢO MẬT PHIÊN ĐĂNG NHẬP
            </Text>
            <View style={[styles.securityHead, { borderBottomColor: tokens.border }]}>
              <View
                style={[
                  styles.securityIcon,
                  {
                    backgroundColor: tokens.accentSoft,
                    borderColor: tokens.border,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <Ionicons name="shield-checkmark-outline" size={22} color={tokens.accent} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[ui.heading, { color: tokens.ink }]}>Mật khẩu và bảo mật</Text>
                <Text style={[styles.securityNote, { color: tokens.inkMuted }]}>
                  Sau khi đổi mật khẩu thành công, toàn bộ phiên đăng nhập hiện tại sẽ tự động đăng xuất.
                </Text>
              </View>
            </View>

            <Field
              label="Mật khẩu hiện tại"
              secureTextEntry
              value={oldPassword}
              onChangeText={setOld}
            />
            <Field
              label="Mật khẩu mới (ít nhất 8 ký tự)"
              secureTextEntry
              value={newPassword}
              onChangeText={setNew}
            />
            <Field
              label="Xác nhận mật khẩu mới"
              secureTextEntry
              value={confirmation}
              onChangeText={setConfirmation}
            />
            <ErrorText message={action.error} />
            <Action
              title="Đổi mật khẩu và đăng xuất các phiên"
              disabled={
                action.busy ||
                !oldPassword ||
                newPassword.length < 8 ||
                newPassword !== confirmation
              }
              onPress={() =>
                action.run(async () => {
                  await api(`/auth/change-password/${user!.id}`, {
                    method: "PUT",
                    body: {
                      oldPassword,
                      newPassword,
                      confirmPassword: confirmation,
                    },
                  });
                  setOld("");
                  setNew("");
                  setConfirmation("");
                  await signOut();
                })
              }
            />
          </Card>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { flexDirection: "row", alignItems: "flex-start", gap: 24, width: "100%" },
  layoutCompact: { flexDirection: "column", gap: 20 },
  leftCol: { flex: 0.9, minWidth: 0 },
  rightCol: { flex: 1.1, minWidth: 0 },
  colFull: { width: "100%", flex: undefined },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 18, fontWeight: "800" },
  userName: { fontSize: 18, fontWeight: "700" },
  userEmail: { fontSize: 13, marginTop: 2 },
  navList: { gap: 2 },
  navItem: { borderBottomWidth: 1, paddingVertical: 2 },
  navItemLast: { borderBottomWidth: 0 },
  securityHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  securityIcon: {
    width: 42,
    height: 42,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  securityNote: { fontSize: 13, lineHeight: 20, marginTop: 4 },
});
