import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { MotionEntry } from "@/components/motion-entry";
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
import { SponsoredStrip } from "@/components/sponsored-strip";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useRealtime } from "@/hooks/use-realtime";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import { heartReactionFrame } from "@/services/heart-reaction";
import { getTierPalette } from "@/services/monetization-helpers";
import type { Post, User } from "@/services/types";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

function PostCard({
  post,
  user,
  reload,
}: {
  post: Post;
  user: User;
  reload: () => void;
}) {
  const { mode, tokens } = useTheme();
  const [comment, setComment] = useState("");
  const [caption, setCaption] = useState("");
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(post.content);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const action = useAction();
  const reducedMotion = useReducedMotion();
  const heartProgress = useSharedValue(1);
  const heartMotion = useAnimatedStyle(() => {
    const frame = heartReactionFrame(heartProgress.value, reducedMotion);
    return { transform: [{ translateY: frame.translateY }, { scale: frame.scale }] };
  });
  const floatingHeartMotion = useAnimatedStyle(() => {
    const frame = heartReactionFrame(heartProgress.value, reducedMotion);
    return {
      opacity: frame.opacity,
      transform: [{ translateY: frame.floatY }, { scale: 0.8 + 0.4 * heartProgress.value }],
    };
  });
  const identity = {
    userId: user.id,
    userName: user.name,
    userAvatar: user.avatar,
  };
  const follow = useResource<{ following: boolean }>(
    post.authorId !== user.id
      ? `/follows/check?followerId=${user.id}&followingId=${post.authorId}`
      : null,
  );
  async function mutate(path: string, method: string, body?: unknown) {
    await api(path, { method, body });
    reload();
  }
  const initial = post.authorName?.trim().charAt(0).toUpperCase() || "T";
  const authorPalette = getTierPalette(post.authorTier, mode);
  const isFeaturedAuthor = post.authorTier === "VIP" || post.authorTier === "PLUS";

  return (
    <Card featured={isFeaturedAuthor}>
      <View style={feedStyles.postHeader}>
        <View style={feedStyles.author}>
          {post.authorAvatar ? (
            <Image
              source={{ uri: post.authorAvatar }}
              style={[
                feedStyles.avatar,
                { borderColor: tokens.border, backgroundColor: tokens.surfaceAlt },
              ]}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                feedStyles.avatarFallback,
                { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
              ]}
            >
              <Text style={[feedStyles.avatarInitial, { color: tokens.accent }]}>
                {initial}
              </Text>
            </View>
          )}
          <View style={feedStyles.authorMeta}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Nav
                href={{ pathname: "/people/[id]", params: { id: post.authorId } }}
              >
                {post.authorName}
              </Nav>
              {!!post.authorBadge && (
                <View
                  style={{
                    backgroundColor: authorPalette.badgeBg,
                    borderWidth: 1,
                    borderColor: authorPalette.badgeBorder,
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 999,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: "900",
                      color: authorPalette.badgeText,
                    }}
                  >
                    {post.authorBadge}
                  </Text>
                </View>
              )}
            </View>
            <View style={feedStyles.bylineSub}>
              <Text style={[feedStyles.meta, { color: tokens.inkMuted }]}>
                {post.authorTier === "VIP"
                  ? "Hội viên Đặc quyền Explorer VIP"
                  : post.authorTier === "PLUS"
                    ? "Hội viên TravelAI Plus"
                    : "Thành viên TravelAI"}
              </Text>
              {!!post.status && (
                <View
                  style={[
                    feedStyles.statusChip,
                    { backgroundColor: tokens.surfaceAlt },
                  ]}
                >
                  <Text style={[feedStyles.statusChipText, { color: tokens.inkMuted }]}>
                    {post.status}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
        {post.authorId !== user.id && (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              action.run(async () => {
                await api("/follows/toggle", {
                  method: "POST",
                  body: { followerId: user.id, followingId: post.authorId },
                });
                follow.reload();
              })
            }
            style={({ pressed }) => [
              feedStyles.followPill,
              {
                borderColor: tokens.border,
                backgroundColor: tokens.surfaceAlt,
              },
              follow.data?.following && {
                borderColor: tokens.accent,
                backgroundColor: tokens.accent,
              },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Text
              style={[
                feedStyles.follow,
                { color: tokens.ink },
                follow.data?.following && { color: tokens.onAccent },
              ]}
            >
              {follow.data?.following ? "Đang theo dõi" : "+ Theo dõi"}
            </Text>
          </Pressable>
        )}
      </View>

      {editing ? (
        <Field
          label="Sửa nội dung"
          multiline
          value={content}
          onChangeText={setContent}
        />
      ) : (
        <Text style={[feedStyles.postText, { color: tokens.ink }]}>{post.content}</Text>
      )}

      {!!post.image && (
        <View
          style={[
            feedStyles.photoFrame,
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
            style={feedStyles.postImage}
          />
        </View>
      )}

      <ErrorText message={action.error || follow.error} />

      <View style={[feedStyles.actions, { borderColor: tokens.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.liked ? "Bỏ thích" : "Thích"}
          accessibilityState={{ selected: !!post.liked, disabled: action.busy }}
          disabled={action.busy}
          onPress={() => {
            if (!post.liked && !reducedMotion) {
              heartProgress.set(0);
              heartProgress.set(withTiming(1, { duration: 650, easing: Easing.linear }));
            }
            void action.run(() => mutate(`/posts/${post.id}/like`, "POST", identity));
          }}
          style={({ pressed }) => [feedStyles.iconAction, pressed && { opacity: 0.7 }]}
        >
          <View style={feedStyles.heartWrap}>
            <Animated.View style={heartMotion}>
              <Ionicons
                name={post.liked ? "heart" : "heart-outline"}
                size={21}
                color={post.liked ? tokens.danger : tokens.inkMuted}
              />
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[feedStyles.floatingHeart, floatingHeartMotion]}
            >
              <Ionicons name="heart" size={23} color={tokens.danger} />
            </Animated.View>
          </View>
          <Text
            style={[
              feedStyles.actionText,
              { color: post.liked ? tokens.danger : tokens.inkMuted },
            ]}
          >
            {post.likesCount || 0}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bình luận"
          onPress={() => setShowComments(!showComments)}
          style={({ pressed }) => [feedStyles.iconAction, pressed && { opacity: 0.7 }]}
        >
          <Ionicons
            name={showComments ? "chatbubble" : "chatbubble-outline"}
            size={20}
            color={showComments ? tokens.accent : tokens.inkMuted}
          />
          <Text
            style={[
              feedStyles.actionText,
              { color: showComments ? tokens.accent : tokens.inkMuted },
            ]}
          >
            {post.comments?.length || 0}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chia sẻ"
          onPress={() => setShowShare(!showShare)}
          style={({ pressed }) => [feedStyles.iconAction, pressed && { opacity: 0.7 }]}
        >
          <Ionicons
            name={showShare ? "paper-plane" : "paper-plane-outline"}
            size={20}
            color={showShare ? tokens.accent : tokens.inkMuted}
          />
          <Text
            style={[
              feedStyles.actionText,
              { color: showShare ? tokens.accent : tokens.inkMuted },
            ]}
          >
            {post.shareCount || 0}
          </Text>
        </Pressable>
      </View>

      {post.authorId === user.id && (
        <View style={[feedStyles.ownerControls, { borderTopColor: tokens.border }]}>
          <Action
            secondary
            title={editing ? "Hủy sửa" : "Sửa bài"}
            onPress={() => setEditing(!editing)}
          />
          {editing && (
            <Action
              title="Lưu và gửi duyệt lại"
              disabled={action.busy || !content.trim()}
              onPress={() =>
                action.run(async () => {
                  await mutate(`/posts/${post.id}`, "PUT", {
                    content,
                    image: post.image,
                  });
                  setEditing(false);
                })
              }
            />
          )}
          <Action
            secondary
            title={confirmDelete ? "Xác nhận xóa bài" : "Xóa bài"}
            disabled={action.busy}
            onPress={() =>
              confirmDelete
                ? action.run(() => mutate(`/posts/${post.id}`, "DELETE"))
                : setConfirmDelete(true)
            }
          />
        </View>
      )}

      {showComments && (
        <View style={[feedStyles.expanded, { borderTopColor: tokens.border }]}>
          {!!post.comments?.length && (
            <View
              style={[
                feedStyles.commentList,
                {
                  backgroundColor: tokens.surfaceAlt,
                  borderColor: tokens.border,
                  borderRadius: tokens.radiusMd,
                },
              ]}
            >
              {post.comments.map((item) => (
                <View
                  key={item.id}
                  style={[feedStyles.commentRow, { borderBottomColor: tokens.border }]}
                >
                  <Text style={[feedStyles.commentAuthor, { color: tokens.ink }]}>
                    {item.userName}
                  </Text>
                  <Text style={[feedStyles.commentBody, { color: tokens.inkMuted }]}>
                    {item.text}
                  </Text>
                </View>
              ))}
            </View>
          )}
          <Field
            label="Viết bình luận"
            multiline
            value={comment}
            onChangeText={setComment}
          />
          <Action
            title="Gửi bình luận"
            disabled={action.busy || !comment.trim()}
            onPress={() =>
              action.run(async () => {
                await mutate(`/posts/${post.id}/comments`, "POST", {
                  ...identity,
                  text: comment,
                });
                setComment("");
              })
            }
          />
        </View>
      )}

      {showShare && (
        <View style={[feedStyles.expanded, { borderTopColor: tokens.border }]}>
          <Field
            label="Lời chia sẻ"
            multiline
            value={caption}
            onChangeText={setCaption}
          />
          <Action
            title="Chia sẻ bài viết"
            disabled={action.busy}
            onPress={() =>
              action.run(async () => {
                await mutate(`/posts/${post.id}/share`, "POST", {
                  ...identity,
                  caption,
                });
                setCaption("");
                setShowShare(false);
              })
            }
          />
        </View>
      )}
    </Card>
  );
}

export default function Feed() {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 960;
  const feed = useResource<Post[]>(
    user ? `/posts?userId=${user.id}` : null,
    15_000,
    true,
  );
  const own = useResource<Post[]>(
    user && edit ? `/posts/user/${user.id}` : null,
  );
  const [content, setContent] = useState("");
  const [image, setImage] = useState("");
  const [message, setMessage] = useState("");
  const action = useAction();

  useRealtime(() => {
    feed.reload();
    own.reload();
  }, "/topic/feed");

  async function selectImage() {
    const selected = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.85,
    });
    if (selected.canceled) return;
    const asset = selected.assets[0];
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > 1600)
      context.resize(
        asset.width >= asset.height
          ? { width: 1600, height: null }
          : { width: null, height: 1600 },
      );
    const rendered = await context.renderAsync();
    const result = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.8,
      base64: true,
    });
    setImage(`data:image/jpeg;base64,${result.base64}`);
  }

  const visible = edit
    ? own.data?.filter((post) => String(post.id) === edit)
    : feed.data;
  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || "T";
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  return (
    <Screen title="Cộng đồng du lịch" protected>
      {user && (
        <View style={[feedStyles.layout, compact && feedStyles.layoutCompact]}>
          <View style={[feedStyles.composerCol, compact && feedStyles.colFull]}>
            <Card section="feed-compose">
              <Text style={[feedStyles.kicker, { color: tokens.accent }]}>NHẬT KÝ HÀNH TRÌNH</Text>
              <View style={[feedStyles.composerHeader, { borderBottomColor: tokens.border }]}>
                {user.avatar ? (
                  <Image
                    source={{ uri: user.avatar }}
                    style={[
                      feedStyles.avatar,
                      { borderColor: tokens.border, backgroundColor: tokens.surfaceAlt },
                    ]}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={[
                      feedStyles.avatarFallback,
                      { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
                    ]}
                  >
                    <Text style={[feedStyles.avatarInitial, { color: tokens.accent }]}>
                      {userInitial}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[feedStyles.composerTitle, { color: tokens.ink }, displayFont]}>
                    Chia sẻ trải nghiệm
                  </Text>
                  <Text style={[feedStyles.meta, { color: tokens.inkMuted }]}>
                    {user.name} · Kiểm duyệt trước khi hiển thị
                  </Text>
                </View>
              </View>
              <Field
                label="Nội dung bài viết"
                placeholder="Chuyến đi nào khiến bạn muốn kể lại?"
                multiline
                style={feedStyles.composerInput}
                value={content}
                onChangeText={setContent}
              />
              {!!image && (
                <View
                  style={[
                    feedStyles.previewWrap,
                    {
                      borderColor: tokens.border,
                      backgroundColor: tokens.surfaceAlt,
                      borderRadius: tokens.radiusMd,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: image }}
                    contentFit="cover"
                    style={feedStyles.previewImage}
                  />
                </View>
              )}
              <View style={ui.row}>
                <Action
                  secondary
                  title="Chọn ảnh"
                  disabled={action.busy}
                  onPress={() => action.run(selectImage)}
                />
                {!!image && (
                  <Action
                    secondary
                    title="Bỏ ảnh"
                    onPress={() => setImage("")}
                  />
                )}
              </View>
              <ErrorText message={action.error} />
              {!!message && (
                <View
                  style={[
                    feedStyles.noticeBox,
                    {
                      backgroundColor: tokens.accentSoft,
                      borderColor: tokens.accent,
                      borderRadius: tokens.radiusSm,
                    },
                  ]}
                >
                  <Text style={[feedStyles.noticeText, { color: tokens.accent }]}>
                    {message}
                  </Text>
                </View>
              )}
              <Action
                title="Gửi bài chờ duyệt"
                disabled={action.busy || (!content.trim() && !image)}
                onPress={() =>
                  action.run(async () => {
                    await api("/posts", {
                      method: "POST",
                      body: {
                        authorId: user.id,
                        authorName: user.name,
                        authorAvatar: user.avatar,
                        content,
                        image,
                      },
                    });
                    setContent("");
                    setImage("");
                    setMessage("Đã gửi bài chờ quản trị viên duyệt.");
                    feed.reload();
                    own.reload();
                  })
                }
              />
            </Card>
          </View>

          <View style={[feedStyles.streamCol, compact && feedStyles.colFull]}>
            <SponsoredStrip placement="FEED" title="Đề xuất được tài trợ trên bảng tin" />
            <MotionEntry section="feed-stories">
              <View style={[feedStyles.streamHeader, { borderBottomColor: tokens.border }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[feedStyles.kicker, { color: tokens.accent }]}>TIN TỪ LỮ KHÁCH</Text>
                  <Text style={[ui.heading, { color: tokens.ink }]}>Câu chuyện cộng đồng</Text>
                </View>
                {!!visible && (
                  <View
                    style={[
                      feedStyles.countBadge,
                      {
                        backgroundColor: tokens.surfaceAlt,
                        borderColor: tokens.border,
                      },
                    ]}
                  >
                    <Text style={[feedStyles.countBadgeText, { color: tokens.accent }]}>
                      {visible.length} bài viết
                    </Text>
                  </View>
                )}
              </View>
            </MotionEntry>
            <ErrorText message={feed.error || own.error} />
            {edit && (
              <View
                style={[
                  feedStyles.editBanner,
                  {
                    backgroundColor: tokens.surfaceAlt,
                    borderColor: tokens.border,
                    borderRadius: tokens.radiusMd,
                  },
                ]}
              >
                <Nav href="/feed">Xem tất cả bài viết</Nav>
              </View>
            )}
            {visible?.length === 0 && (
              <Card>
                <Text style={[ui.text, { color: tokens.ink }]}>Chưa có bài viết.</Text>
              </Card>
            )}
            {visible?.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                user={user}
                reload={() => {
                  feed.reload();
                  own.reload();
                }}
              />
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

const feedStyles = StyleSheet.create({
  layout: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
    width: "100%",
  },
  layoutCompact: {
    flexDirection: "column",
    gap: 20,
  },
  composerCol: {
    width: 380,
    flexShrink: 0,
  },
  streamCol: {
    flex: 1,
    minWidth: 0,
    gap: 18,
  },
  colFull: { width: "100%" },
  kicker: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  composerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  composerTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  composerInput: {
    minHeight: 116,
    textAlignVertical: "top",
  },
  previewWrap: {
    width: "100%",
    aspectRatio: 16 / 10,
    overflow: "hidden",
    borderWidth: 1,
  },
  previewImage: { width: "100%", height: "100%" },
  noticeBox: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },
  streamHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  countBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  editBanner: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  author: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  authorMeta: { flex: 1, minWidth: 0 },
  bylineSub: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 16, fontWeight: "800" },
  followPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  follow: { fontWeight: "700", fontSize: 12 },
  meta: { fontSize: 12 },
  statusChip: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  statusChipText: { fontSize: 11, fontWeight: "600" },
  postText: { fontSize: 16, lineHeight: 26 },
  photoFrame: {
    width: "100%",
    aspectRatio: 16 / 10,
    overflow: "hidden",
    borderWidth: 1,
  },
  postImage: { width: "100%", height: "100%" },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 28,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  iconAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minHeight: 38,
    paddingRight: 4,
  },
  heartWrap: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  floatingHeart: { position: "absolute", top: 0 },
  actionText: {
    fontWeight: "600",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  ownerControls: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  expanded: {
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  commentList: {
    gap: 8,
    borderWidth: 1,
    padding: 12,
  },
  commentRow: {
    gap: 2,
    paddingBottom: 6,
    borderBottomWidth: 1,
  },
  commentAuthor: { fontSize: 13, fontWeight: "700" },
  commentBody: { fontSize: 14, lineHeight: 21 },
});
