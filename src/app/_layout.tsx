import "../global.css";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ShareIntentProvider, useShareIntentContext } from "expo-share-intent";
import { AnimatedSplashOverlay } from "@/components/AnimatedSplashOverlay";
import { BRAND } from "@/constants/theme";
import { initDatabase } from "@/db";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { isReady, hasShareIntent } = useShareIntentContext();
  const [splashDone, setSplashDone] = useState(false);

  // Ensure tables & default categories exist before any child tab screen queries SQLite
  useMemo(() => {
    try {
      initDatabase();
    } catch {
      // DB init errors handled gracefully by screens
    }
  }, []);

  useEffect(() => {
    if (!hasShareIntent) return;
    setSplashDone(true);
    SplashScreen.hideAsync().catch(() => {});
    router.replace("/quick-confirm");
  }, [hasShareIntent]);

  useEffect(() => {
    if (isReady || hasShareIntent) return;
    const fallbackTimer = setTimeout(() => {
      setSplashDone(true);
      SplashScreen.hideAsync().catch(() => {});
    }, 1500);
    return () => clearTimeout(fallbackTimer);
  }, [isReady, hasShareIntent]);

  const shouldMountSplash = isReady && !hasShareIntent && !splashDone;

  return (
    <View style={{ flex: 1, backgroundColor: BRAND.splashBg }}>
      <StatusBar style="light" backgroundColor={BRAND.splashBg} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: BRAND.splashBg },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="quick-confirm"
          options={{
            presentation: "modal",
            animation: "slide_from_bottom",
          }}
        />
      </Stack>
      {shouldMountSplash ? (
        <AnimatedSplashOverlay onFinish={() => setSplashDone(true)} />
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: BRAND.splashBg }}>
      <SafeAreaProvider>
        <ShareIntentProvider
          options={{
            debug: false,
            resetOnBackground: true,
          }}
        >
          <RootNavigator />
        </ShareIntentProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
