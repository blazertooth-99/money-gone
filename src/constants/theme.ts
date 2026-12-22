export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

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
  tabInactive: string;
  splashBg: string;
}

export const BRAND = {
  shortName: "MonGone",
  fullName: "MoneyGone",
  splashBgLight: "#F7F3E9",
  splashBgDark: "#0B0F19",
  splashBg: "#F7F3E9",
} as const;

export const LIGHT_PALETTE: ThemePalette = {
  bg: "#F7F3E9",
  surface: "#F3ECE0",
  surfaceSecondary: "#ECE3D2",
  card: "#FCF9F2",
  border: "#E4DAC8",
  borderStrong: "#D2C4AB",
  text: "#182230",
  muted: "#6E6A61",
  primary: "#182230",
  primaryText: "#FCF9F2",
  accent: "#2A7F62",
  accentText: "#FCF9F2",
  income: "#2A7F62",
  incomeSoft: "#DCEEE4",
  expense: "#C94A38",
  expenseSoft: "#F6DFD6",
  warning: "#C28228",
  warningSoft: "#F5EBD6",
  badgeWarmBg: "#F3E7CC",
  badgeWarmText: "#8A652A",
  badgeTealBg: "#DCEEE4",
  badgeTealText: "#2A7F62",
  tabBarBg: "#FCF9F2",
  tabBarBorder: "#E4DAC8",
  tabActive: "#182230",
  tabInactive: "#8A8378",
  splashBg: "#F7F3E9",
};

// Figma Palette 1 (Fintech Minimalist — Dark Mode) harmonized with MonGone vintage navy & teal lettering
export const DARK_PALETTE: ThemePalette = {
  bg: "#0B0F19",
  surface: "#131B2E",
  surfaceSecondary: "#1A243B",
  card: "#131B2E",
  border: "#1E293B",
  borderStrong: "#2B3B56",
  text: "#F1F5F9",
  muted: "#94A3B8",
  primary: "#2DD4BF",
  primaryText: "#0B0F19",
  accent: "#2DD4BF",
  accentText: "#0B0F19",
  income: "#34D399",
  incomeSoft: "rgba(52, 211, 153, 0.14)",
  expense: "#FB7185",
  expenseSoft: "rgba(251, 113, 133, 0.14)",
  warning: "#FB923C",
  warningSoft: "rgba(251, 146, 60, 0.14)",
  badgeWarmBg: "rgba(251, 146, 60, 0.16)",
  badgeWarmText: "#FDBA74",
  badgeTealBg: "rgba(45, 212, 191, 0.16)",
  badgeTealText: "#5EEAD4",
  tabBarBg: "#131B2E",
  tabBarBorder: "#1E293B",
  tabActive: "#2DD4BF",
  tabInactive: "#94A3B8",
  splashBg: "#0B0F19",
};

// Kept for backward compatibility
export const COLORS = LIGHT_PALETTE;

export function getPalette(scheme: ResolvedTheme): ThemePalette {
  return scheme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
}
