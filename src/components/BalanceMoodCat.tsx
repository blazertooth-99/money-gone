import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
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
  /** Compact mode for tighter headers like Yearly Balance card */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Expressive reactive balance cat for Dashboard Monthly & Yearly cards:
 * - Minus (< 0): adorable crying cat (`cat_worried_flat`) with gentle sad-shiver
 *   and softly falling pastel-blue animated teardrops.
 * - Plus (> 0): cheerful smiling cat (`cat_cheerful_calico`) with happy bounce
 *   and twinkling pastel sparkles.
 * - Zero (=== 0): peaceful neutral cat (`cat_calm_white`).
 */
export function BalanceMoodCat({
  netBalance,
  size = 62,
  compact = false,
  style,
}: BalanceMoodCatProps) {
  const { isDark, resolvedTheme } = useAppTheme();
  const reducedMotion = useReducedMotion();

  const mood: "negative" | "positive" | "neutral" =
    netBalance < 0 ? "negative" : netBalance > 0 ? "positive" : "neutral";

  const tearProgress = useSharedValue(0);
  const sparkleScale = useSharedValue(0.85);
  const shiverAngle = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      tearProgress.value = 0.4;
      sparkleScale.value = 1;
      shiverAngle.value = 0;
      return;
    }

    if (mood === "negative") {
      tearProgress.value = 0;
      tearProgress.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1150, easing: Easing.in(Easing.quad) }),
          withDelay(280, withTiming(0, { duration: 1 }))
        ),
        -1,
        false
      );
      shiverAngle.value = withRepeat(
        withSequence(
          withTiming(-2.2, { duration: 420, easing: Easing.inOut(Easing.sin) }),
          withTiming(2.2, { duration: 420, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 360, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
    } else if (mood === "positive") {
      sparkleScale.value = withRepeat(
        withSequence(
          withTiming(1.18, { duration: 750, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.82, { duration: 750, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      );
      shiverAngle.value = 0;
    } else {
      tearProgress.value = 0;
      sparkleScale.value = 1;
      shiverAngle.value = 0;
    }
  }, [mood, reducedMotion, tearProgress, sparkleScale, shiverAngle]);

  const catTiltStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${shiverAngle.value}deg` }],
  }));

  const leftTearStyle = useAnimatedStyle(() => ({
    opacity:
      tearProgress.value < 0.15
        ? tearProgress.value / 0.15
        : tearProgress.value > 0.78
          ? (1 - tearProgress.value) / 0.22
          : 0.95,
    transform: [{ translateY: tearProgress.value * (compact ? 6 : 11) }],
  }));

  const rightTearStyle = useAnimatedStyle(() => {
    const delayed = Math.max(0, Math.min(1, (tearProgress.value - 0.22) / 0.78));
    return {
      opacity:
        delayed < 0.15
          ? delayed / 0.15
          : delayed > 0.78
            ? (1 - delayed) / 0.22
            : 0.95,
      transform: [{ translateY: delayed * (compact ? 5.5 : 10) }],
    };
  });

  const sparkleAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sparkleScale.value }],
    opacity: 0.75 + (sparkleScale.value - 0.82) * 0.6,
  }));

  const tearColor = isDark ? "#93C5FD" : "#6CB4EE";
  const tearHighlight = "#FFFFFF";
  const sparkleColor =
    resolvedTheme === "pink"
      ? "#F7A49E"
      : isDark
        ? "#ECC06A"
        : "#E09A43";

  const catName =
    mood === "negative"
      ? "cat_worried_flat"
      : mood === "positive"
        ? "cat_cheerful_calico"
        : "cat_calm_white";

  const tearW = compact ? 7 : 10;
  const tearH = compact ? 9 : 13;
  const starSize = compact ? 9 : 13;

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
      <Animated.View style={mood === "negative" ? catTiltStyle : undefined}>
        <CatSticker
          name={catName}
          size={size}
          animate={mood === "positive" ? "bob" : "none"}
          accessibilityLabel={
            mood === "negative"
              ? "Kucing menangis karena saldo minus"
              : mood === "positive"
                ? "Kucing ceria tersenyum karena saldo positif"
                : "Kucing tenang"
          }
        />
      </Animated.View>

      {/* Animated falling cute pastel teardrops when balance is negative */}
      {mood === "negative" ? (
        <>
          <Animated.View
            style={[
              {
                position: "absolute",
                left: compact ? 6 : 12,
                top: Math.round(size * 0.54),
              },
              leftTearStyle,
            ]}
          >
            <Svg width={tearW} height={tearH} viewBox="0 0 12 16">
              <Path
                d="M 6 1 C 6 1 11 7.2 11 10.6 C 11 13.4 8.8 15.2 6 15.2 C 3.2 15.2 1 13.4 1 10.6 C 1 7.2 6 1 6 1 Z"
                fill={tearColor}
                stroke={isDark ? "#FFF6E9" : "#3E3233"}
                strokeWidth={1.2}
              />
              <Path
                d="M 4.4 9.5 C 4.2 10.8 4.6 12 5.3 12.6"
                stroke={tearHighlight}
                strokeWidth={1.3}
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
          </Animated.View>
          <Animated.View
            style={[
              {
                position: "absolute",
                right: compact ? 7 : 13,
                top: Math.round(size * 0.52),
              },
              rightTearStyle,
            ]}
          >
            <Svg width={tearW * 0.9} height={tearH * 0.9} viewBox="0 0 12 16">
              <Path
                d="M 6 1 C 6 1 11 7.2 11 10.6 C 11 13.4 8.8 15.2 6 15.2 C 3.2 15.2 1 13.4 1 10.6 C 1 7.2 6 1 6 1 Z"
                fill={tearColor}
                stroke={isDark ? "#FFF6E9" : "#3E3233"}
                strokeWidth={1.2}
              />
              <Path
                d="M 4.4 9.5 C 4.2 10.8 4.6 12 5.3 12.6"
                stroke={tearHighlight}
                strokeWidth={1.3}
                strokeLinecap="round"
                fill="none"
              />
            </Svg>
          </Animated.View>
        </>
      ) : null}

      {/* Twinkling sparkles when balance is positive */}
      {mood === "positive" ? (
        <>
          <Animated.View
            style={[
              {
                position: "absolute",
                right: compact ? 0 : 2,
                top: compact ? 0 : 2,
              },
              sparkleAnimStyle,
            ]}
          >
            <Svg width={starSize} height={starSize} viewBox="0 0 16 16">
              <Path
                d="M 8 1 Q 9.5 6.5 15 8 Q 9.5 9.5 8 15 Q 6.5 9.5 1 8 Q 6.5 6.5 8 1 Z"
                fill={sparkleColor}
              />
            </Svg>
          </Animated.View>
          {!compact ? (
            <Animated.View
              style={[
                {
                  position: "absolute",
                  left: 3,
                  top: 6,
                },
                sparkleAnimStyle,
              ]}
            >
              <Svg width={9} height={9} viewBox="0 0 16 16">
                <Path
                  d="M 8 1 Q 9.5 6.5 15 8 Q 9.5 9.5 8 15 Q 6.5 9.5 1 8 Q 6.5 6.5 8 1 Z"
                  fill={resolvedTheme === "pink" ? "#948D71" : "#7CC49B"}
                />
              </Svg>
            </Animated.View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
