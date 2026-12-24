import type { CategoryTintKey } from "./catAssets";

export type ThemePreference = "light" | "dark" | "system";
export type LightThemeVariant = "warm" | "pink";
export type ResolvedTheme = "light" | "pink" | "dark";

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceSecondary: string;
  card: string;
  border: string;
  borderStrong: string;
  text: string;
  muted: string;
  primary: string;
  primaryText: string;
  accent: string;
  accentText: string;
  income: string;
  incomeSoft: string;
  expense: string;
  expenseSoft: string;
  warning: string;
  warningSoft: string;
  badgeWarmBg: string;
  badgeWarmText: string;
  badgeTealBg: string;
  badgeTealText: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabActivePill: string;
  tabInactive: string;
  splashBg: string;
  tints: Record<CategoryTintKey, string>;
}

export const BRAND = {
  shortName: "MonGone",
  fullName: "MoneyGone",
  editionName: "MonGone Meow",
  splashBgLight: "#FFF8EE",
  splashBgPink: "#FCEEED",
  splashBgDark: "#1B1615",
  splashBg: "#FFF8EE",
} as const;

export const LIGHT_THEME_OPTIONS: ReadonlyArray<{
  id: LightThemeVariant;
  name: string;
  subtitle: string;
  swatches: readonly [string, string, string];
}> = [
  {
    id: "warm",
    name: "Meow Warm",
    subtitle: "Krem & pastel hangat",
    swatches: ["#FFF8EE", "#FDEBD8", "#3E3233"],
  },
  {
    id: "pink",
    name: "Blushing Peonies",
    subtitle: "Petal pink & sage lembut",
    swatches: ["#FCEEED", "#F7C6C2", "#948D71"],
  },
];

// Meow Light — Warm Cream & Soft Pastel Ledger (inspired by cozy hand-drawn cat bookkeeper)
export const LIGHT_PALETTE: ThemePalette = {
  bg: "#FFF8EE",
  surface: "#FAF5EB",
  surfaceSecondary: "#F3EAD9",
  card: "#FFFFFF",
  border: "#EDE3D5",
  borderStrong: "#DFD1BD",
  text: "#3E3233",
  muted: "#7A6A69",
  primary: "#3E3233",
  primaryText: "#FFF8EE",
  accent: "#3D7A5A",
  accentText: "#FFFFFF",
  income: "#3D7A5A",
  incomeSoft: "#E1F2E4",
  expense: "#B84D42",
  expenseSoft: "#FDEBD8",
  warning: "#C98A2C",
  warningSoft: "#FDF3D0",
  badgeWarmBg: "#FDF3D0",
  badgeWarmText: "#8C5D18",
  badgeTealBg: "#E1F2E4",
  badgeTealText: "#2F6649",
  tabBarBg: "#FFFFFF",
  tabBarBorder: "#EDE3D5",
  tabActive: "#3E3233",
  tabActivePill: "#FDF3D0",
  tabInactive: "#8F7E7B",
  splashBg: "#FFF8EE",
  tints: {
    peach: "#FDEBD8",
    butter: "#FDF3D0",
    mint: "#E1F2E4",
    sky: "#E2EFF8",
    blush: "#F3E7F2",
  },
};

// Meow Dark — Warm Espresso / Cocoa Charcoal harmonized with die-cut pastel cat stickers
export const DARK_PALETTE: ThemePalette = {
  bg: "#1B1615",
  surface: "#251F1E",
  surfaceSecondary: "#302826",
  card: "#251F1E",
  border: "#3C322F",
  borderStrong: "#52443F",
  text: "#F7EFE5",
  muted: "#B8A89A",
  primary: "#F0C48B",
  primaryText: "#1B1615",
  accent: "#7CC49B",
  accentText: "#1B1615",
  income: "#7CC49B",
  incomeSoft: "#1F2D26",
  expense: "#E88274",
  expenseSoft: "#352721",
  warning: "#ECC06A",
  warningSoft: "#322B1E",
  badgeWarmBg: "#322B1E",
  badgeWarmText: "#ECC06A",
  badgeTealBg: "#1F2D26",
  badgeTealText: "#7CC49B",
  tabBarBg: "#251F1E",
  tabBarBorder: "#3C322F",
  tabActive: "#F7EFE5",
  tabActivePill: "#352B25",
  tabInactive: "#9B8A7E",
  splashBg: "#1B1615",
  tints: {
    peach: "#352721",
    butter: "#322B1E",
    mint: "#1F2D26",
    sky: "#1E2933",
    blush: "#312227",
  },
};

// Meow Pink — Blushing Peonies (#fceeed, #f7c6c2, #f7a49e, #d9d7c2, #948d71)
// WCAG AA contrast verified for tabular Rupiah values & calendar readability
export const PINK_PALETTE: ThemePalette = {
  bg: "#FCEEED",
  surface: "#ECEAD9",
  surfaceSecondary: "#D9D7C2",
  card: "#FFF9F8",
  border: "#EBD5D2",
  borderStrong: "#D9D7C2",
  text: "#3E3031",
  muted: "#6E6650",
  primary: "#463638",
  primaryText: "#FCEEED",
  accent: "#4E6B52",
  accentText: "#FFF9F8",
  income: "#4E6B52",
  incomeSoft: "#E4E2D0",
  expense: "#A8423D",
  expenseSoft: "#FADBD8",
  warning: "#9E7338",
  warningSoft: "#F5EBD8",
  badgeWarmBg: "#F7C6C2",
  badgeWarmText: "#5B2A29",
  badgeTealBg: "#D9D7C2",
  badgeTealText: "#425238",
  tabBarBg: "#FFF9F8",
  tabBarBorder: "#EBD5D2",
  tabActive: "#3E3031",
  tabActivePill: "#F7C6C2",
  tabInactive: "#948D71",
  splashBg: "#FCEEED",
  tints: {
    peach: "#F7C6C2",
    butter: "#EAE6D3",
    mint: "#D9D7C2",
    sky: "#EFE2E4",
    blush: "#FBD8D5",
  },
};

export const COLORS = LIGHT_PALETTE;

export function getPalette(scheme: ResolvedTheme): ThemePalette {
  if (scheme === "dark") return DARK_PALETTE;
  if (scheme === "pink") return PINK_PALETTE;
  return LIGHT_PALETTE;
}
