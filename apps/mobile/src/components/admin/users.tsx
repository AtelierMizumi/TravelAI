import { useState } from "react";
import { Switch, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AdminButton, AdminPanel, adminList } from "@/components/admin/list-ui";
import { Action, Card, ErrorText, Field, ui, useAction, ThemedText as Text } from "@/components/ui";
import { useTheme } from "@/context/theme";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { User } from "@/services/types";
export function AdminUsers() {
  const { tokens } = useTheme();
  const users = useResource<User[]>("/users");
  const [selected, setSelected] = useState<User | null>(null);
  const [creating, setCreating] = useState(false);
  return (
    <>
      <ErrorText message={users.error} />
      <View style={{ alignItems: "flex-start" }}><AdminButton title="Thêm người dùng" icon="add-outline" tone="primary" onPress={() => {setSelected(null);setCreating(true);}} /></View>
      {(creating || selected) && (
        <UserEditor
          key={selected?.id || "new"}
          user={selected}
          done={() => {
            setSelected(null);
            setCreating(false);
            users.reload();
          }}
        />
      )}
      <AdminPanel title="Tài khoản người dùng" count={users.data?.length}>
        {users.loading && <Text style={adminList.empty}>Đang tải tài khoản…</Text>}
        {!users.loading && users.data?.length === 0 && <Text style={adminList.empty}>Chưa có tài khoản.</Text>}
        {users.data?.map(user => <View key={user.id} style={adminList.row}><View style={adminList.avatar}><Ionicons name="person-outline" size={19} color={tokens.accent} /></View><View style={adminList.body}><Text style={adminList.name}>{user.name || "Người dùng"}</Text><Text style={adminList.sub}>{user.email}</Text></View><View style={adminList.badge}><Text style={adminList.badgeText}>{user.role} · {user.status}</Text></View><AdminButton title="Quản lý" icon="create-outline" onPress={() => {setCreating(false);setSelected(user);}} /></View>)}
      </AdminPanel>
    </>
  );
}
function UserEditor({ user, done }: { user: User | null; done: () => void }) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [password, setPassword] = useState("");
  const [admin, setAdmin] = useState(user?.role === "ADMIN");
  const [blocked, setBlocked] = useState(user?.status === "blocked");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const action = useAction();
  return (
    <Card>
      <Text style={ui.heading}>
        {user ? "Sửa người dùng" : "Tạo người dùng"}
      </Text>
      <Field label="Tên" value={name} onChangeText={setName} />
      <Field
        label="Email"
        editable={!user}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />
      <Field
        label={user ? "Mật khẩu mới (để trống để giữ)" : "Mật khẩu mới"}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <View style={ui.row}>
        <Switch
          value={admin}
          onValueChange={setAdmin}
          accessibilityLabel="Quyền quản trị"
        />
        <Text style={ui.text}>ADMIN</Text>
      </View>
      <View style={ui.row}>
        <Switch
          value={blocked}
          onValueChange={setBlocked}
          accessibilityLabel="Khóa tài khoản"
        />
        <Text style={ui.text}>Khóa tài khoản</Text>
      </View>
      <ErrorText message={action.error} />
      <Action
        title="Lưu tài khoản"
        disabled={
          action.busy ||
          !name.trim() ||
          !email ||
          (!user && password.length < 8)
        }
        onPress={() =>
          action.run(async () => {
            await api(user ? `/users/${user.id}` : "/users", {
              method: user ? "PUT" : "POST",
              body: {
                ...user,
                name,
                email,
                password,
                role: admin ? "ADMIN" : "USER",
                status: blocked ? "blocked" : "active",
                bio: user?.bio || "",
                avatar: user?.avatar || "",
              },
            });
            done();
          })
        }
      />
      {user && (
        <Action
          secondary
          title={confirmDelete ? "Xác nhận xóa người dùng" : "Xóa người dùng"}
          disabled={action.busy}
          onPress={() =>
            confirmDelete
              ? action.run(async () => {
                  await api(`/users/${user.id}`, { method: "DELETE" });
                  done();
                })
              : setConfirmDelete(true)
          }
        />
      )}
      <Action secondary title="Đóng" onPress={done} />
    </Card>
  );
}
