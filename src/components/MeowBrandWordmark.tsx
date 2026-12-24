import { memo } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { useAppTheme } from "@/theme/ThemeProvider";

const HEADER_LOGO_LIGHT = require("../../assets/meow-header-logo-light.png");
const HEADER_LOGO_DARK = require("../../assets/meow-header-logo-dark.png");
const SPLASH_LOGO_LIGHT = require("../../assets/meow-splash-logo-light.png");
const SPLASH_LOGO_DARK = require("../../assets/meow-splash-logo-dark.png");

interface MeowHeaderLogoProps {
  /** Compact height in dp for Dashboard top-left header */
  height?: number;
}

/**
 * Crisp hand-drawn cat "MonGone" header logo (480x111 transparent PNG +
 * warm-cream die-cut sticker variant for Dark Mode). Hardware-cached via expo-image.
 */
export const MeowHeaderLogo = memo(function MeowHeaderLogo({
  height = 32,
}: MeowHeaderLogoProps) {
  const { isDark } = useAppTheme();
  const width = Math.round(height * (480 / 111));

  return (
    <View
      style={{ width, height, justifyContent: "center" }}
      accessibilityRole="header"
      accessibilityLabel="MonGone Meow Edition"
    >
      <Image
        source={isDark ? HEADER_LOGO_DARK : HEADER_LOGO_LIGHT}
        style={{ width, height }}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={0}
      />
    </View>
  );
});

interface MeowSplashLogoProps {
  /** "short" renders compact MonGone, "full" renders MoneyGone + peeking cat + MEOW EDITION ribbon */
  variant: "short" | "full";
}

/**
 * Studio-grade hand-drawn cat splash lettering rendered via native GPU-cached
 * PNG assets (eliminates Android Fabric react-native-svg TSpan alignment bugs
 * and cuts splash render cost by ~10x).
 */
export const MeowSplashLogo = memo(function MeowSplashLogo({
  variant,
}: MeowSplashLogoProps) {
  const { isDark } = useAppTheme();

  if (variant === "short") {
    return (
      <Image
        source={isDark ? HEADER_LOGO_DARK : HEADER_LOGO_LIGHT}
        style={{ width: 248, height: 58 }}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={0}
        accessibilityLabel="MonGone"
      />
    );
  }

  return (
    <Image
      source={isDark ? SPLASH_LOGO_DARK : SPLASH_LOGO_LIGHT}
      style={{ width: 316, height: 132 }}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={0}
      accessibilityLabel="MoneyGone Meow Edition"
    />
  );
});
