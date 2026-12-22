import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import * as FileSystem from "expo-file-system";
import { PanelUITheme } from "panelui-native";
import {
  getPalette,
  type ResolvedTheme,
  type ThemePalette,
  type ThemePreference,
} from "@/constants/theme";

const THEME_PREF_FILE = "mongone-theme.json";

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  colors: ThemePalette;
  hydrated: boolean;
  setPreference: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isValidPreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

function getPrefUri(): string | null {
  if (!FileSystem.documentDirectory) return null;
  return `${FileSystem.documentDirectory}${THEME_PREF_FILE}`;
}

function applyUniwindTheme(pref: ThemePreference): void {
  try {
    PanelUITheme.setTheme(pref);
  } catch {
    // No-op in environments where Uniwind runtime is mocked or not mounted yet
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("light");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSavedTheme() {
      const uri = getPrefUri();
      if (!uri) {
        applyUniwindTheme("light");
        if (active) setHydrated(true);
        return;
      }

      try {
        const info = await FileSystem.getInfoAsync(uri);
        if (info.exists && !info.isDirectory) {
          const raw = await FileSystem.readAsStringAsync(uri);
          const parsed = JSON.parse(raw) as { preference?: unknown };
          if (isValidPreference(parsed.preference)) {
            applyUniwindTheme(parsed.preference);
            if (active) setPreferenceState(parsed.preference);
          } else {
            applyUniwindTheme("light");
          }
        } else {
          applyUniwindTheme("light");
        }
      } catch {
        applyUniwindTheme("light");
      } finally {
        if (active) setHydrated(true);
      }
    }

    loadSavedTheme();
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    applyUniwindTheme(next);

    const uri = getPrefUri();
    if (!uri) return;
    FileSystem.writeAsStringAsync(uri, JSON.stringify({ preference: next })).catch(
      () => {}
    );
  }, []);

  const resolvedTheme: ResolvedTheme =
    preference === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : preference;

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      isDark: resolvedTheme === "dark",
      colors: getPalette(resolvedTheme),
      hydrated,
      setPreference,
    }),
    [preference, resolvedTheme, hydrated, setPreference]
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
      resolvedTheme: "light",
      isDark: false,
      colors: getPalette("light"),
      hydrated: true,
      setPreference: () => {},
    };
  }
  return ctx;
}
