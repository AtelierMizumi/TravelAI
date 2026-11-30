import "@/hero-journey/style.css";
import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  usePathname,
  type Href,
} from "expo-router";
import { useAuth } from "@/context/auth";
import {
  registerHomepageScrollHandler,
  setHeroOverlayActive,
} from "@/hero-journey/hero-nav-state";
import {
  initDestinationFrames,
  type HeroJourneyController,
  type HeroNavigateAction,
  type HeroUserState,
} from "@/hero-journey/main";
import { apiBaseUrl } from "@/services/api";
import {
  buildFallbackHeroDestinations,
  buildHeroActionRoute,
  loadSyncedHeroDestinations,
  readActiveHeroStage,
  readCachedHeroDestinationsSync,
  resolveHeroDeepLink,
  saveActiveHeroStage,
  type HeroDestination,
} from "@/services/hero-sync";

export interface DestinationFramesProps extends PropsWithChildren {
  mode?: "hero" | "page";
  destination?: HeroDestination | null;
  destinations?: HeroDestination[];
  initialSpot?: string;
  userState?: HeroUserState;
  forceFlat?: boolean;
  onSponsoredImpression?: (campaignId: string) => void;
  onNavigate?: (action: HeroNavigateAction) => void;
}

export function DestinationFrames({
  mode = "hero",
  destination = null,
  destinations: providedDestinations,
  initialSpot,
  userState: providedUserState,
  forceFlat = false,
  onSponsoredImpression,
  onNavigate: customOnNavigate,
  children,
}: DestinationFramesProps) {
  const isHero = mode === "hero";
  const pathname = usePathname();
  const searchParams = useLocalSearchParams<{ dest?: string; spot?: string }>();
  const { user } = useAuth();
  const [isFocused, setIsFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, []),
  );

  const isRouteActive =
    isFocused && (isHero ? pathname === "/" || !pathname : pathname.startsWith("/destination") || !pathname);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<HeroJourneyController | null>(null);

  const userState = useMemo<HeroUserState>(() => {
    if (providedUserState) return providedUserState;
    return {
      userName: user?.name || null,
      tier: "FREE",
      badge: null,
      discountPercent: 0,
      isPremium: false,
      isVip: false,
      aiQuotaAllowed: true,
      aiQuotaMessage: null,
    };
  }, [providedUserState, user?.name]);

  const userStateRef = useRef<HeroUserState>(userState);
  useEffect(() => {
    userStateRef.current = userState;
    controllerRef.current?.refreshUserState(userState);
  }, [userState]);

  const spotQuery = initialSpot || searchParams.spot || "";
  const destQuery = searchParams.dest || "";
  const pageDestKey = destination
    ? `${destination.slug}:${destination.landmarks.length}:${destination.dishes.length}`
    : "default";

  useEffect(() => {
    if (!isRouteActive || !rootRef.current) {
      if (isHero) {
        setHeroOverlayActive(false);
        registerHomepageScrollHandler(null);
      }
      return;
    }

    let destroyed = false;

    const handleNavigate = (action: HeroNavigateAction) => {
      if (customOnNavigate) {
        customOnNavigate(action);
        return;
      }
      const route = buildHeroActionRoute(action);
      if (route.externalUrl && typeof window !== "undefined") {
        window.open(route.externalUrl, "_blank", "noopener,noreferrer");
        return;
      }
      router.push({
        pathname: route.pathname,
        ...(route.params ? { params: route.params } : {}),
      } as unknown as Href);
    };

    const discountPct = userStateRef.current.discountPercent || 0;
    const initialList: HeroDestination[] = destination
      ? [destination]
      : providedDestinations?.length
        ? providedDestinations
        : readCachedHeroDestinationsSync({ discountPercent: discountPct }) ||
          buildFallbackHeroDestinations(discountPct);

    const queryString = typeof window !== "undefined" ? window.location.search : "";
    const deepLink =
      resolveHeroDeepLink(
        destQuery || spotQuery
          ? { dest: destQuery || destination?.slug, spot: spotQuery }
          : queryString,
        initialList,
      ) || null;

    const initialStageIndex = isHero
      ? deepLink
        ? deepLink.destIndex
        : readActiveHeroStage(initialList)
      : 0;

    const controller = initDestinationFrames({
      root: rootRef.current,
      mode: isHero ? "hero" : "page",
      destination: isHero ? null : destination || initialList[0],
      destinations: isHero ? initialList : undefined,
      initialStageIndex,
      deepLink,
      userState: userStateRef.current,
      forceFlat,
      onHeroActiveChange: isHero ? (active) => setHeroOverlayActive(active) : () => {},
      onDestChange: (_index, dest) => {
        if (isHero) saveActiveHeroStage(dest.slug);
      },
      onSponsoredImpression: onSponsoredImpression || (() => {}),
      onNavigate: handleNavigate,
    });

    controllerRef.current = controller;
    if (isHero) {
      registerHomepageScrollHandler((targetId) => controller.scrollToSection(targetId));
    }

    const syncTimer = setTimeout(() => {
      if (destroyed || !isHero || providedDestinations?.length) return;
      void loadSyncedHeroDestinations({
        apiBase: apiBaseUrl(),
        discountPercent: userStateRef.current.discountPercent || 0,
      }).then(({ destinations: synced }) => {
        if (destroyed || !synced.length) return;
        const postLink =
          resolveHeroDeepLink(
            destQuery || spotQuery ? { dest: destQuery, spot: spotQuery } : queryString,
            synced,
          ) || null;
        controller.syncData(synced, postLink);
        controller.refreshUserState(userStateRef.current);
      });
    }, 60);

    return () => {
      destroyed = true;
      clearTimeout(syncTimer);
      controllerRef.current = null;
      if (isHero) {
        registerHomepageScrollHandler(null);
        setHeroOverlayActive(false);
      }
      controller.destroy();
    };
  }, [
    isHero,
    isRouteActive,
    pageDestKey,
    destQuery,
    spotQuery,
    destination,
    providedDestinations,
    forceFlat,
    onSponsoredImpression,
    customOnNavigate,
  ]);

  return (
    <div className={isHero ? "hj-web-shell hj-web-shell--hero" : "hj-web-shell hj-web-shell--page"}>
      <div ref={rootRef} data-testid={`destination-frames-${mode}`} />
      {children}
    </div>
  );
}
