import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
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
import { MeowSplashLogo } from "@/components/MeowBrandWordmark";
import { useAppTheme } from "@/theme/ThemeProvider";

interface AnimatedSplashOverlayProps {
  onFinish: () => void;
}

export function AnimatedSplashOverlay({ onFinish }: AnimatedSplashOverlayProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const finishedRef = useRef(false);
  const nativeHiddenRef = useRef(false);

  const overlayOpacity = useSharedValue(1);
  const shortOpacity = useSharedValue(0);
  const shortScale = useSharedValue(0.92);
  const fullOpacity = useSharedValue(0);
  const fullScale = useSharedValue(0.92);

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
    // Hard safety net: splash overlay can NEVER stay stuck or block interaction
    const safetyTimer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      handleComplete();
    }, 2200);

    if (reducedMotion) {
      shortOpacity.value = 0;
      fullOpacity.value = withTiming(1, { duration: 140 });
      fullScale.value = 1;
      overlayOpacity.value = withDelay(
        260,
        withTiming(0, { duration: 180 }, (done) => {
          if (done) runOnJS(handleComplete)();
        })
      );
      return () => clearTimeout(safetyTimer);
    }

    // Phase 1 (0-320ms): Crisp "MonGone" hand-drawn cat logo fades/scales in
    shortOpacity.value = withTiming(1, {
      duration: 300,
      easing: Easing.out(Easing.cubic),
    });
    shortScale.value = withTiming(1, {
      duration: 320,
      easing: Easing.out(Easing.cubic),
    });

    // Phase 2 (360-760ms): Smooth crossfade morph "MonGone" -> "MoneyGone · MEOW EDITION"
    shortOpacity.value = withDelay(
      360,
      withTiming(0, {
        duration: 280,
        easing: Easing.inOut(Easing.cubic),
      })
    );
    shortScale.value = withDelay(
      360,
      withTiming(1.05, {
        duration: 300,
        easing: Easing.inOut(Easing.cubic),
      })
    );

    fullOpacity.value = withDelay(
      380,
      withTiming(1, {
        duration: 340,
        easing: Easing.out(Easing.cubic),
      })
    );
    fullScale.value = withDelay(
      380,
      withTiming(1, {
        duration: 380,
        easing: Easing.out(Easing.cubic),
      })
    );

    // Phase 3 (1150-1450ms): Fast fade-out to Dashboard (snappy <= 1.45s launch)
    overlayOpacity.value = withDelay(
      1150,
      withTiming(
        0,
        {
          duration: 300,
          easing: Easing.in(Easing.cubic),
        },
        (done) => {
          if (done) runOnJS(handleComplete)();
        }
      )
    );

    return () => clearTimeout(safetyTimer);
  }, [reducedMotion]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const shortStyle = useAnimatedStyle(() => ({
    opacity: shortOpacity.value,
    transform: [{ scale: shortScale.value }],
  }));

  const fullStyle = useAnimatedStyle(() => ({
    opacity: fullOpacity.value,
    transform: [{ scale: fullScale.value }],
  }));

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents="none"
      style={[
        styles.overlay,
        { backgroundColor: colors.splashBg },
        containerStyle,
      ]}
      accessibilityLabel={BRAND.editionName}
    >
      <View style={styles.logoStage}>
        <Animated.View style={[styles.logoLayer, shortStyle]}>
          <MeowSplashLogo variant="short" />
        </Animated.View>

        <Animated.View style={[styles.logoLayer, fullStyle]}>
          <MeowSplashLogo variant="full" />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  logoStage: {
    width: 320,
    height: 150,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
