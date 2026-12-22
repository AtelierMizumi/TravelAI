import "@/styles/travelai-tokens.css";
import { HoverFeedback } from "@/components/hover-feedback";
import { MotionIcon } from "@/components/motion-icon";
import { DepthStage } from "@/components/depth-stage";
import {
  scrollToHomepageSection,
  useHeroOverlayActive,
} from "@/hero-journey/hero-nav-state";
import { Image } from "expo-image";
import { useHydrated } from "@/hooks/use-hydrated";
import { useCompactNavigation } from "@/hooks/use-compact-navigation";
import { primaryTabs } from "@/navigation/tabs";
import { HydrationSafeIonicon as Ionicons } from "@/components/hydration-safe-icon";
import {
  DefaultTheme,
  ThemeProvider,
  Link,
  Stack,
  router,
  usePathname,
  useSegments,
  type ErrorBoundaryProps,
  type Href,
} from "expo-router";
import { ThemeModeProvider, useTheme } from "@/context/theme";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/context/auth";
import { MembershipProvider, useMembership } from "@/context/membership";
import { RouteError, ScreenBoundary } from "@/components/route-error";
import { Support } from "@/components/support";
import { Nav, ui, ThemedText as Text } from "@/components/ui";
import { useRealtime } from "@/hooks/use-realtime";
import { useResource } from "@/hooks/use-resource";
import { getTierPalette, headerProfileLabel } from "@/services/monetization-helpers";
import type { Settings } from "@/services/types";

const navigation = primaryTabs.map((tab) => ({
  title: tab.label,
  href: tab.route,
}));

function NotificationBell({ light = false }: { light?: boolean }) {
  const { user } = useAuth();
  const { tokens } = useTheme();
  const unread = useResource<{ count: number }>(
    user ? `/notifications/unread/${user.id}` : null,
    5000,
  );
  const adminUnread = useResource<{ count: number }>(
    user?.role === "ADMIN" ? "/notifications/unread/0" : null,
    5000,
  );
  const count = (unread.data?.count || 0) + (adminUnread.data?.count || 0);
  useRealtime(() => {
    unread.reload();
    adminUnread.reload();
  });
  const BellIcon = (
    <Ionicons
      name="notifications-outline"
      size={21}
      color={light ? tokens.inkOnPhoto : tokens.ink}
    />
  );
  return (
    <Link href="/notifications" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Thông báo, ${count} chưa đọc`}
        style={styles.iconButton}
      >
        {BellIcon}
        {count > 0 && (
          <View
            style={[
              styles.badge,
              { backgroundColor: tokens.danger, borderColor: tokens.surface },
            ]}
          >
            <Text style={[styles.badgeText, { color: tokens.onAccent }]}>
              {count > 99 ? "99+" : count}
            </Text>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

function AppShell() {
  const { user } = useAuth();
  const membership = useMembership();
  const [upgradeHoveredPath, setUpgradeHoveredPath] = useState<string | null>(null);
  const [profileHoveredPath, setProfileHoveredPath] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const upgradeHovered = upgradeHoveredPath === pathname;
  const profileHovered = profileHoveredPath === pathname;
  const { width } = useWindowDimensions();
  const settings = useResource<Settings>("/system-settings", 30_000);
  const maintenance =
    settings.data?.maintenanceMode &&
    user?.role !== "ADMIN" &&
    pathname !== "/login";
  const compact = useCompactNavigation();
  // Raw window width must not add brand markup before SSR hydration completes.
  const hydrated = useHydrated();
  const segments = useSegments();
  const insideTabs = segments[0] === "(tabs)";
  const heroOverlayActive = useHeroOverlayActive();
  const onHomepageWeb = Platform.OS === "web" && pathname === "/";
  const heroNav = hydrated && onHomepageWeb && heroOverlayActive;
  const { mode: themeMode, tokens, toggleTheme } = useTheme();
  const darkOrHeroNav = heroNav || themeMode === "dark";
  const vipPalette = getTierPalette("VIP", themeMode);
  const plusPalette = getTierPalette("PLUS", themeMode);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: tokens.bg,
        paddingTop: insets.top,
        paddingBottom: insideTabs ? 0 : insets.bottom,
      }}
    >
      <HoverFeedback />
      <StatusBar style={darkOrHeroNav ? "light" : "dark"} />
      <View
        {...(Platform.OS === "web"
          ? { dataSet: { heroNav: heroNav ? "true" : "false", theme: themeMode } }
          : {})}
        style={[
          styles.header,
          Platform.OS === "web"
            ? ({ transition: "background-color 300ms ease, border-color 300ms ease" } as unknown as object)
            : null,
          !heroNav && {
            backgroundColor: themeMode === "dark" ? "rgba(18, 24, 23, 0.96)" : "rgba(255, 253, 248, 0.96)",
            borderBottomColor: tokens.border,
          },
          onHomepageWeb && {
            position: "absolute",
            top: insets.top,
            left: 0,
            right: 0,
          },
          heroNav && styles.headerOverHero,
        ]}
      >
        <View
          style={[
            styles.headerInner,
            hydrated && width < 600 && { paddingHorizontal: 16 },
          ]}
        >
          <View style={styles.headerTop}>
            {!insideTabs && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quay lại"
                style={[
                  styles.backButton,
                  { backgroundColor: tokens.surface, borderColor: tokens.border },
                ]}
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace("/")
                }
              >
                <Ionicons
                  name="arrow-back"
                  size={20}
                  color={tokens.ink}
                />
              </Pressable>
            )}
            <Link href="/" dismissTo asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="TravelAI, trang chủ"
                onPress={(e) => {
                  if (pathname === "/" && scrollToHomepageSection("top")) {
                    e.preventDefault();
                  }
                }}
                style={styles.brand}
              >
                <View
                  style={[
                    styles.brandMark,
                    { backgroundColor: themeMode === "dark" ? tokens.accentGold : tokens.ink },
                    heroNav && { backgroundColor: tokens.accentGold },
                  ]}
                >
                  <Ionicons
                    name="compass"
                    size={20}
                    color={darkOrHeroNav ? "#17120E" : tokens.surface}
                  />
                </View>
                {(!compact || (hydrated && width >= 420)) && (
                  <View style={styles.brandTextWrap}>
                    <Text
                      style={[
                        styles.brandName,
                        { color: tokens.ink },
                        heroNav && styles.brandNameOverHero,
                      ]}
                    >
                      Travel
                      <Text
                        style={[
                          styles.brandAccent,
                          { color: tokens.accent },
                          heroNav && styles.brandAccentOverHero,
                        ]}
                      >
                        AI
                      </Text>
                    </Text>
                  </View>
                )}
              </Pressable>
            </Link>
            {!compact && (
              <View style={styles.navRow}>
                {navigation.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      href={item.href}
                      key={item.href}
                      dismissTo={item.href === "/"}
                      asChild
                    >
                      <Pressable
                        accessibilityRole="link"
                        onPress={(e) => {
                          if (
                            item.href === "/" &&
                            pathname === "/" &&
                            scrollToHomepageSection("top")
                          ) {
                            e.preventDefault();
                          }
                        }}
                        style={StyleSheet.flatten([
                          styles.navItem,
                          active && { borderBottomColor: tokens.accent },
                          heroNav && active && styles.navActiveOverHero,
                        ])}
                      >
                        <Text
                          style={[
                            styles.navText,
                            { color: tokens.muted },
                            active && { color: tokens.ink, fontWeight: "700" },
                            heroNav && styles.navTextOverHero,
                            heroNav && active && styles.navTextActiveOverHero,
                          ]}
                        >
                          {item.title}
                        </Text>
                      </Pressable>
                    </Link>
                  );
                })}
                {onHomepageWeb && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => scrollToHomepageSection("hj-main-content")}
                    style={styles.navItem}
                  >
                    <Text
                      style={[
                        styles.navText,
                        { color: tokens.muted },
                        heroNav && styles.navTextOverHero,
                      ]}
                    >
                      Dịch vụ
                    </Text>
                  </Pressable>
                )}
                {user && (
                  <Link href={"/subscriptions" as Href} asChild>
                    <Pressable
                      accessibilityRole="link"
                      onHoverIn={() => setUpgradeHoveredPath(pathname)}
                      onHoverOut={() => setUpgradeHoveredPath(null)}
                      onFocus={() => setUpgradeHoveredPath(pathname)}
                      onBlur={() => setUpgradeHoveredPath(null)}
                      style={StyleSheet.flatten([
                        styles.navItem,
                        pathname === "/subscriptions" && { borderBottomColor: tokens.accent },
                        !heroNav &&
                          upgradeHovered &&
                          (membership.isPremium && !membership.isVip
                            ? { backgroundColor: plusPalette.heroBg }
                            : { backgroundColor: vipPalette.heroBg }),
                      ])}
                    >
                      <Text
                        style={[
                          styles.navText,
                          { color: tokens.muted },
                          pathname === "/subscriptions" && { color: tokens.ink, fontWeight: "700" },
                          heroNav && styles.navTextOverHero,
                          !heroNav &&
                            upgradeHovered &&
                            (membership.isPremium && !membership.isVip
                              ? { color: plusPalette.heroTitle, fontWeight: "800" }
                              : { color: vipPalette.badgeText, fontWeight: "800" }),
                        ]}
                      >
                        {membership.isPremium ? "VIP Lounge" : "Nâng cấp VIP"}
                      </Text>
                    </Pressable>
                  </Link>
                )}
                {user && (
                  <Link href="/settings" asChild>
                    <Pressable
                      style={StyleSheet.flatten([
                        styles.navItem,
                        pathname === "/settings" && { borderBottomColor: tokens.accent },
                      ])}
                    >
                      <Text
                        style={[
                          styles.navText,
                          { color: tokens.muted },
                          pathname === "/settings" && { color: tokens.ink, fontWeight: "700" },
                          heroNav && styles.navTextOverHero,
                        ]}
                      >
                        Cài đặt
                      </Text>
                    </Pressable>
                  </Link>
                )}
                {user?.role === "ADMIN" && (
                  <Link href="/admin" asChild>
                    <Pressable
                      style={StyleSheet.flatten([
                        styles.navItem,
                        pathname === "/admin" && { borderBottomColor: tokens.accent },
                      ])}
                    >
                      <Text
                        style={[
                          styles.navText,
                          { color: tokens.muted },
                          pathname === "/admin" && { color: tokens.ink, fontWeight: "700" },
                          heroNav && styles.navTextOverHero,
                        ]}
                      >
                        Quản trị
                      </Text>
                    </Pressable>
                  </Link>
                )}
              </View>
            )}
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={themeMode === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
                onPress={toggleTheme}
                style={styles.iconButton}
              >
                <Ionicons
                  name={themeMode === "dark" ? "sunny-outline" : "moon-outline"}
                  size={20}
                  color={darkOrHeroNav ? tokens.accentGold : tokens.ink}
                />
              </Pressable>
              {user && (
                <Link href="/messages" asChild>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Tin nhắn"
                    style={styles.iconButton}
                  >
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={20}
                      color={darkOrHeroNav ? tokens.inkOnPhoto : tokens.ink}
                    />
                  </Pressable>
                </Link>
              )}
              <NotificationBell light={darkOrHeroNav} />
              {compact && <Support inline />}
              <Link href={user ? "/profile" : "/login"} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={
                    user
                      ? headerProfileLabel(true, membership.tier, membership.planName)
                      : "Đăng nhập"
                  }
                  onHoverIn={() => setProfileHoveredPath(pathname)}
                  onHoverOut={() => setProfileHoveredPath(null)}
                  onFocus={() => setProfileHoveredPath(pathname)}
                  onBlur={() => setProfileHoveredPath(null)}
                  style={StyleSheet.flatten([
                    styles.profileButton,
                    { backgroundColor: tokens.surface, borderColor: tokens.border },
                    heroNav && styles.profileButtonOverHero,
                    !heroNav &&
                      profileHovered &&
                      membership.isPremium &&
                      (membership.isVip
                        ? { backgroundColor: vipPalette.heroBg, borderWidth: 1.5, borderColor: vipPalette.heroBorder }
                        : { backgroundColor: plusPalette.heroBg, borderWidth: 1.5, borderColor: plusPalette.heroBorder }),
                  ])}
                >
                  {user?.avatar ? (
                    <Image
                      key={user.avatar}
                      source={{ uri: user.avatar }}
                      contentFit="cover"
                      style={[
                        { width: 26, height: 26, borderRadius: 13 },
                        profileHovered &&
                          membership.isPremium && {
                            borderWidth: 2,
                            borderColor: membership.isVip
                              ? vipPalette.heroBorder
                              : plusPalette.heroBorder,
                          },
                      ]}
                      accessibilityLabel="Ảnh đại diện của bạn"
                    />
                  ) : (
                    <Ionicons
                      name={
                        membership.isVip
                          ? "diamond-outline"
                          : membership.isPremium
                            ? "star-outline"
                            : "person-outline"
                      }
                      size={18}
                      color={
                        heroNav
                          ? membership.isVip
                            ? tokens.accentGold
                            : tokens.inkOnPhoto
                          : profileHovered && membership.isPremium
                            ? membership.isVip
                              ? vipPalette.badgeText
                              : plusPalette.heroTitle
                            : tokens.accent
                      }
                    />
                  )}
                  {user && membership.badge && (
                    <View
                      style={[
                        styles.membershipChip,
                        heroNav
                          ? styles.membershipChipOverHero
                          : {
                              backgroundColor: membership.isVip
                                ? vipPalette.badgeBg
                                : plusPalette.badgeBg,
                              borderColor: membership.isVip
                                ? vipPalette.badgeBorder
                                : plusPalette.badgeBorder,
                            },
                      ]}
                    >
                      <Text
                        style={[
                          styles.membershipChipText,
                          heroNav
                            ? styles.membershipChipTextOverHero
                            : {
                                color: membership.isVip
                                  ? vipPalette.badgeText
                                  : plusPalette.badgeText,
                              },
                        ]}
                      >
                        {membership.badge}
                      </Text>
                    </View>
                  )}
                  {!compact && (
                    <Text
                      style={[
                        styles.profileText,
                        { color: tokens.ink },
                        heroNav && styles.profileTextOverHero,
                        !heroNav &&
                          profileHovered &&
                          membership.isPremium &&
                          (membership.isVip
                            ? { color: vipPalette.badgeText, fontWeight: "900" }
                            : { color: plusPalette.heroTitle, fontWeight: "900" }),
                      ]}
                    >
                      {headerProfileLabel(Boolean(user), membership.tier, membership.planName)}
                    </Text>
                  )}
                </Pressable>
              </Link>
            </View>
          </View>
        </View>
      </View>
      {maintenance ? (
        <View style={ui.content}>
          <Text style={ui.title}>Hệ thống đang bảo trì</Text>
          <Text style={ui.text}>Vui lòng quay lại sau.</Text>
          <Nav href="/login">Đăng nhập quản trị</Nav>
        </View>
      ) : (
        <DepthStage>
          <ThemeProvider
            value={{
              ...DefaultTheme,
              colors: { ...DefaultTheme.colors, background: "transparent" },
            }}
          >
            <Stack
              screenLayout={({ children }) => <ScreenBoundary>{children}</ScreenBoundary>}
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: "transparent" },
              }}
            >
              <Stack.Screen name="(tabs)" />
            </Stack>
          </ThemeProvider>
        </DepthStage>
      )}
      {!maintenance && !compact && <Support />}
      {!maintenance && !compact && pathname !== "/ai-chat" && (
        <Link href={"/ai-chat" as Href} asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Mở trợ lý du lịch AI"
            style={StyleSheet.flatten([
              styles.aiButton,
              {
                backgroundColor: tokens.accent,
                borderColor: tokens.accentGold,
                shadowColor: tokens.night,
              },
            ])}
          >
            <MotionIcon name="sparkles" color={tokens.onAccent} size={24} />
          </Pressable>
        </Link>
      )}
    </View>
  );
}

// Last resort for a crash in the shell itself, where no navigator is left to go home with.
export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <RouteError {...props} showHome={false} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeModeProvider>
        <AuthProvider>
          <MembershipProvider>
            <AppShell />
          </MembershipProvider>
        </AuthProvider>
      </ThemeModeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "rgba(255, 253, 248, 0.96)",
    borderBottomWidth: 1,
    borderBottomColor: "#E5D9C3",
    zIndex: 50,
  },
  headerOverHero: {
    backgroundColor: "transparent",
    borderBottomColor: "rgba(255, 246, 230, 0.16)",
  },
  headerInner: {
    width: "100%",
    maxWidth: 1440,
    alignSelf: "center",
    paddingHorizontal: 28,
  },
  headerTop: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5D9C3",
    backgroundColor: "#FFFDF8",
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#1E2528",
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkOverHero: {
    backgroundColor: "#F2B863",
  },
  brandTextWrap: { justifyContent: "center" },
  brandName: {
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: "#1E2528",
  },
  brandNameOverHero: {
    color: "#FFF6E6",
  },
  brandAccent: { color: "#C8643B" },
  brandAccentOverHero: { color: "#F2B863" },
  navRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  navItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  navActive: {
    backgroundColor: "transparent",
    borderBottomColor: "#C8643B",
  },
  navActiveOverHero: {
    borderBottomColor: "#F2B863",
  },
  navText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#665B4F",
    letterSpacing: 0.1,
  },
  navTextOverHero: {
    color: "rgba(255, 246, 230, 0.85)",
  },
  navTextActive: { color: "#1E2528", fontWeight: "700" },
  navTextActiveOverHero: { color: "#FFF6E6", fontWeight: "700" },
  navPlusHover: {
    backgroundColor: getTierPalette("PLUS", "light").heroBg,
  },
  navPlusHoverText: { color: "#FFFDF8", fontWeight: "800" },
  navVipHover: {
    backgroundColor: "#231911",
  },
  navVipHoverText: { color: "#F4BD58", fontWeight: "800" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  profileButton: {
    minWidth: 42,
    height: 42,
    paddingHorizontal: 13,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
  },
  profileButtonOverHero: {
    backgroundColor: "rgba(255, 246, 230, 0.12)",
    borderColor: "rgba(255, 246, 230, 0.3)",
  },
  profileText: { fontWeight: "700", fontSize: 13 },
  profileTextOverHero: { color: "#FFF6E6" },
  membershipChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  membershipChipOverHero: {
    backgroundColor: "rgba(255, 246, 230, 0.16)",
    borderColor: "rgba(244, 189, 88, 0.58)",
  },
  membershipChipText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  membershipChipTextOverHero: {
    color: "#FFFDF8",
  },
  badge: {
    position: "absolute",
    right: 3,
    top: 3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  badgeText: { fontSize: 9, fontWeight: "800" },
  aiButton: {
    position: "absolute",
    right: 24,
    bottom: 24,
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
