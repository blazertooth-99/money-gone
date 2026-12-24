import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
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

function applyRuntimeTheme(
  preference: ThemePreference,
  lightVariant: LightThemeVariant,
  systemScheme: "light" | "dark" | null | undefined
): void {
  try {
    if (preference === "dark") {
      PanelUITheme.setTheme("dark");
      return;
    }

    if (preference === "light") {
      if (lightVariant === "pink") {
        Uniwind.setTheme("pink");
        if (Platform.OS !== "web") {
          Appearance.setColorScheme("light");
        }
      } else {
        PanelUITheme.setTheme("light");
      }
      return;
    }

    // preference === "system"
    if (lightVariant === "pink") {
      // Keep OS appearance adaptive so systemScheme continues receiving device updates
      Uniwind.setTheme(systemScheme === "dark" ? "dark" : "pink");
    } else {
      PanelUITheme.setTheme("system");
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
    if (resolvedTheme === "pink") return "Sistem · Peonies";
    return "Sistem · Warm";
  }
  if (resolvedTheme === "dark") return "Meow Cocoa";
  if (resolvedTheme === "pink") return "Blushing Peonies";
  return "Meow Warm";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("light");
  const [lightVariant, setLightVariantState] =
    useState<LightThemeVariant>("warm");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSavedTheme() {
      const uri = getPrefUri();
      if (!uri) {
        applyRuntimeTheme("light", "warm", systemScheme);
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

          applyRuntimeTheme(nextPref, nextVariant, systemScheme);
          if (active) {
            setPreferenceState(nextPref);
            setLightVariantState(nextVariant);
          }
        } else {
          applyRuntimeTheme("light", "warm", systemScheme);
        }
      } catch {
        applyRuntimeTheme("light", "warm", systemScheme);
      } finally {
        if (active) setHydrated(true);
      }
    }

    loadSavedTheme();
    return () => {
      active = false;
    };
  }, []);

  // Keep Uniwind theme synced when device OS color scheme changes under "system" + "pink"
  useEffect(() => {
    if (!hydrated) return;
    applyRuntimeTheme(preference, lightVariant, systemScheme);
  }, [hydrated, preference, lightVariant, systemScheme]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      applyRuntimeTheme(next, lightVariant, systemScheme);
      persistThemeConfig(next, lightVariant);
    },
    [lightVariant, systemScheme]
  );

  const setLightVariant = useCallback(
    (next: LightThemeVariant) => {
      setLightVariantState(next);
      // 1-tap intuitive flow: if currently viewing dark (dark or system-in-dark),
      // switch to light mode immediately so the chosen light palette previews right away.
      const currentlyDark =
        preference === "dark" ||
        (preference === "system" && systemScheme === "dark");
      const nextPref: ThemePreference = currentlyDark ? "light" : preference;
      if (nextPref !== preference) {
        setPreferenceState(nextPref);
      }
      applyRuntimeTheme(nextPref, next, systemScheme);
      persistThemeConfig(nextPref, next);
    },
    [preference, systemScheme]
  );

  const resolvedTheme = resolveThemeName(preference, lightVariant, systemScheme);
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
