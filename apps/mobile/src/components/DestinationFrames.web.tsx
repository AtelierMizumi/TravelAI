import "@/styles/travelai-tokens.css";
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
import { useMembership } from "@/context/membership";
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
import { api, apiBaseUrl } from "@/services/api";
import {
  applySponsoredToDestinations,
  buildFallbackHeroDestinations,
  buildHeroActionRoute,
  checkHeroAiQuota,
  loadHeroSponsoredCampaigns,
  loadSyncedHeroDestinations,
  readActiveHeroStage,
  readCachedHeroDestinationsSync,
  resolveHeroDeepLink,
  saveActiveHeroStage,
  type HeroDestination,
} from "@/services/hero-sync";
import { TASTE_OF_VIETNAM_REGIONS } from "@/services/vietnam-culture-food";

export interface DestinationFramesProps extends PropsWithChildren {
  mode?: "hero" | "page";
  destination?: HeroDestination | null;
  destinations?: HeroDestination[];
  initialSpot?: string;
}

export function DestinationFrames({
  mode = "hero",
  destination = null,
  destinations: providedDestinations,
  initialSpot,
  children,
}: DestinationFramesProps) {
  const isHero = mode === "hero";
  const pathname = usePathname();
  const searchParams = useLocalSearchParams<{ dest?: string; spot?: string }>();
  const { user } = useAuth();
  const membership = useMembership();
  const [isFocused, setIsFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, []),
  );

  const isRouteActive = isFocused && (isHero ? pathname === "/" : pathname.startsWith("/destination"));
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<HeroJourneyController | null>(null);

  const userState = useMemo<HeroUserState>(() => {
    const quota = checkHeroAiQuota(user ? membership.summary?.aiQuota : null);
    return {
      userName: user?.name || null,
      tier: membership.tier,
      badge: membership.badge,
      discountPercent: membership.discountPercent,
      isPremium: membership.isPremium,
      isVip: membership.isVip,
      aiQuotaAllowed: quota.allowed,
      aiQuotaMessage: quota.message,
    };
  }, [
    user,
    membership.tier,
    membership.badge,
    membership.discountPercent,
    membership.isPremium,
    membership.isVip,
    membership.summary?.aiQuota,
  ]);

  const userStateRef = useRef<HeroUserState>(userState);
  useEffect(() => {
    userStateRef.current = userState;
    controllerRef.current?.refreshUserState(userState);
  }, [userState]);

  const spotQuery = initialSpot || searchParams.spot || "";
  const destQuery = searchParams.dest || "";
  const pageDestKey = destination ? `${destination.slug}:${destination.landmarks.length}:${destination.dishes.length}` : "default";

  useEffect(() => {
    if (!isRouteActive || !rootRef.current) {
      if (isHero) {
        setHeroOverlayActive(false);
        registerHomepageScrollHandler(null);
      }
      return;
    }

    let destroyed = false;
    const impressedCampaigns = new Set<string>();

    const handleSponsoredImpression = (campaignId: string) => {
      if (!campaignId || impressedCampaigns.has(campaignId)) return;
      impressedCampaigns.add(campaignId);
      void api(`/monetization/sponsored/${encodeURIComponent(campaignId)}/impression`, {
        method: "POST",
      }).catch(() => {});
    };

    const handleNavigate = (action: HeroNavigateAction) => {
      if (action.type === "sponsored" && action.campaignId) {
        void api(`/monetization/sponsored/${encodeURIComponent(action.campaignId)}/click`, {
          method: "POST",
        }).catch(() => {});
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
        : readCachedHeroDestinationsSync({
            cultureRegions: TASTE_OF_VIETNAM_REGIONS,
            discountPercent: discountPct,
          }) || buildFallbackHeroDestinations(discountPct);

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

    // Render instantly without waiting on network; ads and fresh API load after hero is interactive
    const controller = initDestinationFrames({
      root: rootRef.current,
      scroller: isHero ? scrollerRef.current : null,
      content: isHero ? contentRef.current : null,
      mode: isHero ? "hero" : "page",
      destination: isHero ? null : destination || initialList[0],
      destinations: isHero ? initialList : undefined,
      initialStageIndex,
      deepLink,
      userState: userStateRef.current,
      onHeroActiveChange: isHero ? (active) => setHeroOverlayActive(active) : () => {},
      onDestChange: (_index, dest) => {
        if (isHero) saveActiveHeroStage(dest.slug);
      },
      onSponsoredImpression: handleSponsoredImpression,
      onNavigate: handleNavigate,
    });

    controllerRef.current = controller;
    if (isHero) {
      registerHomepageScrollHandler((targetId) => controller.scrollToSection(targetId));
    }

    // Background sync + load ads strictly AFTER hero is interactive
    const adsTimer = setTimeout(() => {
      if (destroyed) return;
      if (isHero) {
        void loadSyncedHeroDestinations({
          apiBase: apiBaseUrl(),
          cultureRegions: TASTE_OF_VIETNAM_REGIONS,
          discountPercent: userStateRef.current.discountPercent || 0,
        }).then(({ destinations: synced }) => {
          if (destroyed) return;
          void loadHeroSponsoredCampaigns(apiBaseUrl(), "HOME_FEED").then((ads) => {
            if (destroyed) return;
            const merged = ads.length
              ? applySponsoredToDestinations(synced, ads, userStateRef.current.discountPercent || 0)
              : synced;
            const postLink =
              resolveHeroDeepLink(
                destQuery || spotQuery
                  ? { dest: destQuery || destination?.slug, spot: spotQuery }
                  : queryString,
                merged,
              ) || null;
            controller.syncData(merged, postLink);
            controller.refreshUserState(userStateRef.current);
          });
        });
      } else if (destination) {
        void loadHeroSponsoredCampaigns(
          apiBaseUrl(),
          "DESTINATION",
          destination.province,
        ).then((ads) => {
          if (destroyed || !ads.length) return;
          const merged = applySponsoredToDestinations(
            [destination],
            ads,
            userStateRef.current.discountPercent || 0,
          );
          const postLink =
            resolveHeroDeepLink(
              spotQuery ? { dest: destination.slug, spot: spotQuery } : queryString,
              merged,
            ) || null;
          controller.syncData(merged, postLink);
        });
      }
    }, 60);

    return () => {
      destroyed = true;
      clearTimeout(adsTimer);
      controllerRef.current = null;
      if (isHero) registerHomepageScrollHandler(null);
      controller.destroy();
    };
  }, [isRouteActive, isHero, pageDestKey, destQuery, spotQuery, destination, providedDestinations]);

  if (!isHero) {
    return (
      <div className="hj-page-section">
        <div ref={rootRef} data-hj-destination-frames="true" />
        {children}
      </div>
    );
  }

  return (
    <div
      ref={scrollerRef}
      className="hj-page-scroller"
      data-hj-scroller="true"
    >
      <div ref={contentRef} className="hj-page-content">
        <div ref={rootRef} data-hj-hero="true" />
        <div id="hj-main-content">{children}</div>
      </div>
    </div>
  );
}
