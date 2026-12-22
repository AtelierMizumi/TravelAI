import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Switch, View } from "react-native";
import { Card, ErrorText, Field, Nav, ui, useAction, ThemedText as Text } from "@/components/ui";
import { AdminAvatar, AdminButton, adminList } from "@/components/admin/list-ui";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { Settings } from "@/services/types";
export function AdminSettings() {
  const resource = useResource<Settings>("/system-settings");
  return <><ErrorText message={resource.error} />{resource.loading && <Text style={adminList.sub}>Đang tải cấu hình…</Text>}{resource.data && <SettingsEditor key={JSON.stringify(resource.data)} settings={resource.data} reload={resource.reload} />}</>;
}
function SettingsEditor({ settings, reload }: { settings: Settings; reload: () => void }) {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const [name, setName] = useState(settings.siteName || "");
  const [email, setEmail] = useState(settings.adminEmail || "");
  const [maintenance, setMaintenance] = useState(!!settings.maintenanceMode);
  const [notifications, setNotifications] = useState(!!settings.systemNotify);
  const [emailNotify, setEmailNotify] = useState(!!settings.emailNotify);
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const option = (title: string, description: string, value: boolean, onValueChange: (value: boolean) => void) => <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: tokens.surfaceAlt, borderRadius: tokens.radiusMd, padding: 14 }}><View style={{ flex: 1 }}><Text style={adminList.name}>{title}</Text><Text style={adminList.hint}>{description}</Text></View><Switch accessibilityLabel={title} value={value} onValueChange={value => { onValueChange(value); setSaved(false); }} trackColor={{ false: tokens.border, true: tokens.accent }} /></View>;
  return <View style={{ gap: 16 }}>
    <View><Text style={ui.heading}>Cài đặt hệ thống</Text><Text style={adminList.sub}>Quản lý thông tin và các tùy chọn cấu hình TravelAI.</Text></View>
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 16 }}><View style={{ flexGrow: 2, flexBasis: 380, gap: 16 }}>
      <Card><View style={ui.row}><Ionicons name="globe-outline" size={19} color={tokens.accent} /><Text style={adminList.title}>Thông tin hệ thống</Text></View><Field label="Tên hệ thống" value={name} onChangeText={value => {setName(value);setSaved(false);}} /><Field label="Email quản trị" value={email} onChangeText={value => {setEmail(value);setSaved(false);}} autoCapitalize="none" keyboardType="email-address" /></Card>
      <Card><View style={ui.row}><Ionicons name="notifications-outline" size={19} color={tokens.accent} /><Text style={adminList.title}>Thông báo</Text></View>{option("Thông báo email", "Lưu tùy chọn email của hệ thống", emailNotify, setEmailNotify)}{option("Thông báo hệ thống", "Lưu tùy chọn thông báo trong hệ thống", notifications, setNotifications)}<Text style={adminList.hint}>Các tùy chọn cần được dịch vụ thông báo hỗ trợ để có hiệu lực.</Text></Card>
      <Card><View style={ui.row}><Ionicons name="shield-checkmark-outline" size={19} color={tokens.accent} /><Text style={adminList.title}>Bảo mật tài khoản</Text></View><Text style={adminList.sub}>Đổi mật khẩu của tài khoản đang đăng nhập tại cài đặt cá nhân.</Text><Nav href="/settings">Mở cài đặt tài khoản</Nav></Card>
      <ErrorText message={action.error} />{saved && <Text style={{ color: tokens.success, fontSize: 13 }}>Đã lưu cấu hình.</Text>}
      <View style={{ alignItems: "flex-start" }}><AdminButton title={action.busy ? "Đang lưu…" : "Lưu thay đổi"} icon="save-outline" tone="primary" disabled={action.busy || !name.trim() || !email.trim()} onPress={() => action.run(async () => { await api("/system-settings", { method: "PUT", body: { ...settings, siteName: name.trim(), adminEmail: email.trim(), maintenanceMode: maintenance, systemNotify: notifications, emailNotify } }); setSaved(true); reload(); })} /></View>
    </View><View style={{ flexGrow: 1, flexBasis: 220, gap: 16 }}><Card><View style={{ alignItems: "center", gap: 6 }}><AdminAvatar style={{ width: 62, height: 62, borderRadius: 22 }}><Ionicons name="person-outline" size={27} color={tokens.accent} /></AdminAvatar><Text style={adminList.title}>{user?.name || "Quản trị viên"}</Text><Text style={adminList.hint}>Quản trị viên hệ thống</Text></View></Card><Card><View style={ui.row}><Ionicons name="construct-outline" size={19} color={tokens.warning}/><Text style={adminList.title}>Bảo trì</Text></View>{option("Chế độ bảo trì", "Ảnh hưởng đến khả năng truy cập ứng dụng", maintenance, setMaintenance)}</Card></View></View>
  </View>;
}
