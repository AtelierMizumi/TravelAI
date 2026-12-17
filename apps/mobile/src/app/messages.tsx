import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import {
  Action,
  Card,
  ErrorText,
  Field,
  Nav,
  Screen,
  SearchBar,
  ui,
  useAction,
} from "@/components/ui";
import { isVoice, VoicePlayer, VoiceRecorder } from "@/components/voice";
import { useAuth } from "@/context/auth";
import { useTheme } from "@/context/theme";
import { useHydrated } from "@/hooks/use-hydrated";
import { useRealtime } from "@/hooks/use-realtime";
import { useResource } from "@/hooks/use-resource";
import { api, operationKey } from "@/services/api";
import type { Message, User } from "@/services/types";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

export default function Messages() {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const { peer } = useLocalSearchParams<{ peer?: string }>();
  const { width } = useWindowDimensions();
  const compact = !useHydrated() || width < 900;
  const [search, setSearch] = useState("");
  const [text, setText] = useState("");
  const action = useAction();
  const attempt = useRef<{ content: string; peer: string; key: string } | null>(
    null,
  );
  const voiceAttempt = useRef<{
    content: string;
    peer: string;
    key: string;
  } | null>(null);
  const people = useResource<User[]>(
    user && search.trim()
      ? `/people?q=${encodeURIComponent(search.trim())}`
      : null,
  );
  const inbox = useResource<Message[]>(
    user ? `/chat/inbox/${user.id}` : null,
    10000,
  );
  const conversation = useResource<Message[]>(
    user && peer
      ? `/chat/conversation?user1=${user.id}&user2=${encodeURIComponent(peer)}`
      : null,
    10000,
  );
  useRealtime(() => {
    conversation.reload();
    inbox.reload();
  });
  const peers = new Map<number, string>();
  inbox.data?.forEach((message) =>
    peers.set(
      message.senderId === user?.id ? message.receiverId : message.senderId,
      message.senderId === user?.id ? message.receiverName : message.senderName,
    ),
  );
  const peerName = peer ? peers.get(Number(peer)) || "Cuộc trò chuyện" : "";
  const displayFont =
    Platform.OS === "web"
      ? ({ fontFamily: "var(--font-display)" } as unknown as object)
      : null;

  const directoryPane = (
    <View style={[msgStyles.sidebarCol, compact && msgStyles.colFull]}>
      <Card>
        <Text style={[msgStyles.kicker, { color: tokens.accent }]}>HỘP THƯ LỮ KHÁCH</Text>
        <Text style={[ui.text, { color: tokens.ink }]}>
          Tìm bạn đồng hành hoặc mở cuộc trò chuyện gần đây.
        </Text>
        <SearchBar
          loading={people.loading}
          label="Tìm người dùng"
          value={search}
          onChangeText={setSearch}
        />
        {people.data
          ?.filter((person) => person.id !== user?.id)
          .map((person) => (
            <PersonRow key={person.id} person={person} userId={user!.id} />
          ))}

        {(!compact || !peer) && (
          <View style={[msgStyles.inboxSection, { borderTopColor: tokens.border }]}>
            <Text style={[msgStyles.sectionHeading, { color: tokens.ink }, displayFont]}>
              Cuộc trò chuyện
            </Text>
            {[...peers].map(([id, name]) => {
              const active = Number(peer) === id;
              return (
                <View
                  key={id}
                  style={[
                    msgStyles.inboxItem,
                    {
                      borderColor: active ? tokens.accent : tokens.border,
                      backgroundColor: active ? tokens.accentSoft : tokens.surfaceAlt,
                      borderRadius: tokens.radiusMd,
                    },
                  ]}
                >
                  <Nav href={{ pathname: "/messages", params: { peer: id } }}>
                    {name} →
                  </Nav>
                </View>
              );
            })}
            {peers.size === 0 && (
              <Text style={[ui.text, { color: tokens.inkMuted }]}>
                Tìm một người dùng và nhấn Nhắn tin để bắt đầu.
              </Text>
            )}
          </View>
        )}
      </Card>
    </View>
  );

  const threadPane = peer ? (
    <View style={[msgStyles.threadCol, compact && msgStyles.colFull]}>
      <Card>
        <View style={[msgStyles.header, { borderBottomColor: tokens.border }]}>
          <View
            style={[
              msgStyles.avatar,
              { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
            ]}
          >
            <Text style={[msgStyles.avatarInitial, { color: tokens.accent }]}>
              {peerName.trim().charAt(0).toUpperCase() || "T"}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[ui.heading, { color: tokens.ink }]}>{peerName}</Text>
            <Text style={[msgStyles.meta, { color: tokens.inkMuted }]}>Tin nhắn riêng tư</Text>
          </View>
        </View>

        <View style={msgStyles.messageStream}>
          {conversation.data?.map((message) => {
            const own = message.senderId === user?.id;
            const avatar = own
              ? user?.avatar
              : people.data?.find((person) => person.id === message.senderId)
                  ?.avatar;
            const portrait = (
              <View
                style={[
                  msgStyles.messageAvatar,
                  { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
                ]}
              >
                {avatar ? (
                  <Image
                    source={avatar}
                    accessibilityLabel={
                      own
                        ? "Ảnh đại diện của bạn"
                        : `Ảnh đại diện ${message.senderName}`
                    }
                    style={{ width: 28, height: 28, borderRadius: 14 }}
                  />
                ) : (
                  <Text style={[msgStyles.avatarFallbackText, { color: tokens.accent }]}>
                    {message.senderName?.trim().charAt(0).toUpperCase() || "?"}
                  </Text>
                )}
              </View>
            );
            return (
              <View
                key={message.id}
                testID={`message-${message.id}`}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-end",
                  justifyContent: own ? "flex-end" : "flex-start",
                  gap: 8,
                  width: "100%",
                }}
              >
                {!own && portrait}
                <View
                  style={[
                    msgStyles.bubble,
                    { borderRadius: tokens.radiusLg },
                    own
                      ? { backgroundColor: tokens.accent, borderBottomRightRadius: 4 }
                      : {
                          backgroundColor: tokens.surfaceAlt,
                          borderWidth: 1,
                          borderColor: tokens.border,
                          borderBottomLeftRadius: 4,
                        },
                  ]}
                >
                  <Text
                    style={[
                      ui.label,
                      {
                        color: own ? tokens.onAccent : tokens.accent,
                        opacity: own ? 0.85 : 1,
                        fontSize: 12,
                      },
                    ]}
                  >
                    {own ? "Bạn" : message.senderName}
                  </Text>
                  {isVoice(message.content) ? (
                    <VoicePlayer content={message.content} />
                  ) : (
                    <Text
                      style={[
                        ui.text,
                        {
                          color: own ? tokens.onAccent : tokens.ink,
                          lineHeight: 23,
                        },
                      ]}
                    >
                      {message.content}
                    </Text>
                  )}
                  <Text
                    style={[
                      msgStyles.timeMeta,
                      {
                        color: own ? tokens.onAccent : tokens.inkMuted,
                        opacity: own ? 0.8 : 1,
                      },
                    ]}
                  >
                    {new Date(message.createdAt).toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
                {own && portrait}
              </View>
            );
          })}
        </View>

        <View style={[msgStyles.composerBox, { borderTopColor: tokens.border }]}>
          <Field
            label="Tin nhắn mới"
            multiline
            value={text}
            onChangeText={setText}
          />
          <VoiceRecorder
            key={peer}
            destination="user"
            disabled={action.busy}
            onSend={async (content) => {
              if (
                !voiceAttempt.current ||
                voiceAttempt.current.content !== content ||
                voiceAttempt.current.peer !== peer
              )
                voiceAttempt.current = { content, peer, key: operationKey() };
              await api("/chat/send", {
                method: "POST",
                body: {
                  receiverId: Number(peer),
                  content,
                  clientMessageId: voiceAttempt.current.key,
                },
              });
              voiceAttempt.current = null;
              conversation.reload();
              inbox.reload();
            }}
          />
          <View style={ui.row}>
            <Action
              title="Gửi"
              disabled={action.busy || !text.trim()}
              onPress={() =>
                action.run(async () => {
                  if (
                    !attempt.current ||
                    attempt.current.content !== text ||
                    attempt.current.peer !== peer
                  )
                    attempt.current = {
                      content: text,
                      peer,
                      key: operationKey(),
                    };
                  await api("/chat/send", {
                    method: "POST",
                    body: {
                      receiverId: Number(peer),
                      content: text,
                      clientMessageId: attempt.current.key,
                    },
                  });
                  setText("");
                  attempt.current = null;
                  conversation.reload();
                  inbox.reload();
                })
              }
            />
            <Action
              secondary
              title="Đánh dấu đã đọc"
              disabled={action.busy}
              onPress={() =>
                action.run(async () => {
                  await api(
                    `/chat/read?currentUserId=${user!.id}&otherUserId=${peer}`,
                    { method: "PUT" },
                  );
                  inbox.reload();
                })
              }
            />
            <Action
              secondary
              title="Đóng cuộc trò chuyện"
              onPress={() => router.replace("/messages")}
            />
          </View>
        </View>
      </Card>
    </View>
  ) : !compact ? (
    <View style={msgStyles.threadCol}>
      <Card>
        <Text style={[msgStyles.kicker, { color: tokens.accent }]}>TRÒ CHUYỆN RIÊNG TƯ</Text>
        <Text style={[ui.heading, { color: tokens.ink }]}>Chọn một người đồng hành</Text>
        <Text style={[ui.text, { color: tokens.ink }]}>
          Chọn cuộc trò chuyện từ danh sách bên trái hoặc tìm kiếm người dùng mới để bắt đầu trao đổi lịch trình.
        </Text>
      </Card>
    </View>
  ) : null;

  return (
    <Screen title="Tin nhắn" protected>
      <ErrorText
        message={
          people.error || inbox.error || conversation.error || action.error
        }
      />
      <View style={[msgStyles.layout, compact && msgStyles.layoutCompact]}>
        {directoryPane}
        {threadPane}
      </View>
    </Screen>
  );
}

function PersonRow({ person, userId }: { person: User; userId: number }) {
  const { tokens } = useTheme();
  const follow = useResource<{ following: boolean }>(
    `/follows/check?followerId=${userId}&followingId=${person.id}`,
  );
  const action = useAction();
  return (
    <View
      style={[
        msgStyles.personCard,
        {
          borderColor: tokens.border,
          backgroundColor: tokens.surfaceAlt,
          borderRadius: tokens.radiusMd,
        },
      ]}
    >
      <View style={msgStyles.personRow}>
        <View style={msgStyles.personInfo}>
          {person.avatar ? (
            <Image
              source={{ uri: person.avatar }}
              style={[msgStyles.personAvatarImg, { borderColor: tokens.border }]}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                msgStyles.avatar,
                { backgroundColor: tokens.accentSoft, borderColor: tokens.border },
              ]}
            >
              <Ionicons name="person" size={20} color={tokens.accent} />
            </View>
          )}
          <Text style={[ui.label, { color: tokens.ink }]}>{person.name}</Text>
        </View>
        <Nav href={{ pathname: "/messages", params: { peer: person.id } }}>
          Nhắn tin
        </Nav>
        <Pressable
          accessibilityRole="button"
          disabled={action.busy}
          onPress={() =>
            action.run(async () => {
              await api("/follows/toggle", {
                method: "POST",
                body: { followerId: userId, followingId: person.id },
              });
              follow.reload();
            })
          }
          style={[
            msgStyles.followBtn,
            {
              backgroundColor: follow.data?.following ? tokens.accent : tokens.surface,
              borderWidth: 1,
              borderColor: follow.data?.following ? tokens.accent : tokens.border,
            },
          ]}
        >
          <Text
            style={[
              msgStyles.follow,
              { color: follow.data?.following ? tokens.onAccent : tokens.ink },
            ]}
          >
            {follow.data?.following ? "Đang theo dõi" : "+ Theo dõi"}
          </Text>
        </Pressable>
      </View>
      <ErrorText message={action.error || follow.error} />
    </View>
  );
}

const msgStyles = StyleSheet.create({
  layout: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 24,
    width: "100%",
  },
  layoutCompact: {
    flexDirection: "column",
    gap: 18,
  },
  sidebarCol: { width: 360, flexShrink: 0 },
  threadCol: { flex: 1, minWidth: 0 },
  colFull: { width: "100%" },
  kicker: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  inboxSection: { gap: 6, paddingTop: 10, borderTopWidth: 1 },
  sectionHeading: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
  inboxItem: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    paddingBottom: 14,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontSize: 16, fontWeight: "800" },
  meta: { fontSize: 12 },
  messageStream: { gap: 12, paddingVertical: 6 },
  bubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 4,
    minWidth: 0,
    maxWidth: "82%",
  },
  timeMeta: {
    alignSelf: "flex-end",
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
  messageAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  avatarFallbackText: { fontSize: 12, fontWeight: "700" },
  composerBox: { gap: 12, paddingTop: 14, borderTopWidth: 1 },
  personCard: { borderWidth: 1, padding: 12, gap: 8 },
  personRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  personInfo: { flexDirection: "row", alignItems: "center", gap: 10, flexGrow: 1, minWidth: 0 },
  personAvatarImg: { width: 40, height: 40, borderRadius: 20, borderWidth: 1 },
  followBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  follow: { fontWeight: "700", fontSize: 12 },
});
