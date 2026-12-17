import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import {
  applyDomTheme,
  getThemeTokens,
  hasStoredThemePreference,
  readStoredTheme,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ThemeMode,
  type TravelThemeTokens,
} from "@/services/theme-tokens";

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  tokens: TravelThemeTokens;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  isDark: false,
  tokens: getThemeTokens("light"),
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeModeProvider({ children }: PropsWithChildren) {
  // Match SSR initial render cleanly; pre-paint <script> in +html.tsx already sets <html data-theme>
  const [mode, setModeState] = useState<ThemeMode>("light");
  const hydratedTheme = useRef(false);

  useEffect(() => {
    if (!hydratedTheme.current) {
      hydratedTheme.current = true;
      const actual = readStoredTheme();
      applyDomTheme(actual, false);
      if (actual !== "light") {
        const id = requestAnimationFrame(() => setModeState(actual));
        return () => cancelAnimationFrame(id);
      }
      return;
    }
    applyDomTheme(mode, true);
  }, [mode]);

  useEffect(() => {
    // Native runtimes define a global `window` without DOM event APIs; skip web-only listeners there.
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;

    const onCustomTheme = (ev: Event) => {
      const next = (ev as CustomEvent<{ mode?: ThemeMode }>).detail?.mode;
      if ((next === "light" || next === "dark") && next !== mode) {
        setModeState(next);
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === THEME_STORAGE_KEY && (ev.newValue === "light" || ev.newValue === "dark")) {
        setModeState(ev.newValue);
      }
    };

    const mql =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const onSystemChange = (ev: MediaQueryListEvent) => {
      if (!hasStoredThemePreference()) {
        setModeState(ev.matches ? "dark" : "light");
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, onCustomTheme);
    window.addEventListener("storage", onStorage);
    mql?.addEventListener?.("change", onSystemChange);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onCustomTheme);
      window.removeEventListener("storage", onStorage);
      mql?.removeEventListener?.("change", onSystemChange);
    };
  }, [mode]);

  const setTheme = useCallback((next: ThemeMode) => {
    hydratedTheme.current = true;
    applyDomTheme(next, true);
    setModeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    hydratedTheme.current = true;
    setModeState((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      applyDomTheme(next, true);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      tokens: getThemeTokens(mode),
      setTheme,
      toggleTheme,
    }),
    [mode, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
