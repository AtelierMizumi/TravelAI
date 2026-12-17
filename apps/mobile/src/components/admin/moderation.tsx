import { useState } from "react";
import { Image } from "expo-image";
import { Text, View } from "react-native";
import { ErrorText, useAction } from "@/components/ui";
import { AdminButton, AdminPanel, adminList } from "@/components/admin/list-ui";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { Post } from "@/services/types";

export function AdminPosts() {
  const posts = useResource<Post[]>("/posts/admin/all");
  const action = useAction();
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  async function moderate(id: number, status: string) {
    await api(`/posts/${id}/${status}`, { method: "PUT" });
    posts.reload();
  }
  return <>
    <ErrorText message={posts.error || action.error} />
    <AdminPanel title="Bài viết cộng đồng" count={posts.data?.length}>
      {posts.loading && <Text style={adminList.empty}>Đang tải bài viết…</Text>}
      {!posts.loading && posts.data?.length === 0 && <Text style={adminList.empty}>Chưa có bài viết.</Text>}
      {posts.data?.map(post => <View key={post.id} style={adminList.row}>
        {!!post.image && <Image source={{ uri: post.image }} contentFit="cover" style={{ width: 48, height: 48, borderRadius: 11 }} />}
        <View style={adminList.body}><Text style={adminList.name}>{post.authorName || "Người dùng"}</Text><Text numberOfLines={2} style={adminList.sub}>{post.content || "Bài viết có hình ảnh"}</Text><View style={adminList.badge}><Text style={adminList.badgeText}>{post.status || "Chưa rõ trạng thái"}</Text></View></View>
        <View style={adminList.actions}>
          <AdminButton title="Duyệt" icon="checkmark-outline" disabled={action.busy} onPress={() => action.run(() => moderate(post.id, "approve"))} />
          <AdminButton title="Gỡ" icon="eye-off-outline" disabled={action.busy} onPress={() => action.run(() => moderate(post.id, "reject"))} />
          <AdminButton title={confirmDelete === post.id ? "Xác nhận xóa" : "Xóa"} tone="danger" icon="trash-outline" disabled={action.busy} onPress={() => { if (confirmDelete !== post.id) { setConfirmDelete(post.id); return; } void action.run(async () => { await api(`/posts/${post.id}`, { method: "DELETE" }); setConfirmDelete(null); posts.reload(); }); }} />
          {confirmDelete === post.id && <AdminButton title="Hủy" icon="close-outline" onPress={() => setConfirmDelete(null)} disabled={action.busy} />}
        </View>
      </View>)}
    </AdminPanel>
  </>;
}
