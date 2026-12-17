export type ThemeMode = "light" | "dark";

export interface TravelThemeTokens {
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkMuted: string;
  inkOnPhoto: string;
  muted: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  onAccent: string;
  accentGold: string;
  border: string;
  night: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  radiusSm: number;
  radiusMd: number;
  radiusLg: number;
  radius: number;
  radiusBtn: number;
  shadowSm: string;
  shadowMd: string;
}

export const LIGHT_TOKENS: TravelThemeTokens = {
  mode: "light",
  bg: "#FBF7EF",
  surface: "#FFFDF8",
  surfaceAlt: "#F3EAD9",
  ink: "#1E2528",
  inkMuted: "#62564A",
  inkOnPhoto: "#FFF6E6",
  muted: "#62564A",
  accent: "#B55028",
  accentHover: "#9E421E",
  accentSoft: "rgba(181, 80, 40, 0.12)",
  onAccent: "#FFFDF8",
  accentGold: "#F2B863",
  border: "#E5D9C3",
  night: "#171412",
  success: "#1E6B45",
  successSoft: "#E6F4EC",
  warning: "#8F530B",
  warningSoft: "#FEF3C7",
  danger: "#B42B2B",
  dangerSoft: "#FDECEC",
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  radius: 16,
  radiusBtn: 12,
  shadowSm: "0 2px 10px rgba(23, 20, 18, 0.05)",
  shadowMd: "0 10px 28px rgba(23, 20, 18, 0.1)",
};

export const DARK_TOKENS: TravelThemeTokens = {
  mode: "dark",
  bg: "#121817",
  surface: "#1A2220",
  surfaceAlt: "#222C29",
  ink: "#FBF4E6",
  inkMuted: "#C5B8A5",
  inkOnPhoto: "#FBF4E6",
  muted: "#C5B8A5",
  accent: "#E07B4E",
  accentHover: "#EC8D64",
  accentSoft: "rgba(224, 123, 78, 0.18)",
  onAccent: "#17120E",
  accentGold: "#F4BD58",
  border: "#34423E",
  night: "#0A0E0D",
  success: "#5CD194",
  successSoft: "rgba(92, 209, 148, 0.15)",
  warning: "#F4BD58",
  warningSoft: "rgba(244, 189, 88, 0.16)",
  danger: "#F27B72",
  dangerSoft: "rgba(242, 123, 114, 0.16)",
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  radius: 16,
  radiusBtn: 12,
  shadowSm: "0 2px 12px rgba(0, 0, 0, 0.28)",
  shadowMd: "0 12px 32px rgba(0, 0, 0, 0.44)",
};

export function getThemeTokens(mode: ThemeMode = "light"): TravelThemeTokens {
  return mode === "dark" ? DARK_TOKENS : LIGHT_TOKENS;
}

export const THEME_STORAGE_KEY = "travelai_theme_mode_v1";
export const THEME_CHANGE_EVENT = "travelai:theme-change";

export function applyDomTheme(mode: ThemeMode, persist = true) {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", mode);
  }
  if (persist) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(THEME_STORAGE_KEY, mode);
      }
    } catch {
      // ignore storage errors
    }
  }
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { mode } }));
  }
}

export function hasStoredThemePreference(): boolean {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === "dark" || saved === "light";
    }
  } catch {
    // ignore
  }
  return false;
}

export function readStoredTheme(): ThemeMode {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    }
    if (typeof document !== "undefined") {
      const attr = document.documentElement.getAttribute("data-theme");
      if (attr === "dark" || attr === "light") return attr;
    }
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
  } catch {
    // ignore storage errors
  }
  return "light";
}
