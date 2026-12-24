import { memo, useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { Image, type ImageStyle } from "expo-image";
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

export interface CatStickerProps {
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
 * Zero-overhead static cat sticker (no Reanimated worklets, no useReducedMotion
 * bridge subscriptions, hardware-cached via expo-image). Used for 95% of icons
 * across Tab Bar, FlashList rows, Quick Actions, and cards.
 */
const StaticCatSticker = memo(function StaticCatSticker({
  name,
  size = 40,
  badgeTint,
  style,
  imageStyle,
  accessibilityLabel,
}: Omit<CatStickerProps, "animate">) {
  const { isDark, colors } = useAppTheme();
  const source = isDark ? CAT_ASSETS[name].dark : CAT_ASSETS[name].light;

  const content = (
    <Image
      source={source}
      style={[{ width: size, height: size }, imageStyle]}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={0}
      accessibilityLabel={accessibilityLabel}
    />
  );

  if (badgeTint) {
    const boxSize = Math.round(size * 1.28);
    return (
      <View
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
          style,
        ]}
      >
        {content}
      </View>
    );
  }

  return (
    <View style={[{ alignItems: "center", justifyContent: "center" }, style]}>
      {content}
    </View>
  );
});

/** Animated variant — ONLY mounted when animate !== "none" */
const AnimatedCatSticker = memo(function AnimatedCatSticker({
  name,
  size = 40,
  badgeTint,
  animate,
  style,
  imageStyle,
  accessibilityLabel,
}: Omit<CatStickerProps, "animate"> & { animate: "bob" | "wobble" }) {
  const { isDark, colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const source = isDark ? CAT_ASSETS[name].dark : CAT_ASSETS[name].light;
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 0;
      return;
    }
    if (animate === "bob") {
      progress.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 1000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    } else {
      progress.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 280, easing: Easing.inOut(Easing.quad) }),
          withTiming(5, { duration: 560, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 280, easing: Easing.inOut(Easing.quad) })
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
    return { transform: [{ rotate: `${progress.value}deg` }] };
  });

  const content = (
    <Image
      source={source}
      style={[{ width: size, height: size }, imageStyle]}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={0}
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
});

/**
 * Renders a sliced hand-drawn cat expression with automatic Dark Mode
 * die-cut warm-cream sticker outline. Static instances incur zero Reanimated overhead.
 */
export const CatSticker = memo(function CatSticker(props: CatStickerProps) {
  if (!props.animate || props.animate === "none") {
    return (
      <StaticCatSticker
        name={props.name}
        size={props.size}
        badgeTint={props.badgeTint}
        style={props.style}
        imageStyle={props.imageStyle}
        accessibilityLabel={props.accessibilityLabel}
      />
    );
  }
  return (
    <AnimatedCatSticker
      name={props.name}
      size={props.size}
      badgeTint={props.badgeTint}
      animate={props.animate}
      style={props.style}
      imageStyle={props.imageStyle}
      accessibilityLabel={props.accessibilityLabel}
    />
  );
});
