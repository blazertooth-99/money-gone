import { useEffect, useRef } from "react";
import { View, Text, StyleSheet } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { BRAND } from "@/constants/theme";

interface AnimatedSplashOverlayProps {
  onFinish: () => void;
}

const TOTAL_EY_WIDTH = 44;

export function AnimatedSplashOverlay({ onFinish }: AnimatedSplashOverlayProps) {
  const reducedMotion = useReducedMotion();
  const finishedRef = useRef(false);
  const nativeHiddenRef = useRef(false);

  const overlayOpacity = useSharedValue(1);
  const wordOpacity = useSharedValue(0);
  const wordScale = useSharedValue(0.92);
  const eyWidth = useSharedValue(0);
  const eyOpacity = useSharedValue(0);
  const eyTranslateY = useSharedValue(4);
  const accentScaleX = useSharedValue(0);

  const handleComplete = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish();
  };

  const handleLayout = () => {
    if (nativeHiddenRef.current) return;
    nativeHiddenRef.current = true;
    SplashScreen.hideAsync().catch(() => {});
  };

  useEffect(() => {
    if (reducedMotion) {
      wordOpacity.value = withTiming(1, { duration: 150 });
      wordScale.value = 1;
      eyWidth.value = TOTAL_EY_WIDTH;
      eyOpacity.value = 1;
      eyTranslateY.value = 0;
      accentScaleX.value = 1;
      overlayOpacity.value = withDelay(
        250,
        withTiming(0, { duration: 200 }, (done) => {
          if (done) runOnJS(handleComplete)();
        })
      );
      return;
    }

    // Phase 1 (0-400ms): Fade + scale in "MonGone"
    wordOpacity.value = withTiming(1, {
      duration: 380,
      easing: Easing.out(Easing.cubic),
    });
    wordScale.value = withTiming(1, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });

    // Phase 2 (450-1000ms): Morph/extend "MonGone" -> "MoneyGone"
    eyWidth.value = withDelay(
      450,
      withTiming(TOTAL_EY_WIDTH, {
        duration: 520,
        easing: Easing.inOut(Easing.cubic),
      })
    );
    eyOpacity.value = withDelay(
      520,
      withTiming(1, {
        duration: 360,
        easing: Easing.out(Easing.quad),
      })
    );
    eyTranslateY.value = withDelay(
      480,
      withTiming(0, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      })
    );
    accentScaleX.value = withDelay(
      620,
      withTiming(1, {
        duration: 380,
        easing: Easing.out(Easing.cubic),
      })
    );

    // Phase 3 (1450-1850ms): Fade-out overlay to Dashboard (total <= 1.85s)
    overlayOpacity.value = withDelay(
      1450,
      withTiming(
        0,
        {
          duration: 400,
          easing: Easing.in(Easing.cubic),
        },
        (done) => {
          if (done) runOnJS(handleComplete)();
        }
      )
    );
  }, [reducedMotion]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value,
    transform: [{ scale: wordScale.value }],
  }));

  const eyStyle = useAnimatedStyle(() => ({
    width: eyWidth.value,
    opacity: eyOpacity.value,
    transform: [{ translateY: eyTranslateY.value }],
  }));

  const accentStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: accentScaleX.value }],
  }));

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents="none"
      style={[styles.overlay, containerStyle]}
      accessibilityLabel={BRAND.fullName}
    >
      <Animated.View style={[styles.wordmarkContainer, wordmarkStyle]}>
        <View style={styles.wordRow}>
          <Text style={styles.wordPrimary}>Mon</Text>
          <Animated.View style={[styles.eyContainer, eyStyle]}>
            <Text style={styles.wordAccent} numberOfLines={1}>
              ey
            </Text>
          </Animated.View>
          <Text style={styles.wordPrimary}>Gone</Text>
        </View>
        <Animated.View style={[styles.accentBar, accentStyle]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BRAND.splashBg,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  wordmarkContainer: {
    alignItems: "center",
  },
  wordRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  wordPrimary: {
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1,
    color: "#F8FAFC",
  },
  eyContainer: {
    overflow: "hidden",
    alignItems: "center",
  },
  wordAccent: {
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1,
    color: "#10B981",
  },
  accentBar: {
    marginTop: 10,
    height: 3,
    width: 72,
    borderRadius: 999,
    backgroundColor: "#10B981",
  },
});
