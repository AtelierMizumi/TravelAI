import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import { PinTabs } from "@/components/pin-ui";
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
import { useRealtime } from "@/hooks/use-realtime";
import { useResource } from "@/hooks/use-resource";
import { api } from "@/services/api";
import type { Notification } from "@/services/types";
import { type PropsWithChildren, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export default function Notifications() {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const [filter, setFilter] = useState("all");
  const resource = useResource<Notification[]>(
    user ? `/notifications/${user.id}` : null,
    5000,
  );
  const adminResource = useResource<Notification[]>(
    user?.role === "ADMIN" ? "/notifications/0" : null,
    5000,
  );
  const action = useAction();
  const refresh = () => {
    resource.reload();
    adminResource.reload();
  };
  useRealtime(refresh);
  async function mutate(path: string, method: string) {
    await api(path, { method });
    refresh();
  }
  const items = [
    ...(resource.data || []),
    ...(adminResource.data || []),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const visible = items.filter((item) => filter !== "unread" || !item.isRead);

  return (
    <Screen title="Thông báo" protected>
      <View style={styles.toolbarWrap}>
        <Text style={[ui.text, { color: tokens.ink }]}>
          Cập nhật chuyến đi, tin nhắn và hoạt động cộng đồng của bạn.
        </Text>
        <View style={styles.toolbarRow}>
          <PinTabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: "all", label: `Tất cả (${items.length})` },
              {
                id: "unread",
                label: `Chưa đọc (${items.filter((item) => !item.isRead).length})`,
              },
            ]}
          />
          <Action
            secondary
            title="Đánh dấu tất cả đã đọc"
            disabled={action.busy || !user}
            onPress={() =>
              action.run(async () => {
                await mutate(`/notifications/read-all/${user!.id}`, "PUT");
                if (user?.role === "ADMIN")
                  await mutate("/notifications/read-all/0", "PUT");
              })
            }
          />
        </View>
      </View>

      <ErrorText
        message={resource.error || adminResource.error || action.error}
      />

      {resource.data && visible.length === 0 && (
        <View style={{ width: "100%", maxWidth: 760, alignSelf: "center" }}>
          <Card>
            <Text style={[ui.text, { color: tokens.ink }]}>
              Không có thông báo trong mục này.
            </Text>
          </Card>
        </View>
      )}

      {visible.map((item) => (
        <NotificationPanel key={item.id} item={item}>
          <Text style={[styles.messageBody, { color: tokens.ink }]}>{item.message}</Text>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: item.isRead ? tokens.surfaceAlt : tokens.accentSoft,
                  borderColor: item.isRead ? tokens.border : tokens.accent,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: item.isRead ? tokens.inkMuted : tokens.accent },
                  !item.isRead && { fontWeight: "700" },
                ]}
              >
                {item.isRead ? "Đã đọc" : "Chưa đọc"}
              </Text>
            </View>
            {item.targetReference &&
            (item.type.startsWith("BOOKING_") ||
              item.type.startsWith("REMINDER_")) ? (
              <Nav
                href={{
                  pathname: "/bookings/[id]",
                  params: { id: item.targetReference },
                }}
              >
                Mở đặt chỗ
              </Nav>
            ) : item.type === "MESSAGE" ? (
              <Nav
                href={{ pathname: "/messages", params: { peer: item.targetId } }}
              >
                Mở tin nhắn
              </Nav>
            ) : item.type.includes("POST") ||
              item.type === "LIKE" ||
              item.type === "COMMENT" ? (
              <Nav href="/feed">Mở cộng đồng</Nav>
            ) : (
              <Nav href="/profile">Mở hồ sơ</Nav>
            )}
          </View>
          <View style={styles.panelActions}>
            {!item.isRead && (
              <Action
                secondary
                title="Đã đọc"
                disabled={action.busy}
                onPress={() =>
                  action.run(() =>
                    mutate(`/notifications/read/${item.id}`, "PUT"),
                  )
                }
              />
            )}
            <Action
              secondary
              title="Xóa thông báo"
              disabled={action.busy}
              onPress={() =>
                action.run(() => mutate(`/notifications/${item.id}`, "DELETE"))
              }
            />
          </View>
        </NotificationPanel>
      ))}
    </Screen>
  );
}

function NotificationPanel({
  item,
  children,
}: PropsWithChildren<{ item: Notification }>) {
  const { tokens } = useTheme();
  const [expanded, setExpanded] = useState(true);
  const [mounted, setMounted] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  function toggle() {
    if (timer.current) clearTimeout(timer.current);
    const next = !expanded;
    setExpanded(next);
    if (next) setMounted(true);
    opacity.set(withTiming(next ? 1 : 0, { duration: reducedMotion ? 0 : 150 }));
    if (!next) {
      if (reducedMotion) setMounted(false);
      else timer.current = setTimeout(() => setMounted(false), 150);
    }
  }
  return (
    <View
      testID={`notification-${item.id}`}
      style={[
        ui.card,
        styles.panel,
        {
          borderColor: item.isRead ? tokens.border : tokens.accent,
          backgroundColor: item.isRead ? tokens.surface : tokens.surfaceAlt,
          borderRadius: tokens.radiusLg,
          shadowColor: tokens.night,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.title}
        accessibilityState={{ expanded }}
        onPress={toggle}
        style={({ pressed }) => [
          styles.panelHeader,
          pressed && { opacity: 0.68 },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: item.isRead ? tokens.surfaceAlt : tokens.accentSoft },
          ]}
        >
          <Ionicons
            name={
              item.type === "MESSAGE"
                ? "chatbubble-outline"
                : item.type.startsWith("BOOKING_")
                  ? "calendar-outline"
                  : "notifications-outline"
            }
            color={tokens.accent}
            size={18}
          />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text
            style={[
              styles.panelTitle,
              { color: tokens.ink, fontWeight: item.isRead ? "600" : "800" },
            ]}
          >
            {item.title}
          </Text>
          <Text style={[styles.timestamp, { color: tokens.inkMuted }]}>
            {new Date(item.createdAt).toLocaleString("vi-VN")}
          </Text>
        </View>
        {!item.isRead && (
          <Text accessibilityLabel="Chưa đọc" style={[styles.unreadDot, { color: tokens.accent }]}>
            ●
          </Text>
        )}
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={17}
          color={tokens.inkMuted}
        />
      </Pressable>
      {mounted && (
        <Animated.View
          pointerEvents={expanded ? "auto" : "none"}
          aria-hidden={!expanded}
          style={[styles.panelBody, { borderTopColor: tokens.border }, fade]}
        >
          {children}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbarWrap: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    gap: 14,
  },
  toolbarRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  panel: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: 18,
    gap: 10,
    shadowOpacity: 0.04,
    shadowRadius: 10,
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 10,
    minHeight: 44,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  panelTitle: { fontSize: 15, lineHeight: 21 },
  timestamp: { fontSize: 12, fontVariant: ["tabular-nums"] },
  unreadDot: { fontSize: 12 },
  panelBody: { gap: 10, paddingTop: 10, borderTopWidth: 1 },
  messageBody: { fontSize: 15, lineHeight: 23 },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  statusText: { fontSize: 12, fontWeight: "600" },
  panelActions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
