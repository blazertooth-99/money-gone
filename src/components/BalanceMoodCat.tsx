import { memo, useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";

interface BalanceMoodCatProps {
  /** Net balance amount: < 0 crying cat, > 0 joyful smiling cat, === 0 calm cat */
  netBalance: number;
  size?: number;
  /** Compact mode renders crisp static teardrops/sparkles with zero animation loop overhead */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

function TeardropSvg({
  width,
  height,
  fill,
  stroke,
}: {
  width: number;
  height: number;
  fill: string;
  stroke: string;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 12 16">
      <Path
        d="M 6 1 C 6 1 11 7.2 11 10.6 C 11 13.4 8.8 15.2 6 15.2 C 3.2 15.2 1 13.4 1 10.6 C 1 7.2 6 1 6 1 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={1.2}
      />
      <Path
        d="M 4.4 9.5 C 4.2 10.8 4.6 12 5.3 12.6"
        stroke="#FFFFFF"
        strokeWidth={1.3}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function SparkleSvg({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path
        d="M 8 1 Q 9.5 6.5 15 8 Q 9.5 9.5 8 15 Q 6.5 9.5 1 8 Q 6.5 6.5 8 1 Z"
        fill={color}
      />
    </Svg>
  );
}

/**
 * Animated version used ONLY on the hero Monthly Balance card:
 * Single lightweight shared value (zero nested loops).
 */
const AnimatedHeroMoodCat = memo(function AnimatedHeroMoodCat({
  mood,
  size,
  tearColor,
  tearStroke,
  sparkleColor,
  secondarySparkleColor,
  style,
}: {
  mood: "negative" | "positive";
  size: number;
  tearColor: string;
  tearStroke: string;
  sparkleColor: string;
  secondarySparkleColor: string;
  style?: StyleProp<ViewStyle>;
}) {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 0.5;
      return;
    }
    pulse.value = 0;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [mood, reducedMotion, pulse]);

  const motionStyle = useAnimatedStyle(() => {
    if (mood === "negative") {
      return {
        transform: [{ translateY: pulse.value * 5 }],
        opacity: 0.55 + pulse.value * 0.45,
      };
    }
    return {
      transform: [{ scale: 0.85 + pulse.value * 0.25 }],
      opacity: 0.72 + pulse.value * 0.28,
    };
  });

  const catName =
    mood === "negative" ? "cat_worried_flat" : "cat_cheerful_calico";

  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: size + 16,
          height: size + 10,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <CatSticker
        name={catName}
        size={size}
        accessibilityLabel={
          mood === "negative"
            ? "Kucing menangis karena saldo minus"
            : "Kucing ceria tersenyum karena saldo positif"
        }
      />

      {mood === "negative" ? (
        <>
          <Animated.View
            style={[
              {
                position: "absolute",
                left: 12,
                top: Math.round(size * 0.54),
              },
              motionStyle,
            ]}
          >
            <TeardropSvg
              width={10}
              height={13}
              fill={tearColor}
              stroke={tearStroke}
            />
          </Animated.View>
          <Animated.View
            style={[
              {
                position: "absolute",
                right: 13,
                top: Math.round(size * 0.52),
              },
              motionStyle,
            ]}
          >
            <TeardropSvg
              width={9}
              height={12}
              fill={tearColor}
              stroke={tearStroke}
            />
          </Animated.View>
        </>
      ) : (
        <>
          <Animated.View
            style={[
              { position: "absolute", right: 2, top: 2 },
              motionStyle,
            ]}
          >
            <SparkleSvg size={13} color={sparkleColor} />
          </Animated.View>
          <Animated.View
            style={[
              { position: "absolute", left: 3, top: 6 },
              motionStyle,
            ]}
          >
            <SparkleSvg size={9} color={secondarySparkleColor} />
          </Animated.View>
        </>
      )}
    </View>
  );
});

/**
 * Expressive reactive balance cat for Dashboard Monthly & Yearly cards + Grafik:
 * - Minus (< 0): crying cat (`cat_worried_flat`) with cute pastel teardrops.
 * - Plus (> 0): cheerful smiling cat (`cat_cheerful_calico`) with sparkles.
 * - Zero (=== 0): calm neutral cat (`cat_calm_white`).
 */
export const BalanceMoodCat = memo(function BalanceMoodCat({
  netBalance,
  size = 62,
  compact = false,
  style,
}: BalanceMoodCatProps) {
  const { isDark, resolvedTheme } = useAppTheme();

  const mood: "negative" | "positive" | "neutral" =
    netBalance < 0 ? "negative" : netBalance > 0 ? "positive" : "neutral";

  const tearColor = isDark ? "#93C5FD" : "#6CB4EE";
  const tearStroke = isDark ? "#FFF6E9" : "#3E3233";
  const sparkleColor =
    resolvedTheme === "pink"
      ? "#F7A49E"
      : isDark
        ? "#ECC06A"
        : "#E09A43";
  const secondarySparkleColor =
    resolvedTheme === "pink" ? "#948D71" : "#7CC49B";

  if (!compact && mood !== "neutral") {
    return (
      <AnimatedHeroMoodCat
        mood={mood}
        size={size}
        tearColor={tearColor}
        tearStroke={tearStroke}
        sparkleColor={sparkleColor}
        secondarySparkleColor={secondarySparkleColor}
        style={style}
      />
    );
  }

  const catName =
    mood === "negative"
      ? "cat_worried_flat"
      : mood === "positive"
        ? "cat_cheerful_calico"
        : "cat_calm_white";

  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: size + (compact ? 8 : 16),
          height: size + (compact ? 4 : 10),
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <CatSticker
        name={catName}
        size={size}
        accessibilityLabel={
          mood === "negative"
            ? "Kucing menangis karena saldo minus"
            : mood === "positive"
              ? "Kucing ceria tersenyum karena saldo positif"
              : "Kucing tenang"
        }
      />

      {mood === "negative" ? (
        <>
          <View
            style={{
              position: "absolute",
              left: 5,
              top: Math.round(size * 0.56),
            }}
          >
            <TeardropSvg
              width={7}
              height={9}
              fill={tearColor}
              stroke={tearStroke}
            />
          </View>
          <View
            style={{
              position: "absolute",
              right: 5,
              top: Math.round(size * 0.54),
            }}
          >
            <TeardropSvg
              width={6.5}
              height={8.5}
              fill={tearColor}
              stroke={tearStroke}
            />
          </View>
        </>
      ) : null}

      {mood === "positive" ? (
        <View style={{ position: "absolute", right: 0, top: 0 }}>
          <SparkleSvg size={9} color={sparkleColor} />
        </View>
      ) : null}
    </View>
  );
});
