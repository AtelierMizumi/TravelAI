import { MotionEntry } from "@/components/motion-entry";
import {
  Action,
  Card,
  ErrorText,
  Nav,
  Screen,
  ui,
  useAction,
} from "@/components/ui";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { Post, User } from "@/services/types";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 900;
  const person = useResource<Pick<User, "id" | "name" | "bio" | "avatar">>(
    user ? `/people/${id}` : null,
  );
  const posts = useResource<Post[]>(user ? `/posts/user/${id}` : null);
  const stats = useResource<{ followers: number; following: number }>(
    user ? `/follows/stats/${id}` : null,
  );
  const follow = useResource<{ following: boolean }>(
    user ? `/follows/check?followerId=${user.id}&followingId=${id}` : null,
  );
  const action = useAction();
  const initial = person.data?.name?.trim().charAt(0).toUpperCase() || "T";
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  return (
    <Screen title={person.data?.name || "Hồ sơ công khai"} protected>
      <ErrorText
        message={
          person.error ||
          posts.error ||
          stats.error ||
          follow.error ||
          action.error
        }
      />
      <View style={[styles.layout, compact && styles.layoutCompact]}>
        {person.data && (
          <View style={[styles.dossierCol, compact && styles.colFull]}>
            <Card section="person-dossier">
              <Text style={[styles.kicker, { color: tokens.accent }]}>HỒ SƠ LỮ KHÁCH</Text>
              <View style={styles.profileHead}>
                {person.data.avatar ? (
                  <Image
                    source={{ uri: person.data.avatar }}
                    style={[
                      styles.avatar,
                      { borderColor: tokens.border, backgroundColor: tokens.surfaceAlt },
                    ]}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.avatarFallback,
                      { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
                    ]}
                  >
                    <Text style={[styles.avatarInitial, { color: tokens.accent }, displayFont]}>
                      {initial}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.personName, { color: tokens.ink }, displayFont]}>
                    {person.data.name}
                  </Text>
                  <Text style={[styles.personRole, { color: tokens.inkMuted }]}>
                    Thành viên cộng đồng TravelAI
                  </Text>
                </View>
              </View>

              {!!person.data.bio && (
                <Text style={[styles.bio, { color: tokens.ink }]}>{person.data.bio}</Text>
              )}

              <View
                style={[
                  styles.metricStrip,
                  {
                    backgroundColor: tokens.surfaceAlt,
                    borderColor: tokens.border,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <View style={styles.metricBox}>
                  <Text style={[styles.metricValue, { color: tokens.ink }]}>
                    {stats.data?.followers ?? 0}
                  </Text>
                  <Text style={[styles.metricLabel, { color: tokens.inkMuted }]}>
                    Người theo dõi
                  </Text>
                </View>
                <View style={[styles.metricDivider, { backgroundColor: tokens.border }]} />
                <View style={styles.metricBox}>
                  <Text style={[styles.metricValue, { color: tokens.ink }]}>
                    {stats.data?.following ?? 0}
                  </Text>
                  <Text style={[styles.metricLabel, { color: tokens.inkMuted }]}>
                    Đang theo dõi
                  </Text>
                </View>
              </View>

              <Text style={[styles.summaryLine, { color: tokens.inkMuted }]}>
                {stats.data?.followers ?? 0} người theo dõi · đang theo dõi{" "}
                {stats.data?.following ?? 0} người
              </Text>

              {String(user?.id) !== id && (
                <View style={[styles.actions, { borderTopColor: tokens.border }]}>
                  <Action
                    title={follow.data?.following ? "Bỏ theo dõi" : "Theo dõi"}
                    disabled={action.busy}
                    onPress={() =>
                      action.run(async () => {
                        await api("/follows/toggle", {
                          method: "POST",
                          body: { followerId: user!.id, followingId: Number(id) },
                        });
                        follow.reload();
                        stats.reload();
                      })
                    }
                  />
                  <View
                    style={[
                      styles.messageLinkWrap,
                      {
                        borderColor: tokens.border,
                        backgroundColor: tokens.surfaceAlt,
                        borderRadius: tokens.radiusMd,
                      },
                    ]}
                  >
                    <Nav href={{ pathname: "/messages", params: { peer: id } }}>
                      Nhắn tin
                    </Nav>
                  </View>
                </View>
              )}
            </Card>
          </View>
        )}

        <View style={[styles.storiesCol, compact && styles.colFull]}>
          <MotionEntry section="person-stories">
            <View style={[styles.storiesHeader, { borderBottomColor: tokens.border }]}>
              <Text style={[styles.kicker, { color: tokens.accent }]}>NHẬT KÝ ĐÃ CHIA SẺ</Text>
              <Text style={[ui.heading, { color: tokens.ink }]}>Câu chuyện hành trình</Text>
            </View>
          </MotionEntry>
          {posts.data?.length === 0 && (
            <Card>
              <Text style={[ui.text, { color: tokens.ink }]}>
                Chưa có bài viết công khai nào.
              </Text>
            </Card>
          )}
          {posts.data?.map((post) => (
            <Card key={post.id}>
              <Text style={[styles.postContent, { color: tokens.ink }]}>{post.content}</Text>
              {!!post.image && (
                <View
                  style={[
                    styles.photoFrame,
                    {
                      backgroundColor: tokens.surfaceAlt,
                      borderColor: tokens.border,
                      borderRadius: tokens.radiusMd,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: post.image }}
                    contentFit="cover"
                    style={styles.postImage}
                  />
                </View>
              )}
            </Card>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { flexDirection: "row", alignItems: "flex-start", gap: 24, width: "100%" },
  layoutCompact: { flexDirection: "column", gap: 20 },
  dossierCol: { width: 340, flexShrink: 0 },
  storiesCol: { flex: 1, minWidth: 0, gap: 16 },
  colFull: { width: "100%" },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  profileHead: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 76, height: 76, borderRadius: 38, borderWidth: 1 },
  avatarFallback: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 26, fontWeight: "800" },
  personName: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4 },
  personRole: { fontSize: 13, marginTop: 2 },
  bio: { fontSize: 15, lineHeight: 24 },
  metricStrip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    paddingVertical: 12,
  },
  metricBox: { flex: 1, alignItems: "center", gap: 2 },
  metricDivider: { width: 1, height: 28 },
  metricValue: { fontSize: 20, fontWeight: "800", fontVariant: ["tabular-nums"] },
  metricLabel: { fontSize: 12 },
  summaryLine: { fontSize: 12 },
  actions: { gap: 10, paddingTop: 6, borderTopWidth: 1 },
  messageLinkWrap: { alignItems: "center", borderWidth: 1 },
  storiesHeader: { gap: 4, paddingBottom: 10, borderBottomWidth: 1 },
  postContent: { fontSize: 16, lineHeight: 26 },
  photoFrame: { width: "100%", aspectRatio: 16 / 10, overflow: "hidden", borderWidth: 1 },
  postImage: { width: "100%", height: "100%" },
});
