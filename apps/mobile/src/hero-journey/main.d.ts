import type { HeroDestination } from "@/services/hero-sync";

export type HeroNavigateAction = {
  type:
    | "map"
    | "itinerary"
    | "ai-heritage"
    | "tours"
    | "hotels"
    | "subscriptions"
    | "my-trips"
    | "sponsored";
  dest?: string;
  destName?: string;
  query?: string;
  province?: string;
  itemName?: string;
  placeId?: number;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string;
  campaignId?: string;
  targetKind?: "TOUR" | "HOTEL";
  targetId?: number;
};

export interface HeroUserState {
  userName?: string | null;
  tier?: string;
  badge?: string | null;
  discountPercent?: number;
  isPremium?: boolean;
  isVip?: boolean;
  aiQuotaAllowed?: boolean;
  aiQuotaMessage?: string | null;
}

export interface HeroDeepLink {
  destIndex: number;
  kind?: "landmark" | "dish";
  itemIndex?: number;
}

export interface InitHeroJourneyOptions {
  root: HTMLElement;
  scroller?: HTMLElement | null;
  content?: HTMLElement | null;
  mode?: "hero" | "page";
  destination?: HeroDestination | null;
  destinations?: HeroDestination[];
  initialStageIndex?: number;
  deepLink?: HeroDeepLink | null;
  userState?: HeroUserState;
  forceFlat?: boolean;
  onFinish?: () => void;
  onHeroActiveChange?: (active: boolean) => void;
  onDestChange?: (index: number, dest: HeroDestination) => void;
  onSponsoredImpression?: (campaignId: string) => void;
  onNavigate?: (action: HeroNavigateAction) => void;
}

export interface HeroJourneyController {
  mode: "hero" | "page";
  isFlat: boolean;
  destroy: () => void;
  scrollToSection: (targetId: string) => void;
  setStage: (index: number) => void;
  selectLandmark: (index: number) => void;
  selectDish: (index: number) => void;
  dismissSelection: () => void;
  refreshUserState: (nextUserState: HeroUserState) => void;
  syncData: (
    nextDestinations: HeroDestination[],
    pendingDeepLink?: HeroDeepLink | null,
  ) => void;
}

export function initDestinationFrames(
  options: InitHeroJourneyOptions,
): HeroJourneyController;

export function initHeroJourney(
  options: InitHeroJourneyOptions,
): HeroJourneyController;
