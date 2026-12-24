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
import {
  MeowSplashPeekingMascot,
  MeowSplashWordmark,
} from "@/components/MeowBrandWordmark";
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
  const catOpacity = useSharedValue(0);
  const catTranslateY = useSharedValue(12);
  const shortOpacity = useSharedValue(0);
  const shortScale = useSharedValue(0.9);
  const fullOpacity = useSharedValue(0);
  const fullScaleX = useSharedValue(0.86);
  const fullScaleY = useSharedValue(0.95);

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
      catOpacity.value = 1;
      catTranslateY.value = 0;
      shortOpacity.value = 0;
      fullOpacity.value = withTiming(1, { duration: 150 });
      fullScaleX.value = 1;
      fullScaleY.value = 1;
      overlayOpacity.value = withDelay(
        250,
        withTiming(0, { duration: 200 }, (done) => {
          if (done) runOnJS(handleComplete)();
        })
      );
      return;
    }

    // Phase 1 (0-400ms): Peeking mascot + cute cat "MonGone" wordmark fade/scale in
    catOpacity.value = withTiming(1, {
      duration: 360,
      easing: Easing.out(Easing.cubic),
    });
    catTranslateY.value = withTiming(0, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });
    shortOpacity.value = withTiming(1, {
      duration: 380,
      easing: Easing.out(Easing.cubic),
    });
    shortScale.value = withTiming(1, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });

    // Phase 2 (450-1000ms): Smooth morph/crossfade + extend "MonGone" -> "MoneyGone" + ribbon
    shortOpacity.value = withDelay(
      460,
      withTiming(0, {
        duration: 360,
        easing: Easing.inOut(Easing.cubic),
      })
    );
    shortScale.value = withDelay(
      450,
      withTiming(1.06, {
        duration: 420,
        easing: Easing.inOut(Easing.cubic),
      })
    );

    fullOpacity.value = withDelay(
      480,
      withTiming(1, {
        duration: 400,
        easing: Easing.out(Easing.cubic),
      })
    );
    fullScaleX.value = withDelay(
      460,
      withTiming(1, {
        duration: 500,
        easing: Easing.out(Easing.cubic),
      })
    );
    fullScaleY.value = withDelay(
      460,
      withTiming(1, {
        duration: 460,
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

  const catStyle = useAnimatedStyle(() => ({
    opacity: catOpacity.value,
    transform: [{ translateY: catTranslateY.value }],
  }));

  const shortStyle = useAnimatedStyle(() => ({
    opacity: shortOpacity.value,
    transform: [{ scale: shortScale.value }],
  }));

  const fullStyle = useAnimatedStyle(() => ({
    opacity: fullOpacity.value,
    transform: [{ scaleX: fullScaleX.value }, { scaleY: fullScaleY.value }],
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
      <Animated.View style={catStyle}>
        <MeowSplashPeekingMascot />
      </Animated.View>

      <View style={styles.logoStage}>
        <Animated.View style={[styles.logoLayer, shortStyle]}>
          <MeowSplashWordmark word="short" />
        </Animated.View>

        <Animated.View style={[styles.logoLayer, fullStyle]}>
          <MeowSplashWordmark word="full" showRibbon />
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
    height: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
