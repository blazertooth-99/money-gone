import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import * as FileSystem from "expo-file-system";
import { PanelUITheme } from "panelui-native";
import { Uniwind } from "uniwind";
import {
  getPalette,
  type LightThemeVariant,
  type ResolvedTheme,
  type ThemePalette,
  type ThemePreference,
} from "@/constants/theme";

const THEME_PREF_FILE = "mongone-theme.json";

interface PersistedThemeConfig {
  preference?: unknown;
  lightVariant?: unknown;
}

interface ThemeContextValue {
  preference: ThemePreference;
  lightVariant: LightThemeVariant;
  resolvedTheme: ResolvedTheme;
  activeThemeLabel: string;
  isDark: boolean;
  colors: ThemePalette;
  hydrated: boolean;
  setPreference: (next: ThemePreference) => void;
  setLightVariant: (next: LightThemeVariant) => void;
}

type RuntimeThemeTarget = "light" | "dark" | "pink" | "system";

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isValidPreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

function isValidLightVariant(value: unknown): value is LightThemeVariant {
  return value === "warm" || value === "pink";
}

function getPrefUri(): string | null {
  if (!FileSystem.documentDirectory) return null;
  return `${FileSystem.documentDirectory}${THEME_PREF_FILE}`;
}

function persistThemeConfig(
  preference: ThemePreference,
  lightVariant: LightThemeVariant
): void {
  const uri = getPrefUri();
  if (!uri) return;
  FileSystem.writeAsStringAsync(
    uri,
    JSON.stringify({ preference, lightVariant })
  ).catch(() => {});
}

function computeRuntimeTarget(
  preference: ThemePreference,
  lightVariant: LightThemeVariant,
  systemScheme: "light" | "dark" | null | undefined
): RuntimeThemeTarget {
  if (preference === "dark") return "dark";
  if (preference === "light") {
    return lightVariant === "pink" ? "pink" : "light";
  }
  // preference === "system"
  if (lightVariant === "pink") {
    return systemScheme === "dark" ? "dark" : "pink";
  }
  return "system";
}

/**
 * Applies Uniwind/PanelUI theme ONLY once per target change.
 * IMPORTANT: Never call Appearance.setColorScheme() alongside Uniwind.setTheme("pink"),
 * because Uniwind resets Appearance for custom named themes — alternating the two causes
 * an infinite OS appearance ping-pong loop & Android ANR/force-close!
 */
function applyRuntimeTarget(target: RuntimeThemeTarget): void {
  try {
    if (target === "pink") {
      Uniwind.setTheme("pink");
    } else {
      PanelUITheme.setTheme(target);
    }
  } catch {
    // No-op in environments where Uniwind runtime is mocked or not mounted yet
  }
}

function resolveThemeName(
  preference: ThemePreference,
  lightVariant: LightThemeVariant,
  systemScheme: "light" | "dark" | null | undefined
): ResolvedTheme {
  if (preference === "dark") return "dark";
  if (preference === "system" && systemScheme === "dark") return "dark";
  return lightVariant === "pink" ? "pink" : "light";
}

function getThemeDisplayLabel(
  preference: ThemePreference,
  resolvedTheme: ResolvedTheme
): string {
  if (preference === "system") {
    if (resolvedTheme === "dark") return "Sistem · Cocoa";
    if (resolvedTheme === "pink") return "Sistem · Pink";
    return "Sistem · Warm";
  }
  if (resolvedTheme === "dark") return "Meow Cocoa";
  if (resolvedTheme === "pink") return "Meow Pink";
  return "Meow Warm";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("light");
  const [lightVariant, setLightVariantState] =
    useState<LightThemeVariant>("warm");
  const [hydrated, setHydrated] = useState(false);
  const lastAppliedTargetRef = useRef<RuntimeThemeTarget | null>(null);

  const syncTargetIfNeeded = useCallback((target: RuntimeThemeTarget) => {
    if (lastAppliedTargetRef.current === target) return;
    lastAppliedTargetRef.current = target;
    applyRuntimeTarget(target);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSavedTheme() {
      const uri = getPrefUri();
      if (!uri) {
        if (active) setHydrated(true);
        return;
      }

      try {
        const info = await FileSystem.getInfoAsync(uri);
        if (info.exists && !info.isDirectory) {
          const raw = await FileSystem.readAsStringAsync(uri);
          const parsed = JSON.parse(raw) as PersistedThemeConfig;
          const nextPref: ThemePreference = isValidPreference(parsed.preference)
            ? parsed.preference
            : "light";
          // Backward-compatible migration: legacy files without lightVariant default safely to "warm"
          const nextVariant: LightThemeVariant = isValidLightVariant(
            parsed.lightVariant
          )
            ? parsed.lightVariant
            : "warm";

          if (active) {
            setPreferenceState(nextPref);
            setLightVariantState(nextVariant);
          }
        }
      } catch {
        // Fallback to default light + warm
      } finally {
        if (active) setHydrated(true);
      }
    }

    loadSavedTheme();
    return () => {
      active = false;
    };
  }, []);

  // Only react to systemScheme when preference === "system"
  const effectiveSystemScheme = preference === "system" ? systemScheme : null;
  const runtimeTarget = computeRuntimeTarget(
    preference,
    lightVariant,
    effectiveSystemScheme
  );

  useEffect(() => {
    if (!hydrated) return;
    syncTargetIfNeeded(runtimeTarget);
  }, [hydrated, runtimeTarget, syncTargetIfNeeded]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      const target = computeRuntimeTarget(
        next,
        lightVariant,
        next === "system" ? systemScheme : null
      );
      syncTargetIfNeeded(target);
      persistThemeConfig(next, lightVariant);
    },
    [lightVariant, systemScheme, syncTargetIfNeeded]
  );

  const setLightVariant = useCallback(
    (next: LightThemeVariant) => {
      setLightVariantState(next);
      // 1-tap intuitive flow: if currently viewing dark, switch to light mode immediately
      const currentlyDark =
        preference === "dark" ||
        (preference === "system" && systemScheme === "dark");
      const nextPref: ThemePreference = currentlyDark ? "light" : preference;
      if (nextPref !== preference) {
        setPreferenceState(nextPref);
      }
      const target = computeRuntimeTarget(
        nextPref,
        next,
        nextPref === "system" ? systemScheme : null
      );
      syncTargetIfNeeded(target);
      persistThemeConfig(nextPref, next);
    },
    [preference, systemScheme, syncTargetIfNeeded]
  );

  const resolvedTheme = resolveThemeName(
    preference,
    lightVariant,
    effectiveSystemScheme
  );
  const activeThemeLabel = getThemeDisplayLabel(preference, resolvedTheme);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      lightVariant,
      resolvedTheme,
      activeThemeLabel,
      isDark: resolvedTheme === "dark",
      colors: getPalette(resolvedTheme),
      hydrated,
      setPreference,
      setLightVariant,
    }),
    [
      preference,
      lightVariant,
      resolvedTheme,
      activeThemeLabel,
      hydrated,
      setPreference,
      setLightVariant,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      preference: "light",
      lightVariant: "warm",
      resolvedTheme: "light",
      activeThemeLabel: "Meow Warm",
      isDark: false,
      colors: getPalette("light"),
      hydrated: true,
      setPreference: () => {},
      setLightVariant: () => {},
    };
  }
  return ctx;
}
