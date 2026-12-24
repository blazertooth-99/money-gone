import { useEffect } from "react";
import { Image, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import {
  CAT_ASSETS,
  type CatExpression,
  type CategoryTintKey,
} from "@/constants/catAssets";
import { useAppTheme } from "@/theme/ThemeProvider";

interface CatStickerProps {
  name: CatExpression;
  size?: number;
  /** Optional soft pastel pill/badge rendered behind the cat */
  badgeTint?: CategoryTintKey;
  /** Optional subtle UI-thread motion (respects reduced motion) */
  animate?: "none" | "bob" | "wobble";
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
}

/**
 * Renders a sliced hand-drawn cat expression with automatic Dark Mode
 * die-cut warm-cream sticker outline so dark-brown lines & whiskers never
 * sink into Deep Cocoa backgrounds.
 */
export function CatSticker({
  name,
  size = 40,
  badgeTint,
  animate = "none",
  style,
  imageStyle,
  accessibilityLabel,
}: CatStickerProps) {
  const { isDark, colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const source = isDark ? CAT_ASSETS[name].dark : CAT_ASSETS[name].light;

  const progress = useSharedValue(0);

  useEffect(() => {
    if (animate === "none" || reducedMotion) {
      progress.value = 0;
      return;
    }
    if (animate === "bob") {
      progress.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    } else if (animate === "wobble") {
      progress.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 260, easing: Easing.inOut(Easing.quad) }),
          withTiming(5, { duration: 520, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 260, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        false
      );
    }
  }, [animate, reducedMotion, progress]);

  const animStyle = useAnimatedStyle(() => {
    if (animate === "bob") {
      return { transform: [{ translateY: progress.value }] };
    }
    if (animate === "wobble") {
      return { transform: [{ rotate: `${progress.value}deg` }] };
    }
    return {};
  });

  const content = (
    <Image
      source={source}
      style={[{ width: size, height: size }, imageStyle]}
      resizeMode="contain"
      accessibilityLabel={accessibilityLabel}
    />
  );

  if (badgeTint) {
    const boxSize = Math.round(size * 1.28);
    return (
      <Animated.View
        style={[
          {
            width: boxSize,
            height: boxSize,
            borderRadius: Math.round(boxSize * 0.34),
            backgroundColor: colors.tints[badgeTint],
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
          },
          animStyle,
          style,
        ]}
      >
        {content}
      </Animated.View>
    );
  }

  if (animate === "none") {
    return (
      <View
        style={[{ alignItems: "center", justifyContent: "center" }, style]}
      >
        {content}
      </View>
    );
  }

  return (
    <Animated.View
      style={[
        { alignItems: "center", justifyContent: "center" },
        animStyle,
        style,
      ]}
    >
      {content}
    </Animated.View>
  );
}
