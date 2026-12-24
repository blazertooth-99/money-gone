import { memo, useCallback, useEffect, useState } from "react";
import { AppState, Platform, Text, View } from "react-native";
import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatedPressable } from "panelui-native";
import { getTransactionsByStatus } from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import type { CatExpression } from "@/constants/catAssets";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";

interface TabVisualSpec {
  label: string;
  activeCat: CatExpression;
  inactiveCat: CatExpression;
  accent?: boolean;
}

const TAB_SPECS: Record<string, TabVisualSpec> = {
  index: {
    label: "Dashboard",
    activeCat: "cat_wink_calico",
    inactiveCat: "cat_calm_white",
  },
  history: {
    label: "Riwayat",
    activeCat: "cat_cheerful_calico",
    inactiveCat: "cat_peeking_grey",
  },
  add: {
    label: "Catat",
    activeCat: "cat_sparkle_white",
    inactiveCat: "cat_wink_white",
    accent: true,
  },
  analytics: {
    label: "Grafik",
    activeCat: "cat_starry_yellow",
    inactiveCat: "cat_thinking_orange",
  },
  settings: {
    label: "Atur",
    activeCat: "cat_blush_yellow",
    inactiveCat: "cat_sleepy_orange",
  },
};

const FloatingMeowTabBar = memo(function FloatingMeowTabBar({
  state,
  navigation,
  draftCount,
  onSyncDrafts,
}: BottomTabBarProps & { draftCount: number; onSyncDrafts: () => void }) {
  const { colors, isDark, resolvedTheme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomMargin = Math.max(insets.bottom, Platform.OS === "ios" ? 14 : 10);

  return (
    <View
      pointerEvents="box-none"
      style={{
        backgroundColor: colors.bg,
        paddingHorizontal: 12,
        paddingTop: 4,
        paddingBottom: bottomMargin,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: colors.tabBarBg,
          borderRadius: 28,
          borderWidth: 1,
          borderColor: colors.tabBarBorder,
          paddingHorizontal: 6,
          paddingVertical: 6,
          shadowColor: isDark
            ? "#000000"
            : resolvedTheme === "pink"
              ? "#948D71"
              : "#6B523E",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.28 : 0.08,
          shadowRadius: 12,
          elevation: 4,
        }}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const spec = TAB_SPECS[route.name] ?? {
            label: route.name,
            activeCat: "cat_wink_calico" as CatExpression,
            inactiveCat: "cat_calm_white" as CatExpression,
          };
          const showBadge = route.name === "settings" && draftCount > 0;

          const onPress = () => {
            if (route.name === "settings") {
              onSyncDrafts();
            }
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const pillBg = isFocused
            ? spec.accent
              ? colors.tints.peach
              : colors.tabActivePill
            : "transparent";

          return (
            <AnimatedPressable
              key={route.key}
              pressScale={0.93}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={spec.label}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: 5,
                paddingHorizontal: 2,
                borderRadius: 22,
                backgroundColor: pillBg,
              }}
            >
              <View style={{ position: "relative" }}>
                <CatSticker
                  name={isFocused ? spec.activeCat : spec.inactiveCat}
                  size={isFocused ? 27 : 23}
                  imageStyle={{ opacity: isFocused ? 1 : 0.72 }}
                />
                {showBadge ? (
                  <View
                    style={{
                      position: "absolute",
                      top: -3,
                      right: -8,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 8,
                      paddingHorizontal: 3,
                      backgroundColor: colors.expense,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: colors.accentText,
                        fontSize: 9,
                        fontWeight: "800",
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {draftCount > 99 ? "99+" : draftCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={{
                  marginTop: 2,
                  fontSize: 10,
                  fontWeight: isFocused ? "800" : "600",
                  color: isFocused ? colors.tabActive : colors.tabInactive,
                  letterSpacing: 0.1,
                }}
              >
                {spec.label}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
});

export default function TabLayout() {
  const { colors } = useAppTheme();
  const [draftCount, setDraftCount] = useState(0);

  const syncDrafts = useCallback(() => {
    try {
      ingestPendingNotifications();
      const drafts = getTransactionsByStatus("DRAFT", 200);
      setDraftCount(drafts.length);
    } catch {
      // Keep UI responsive even if DB or native module is not ready
    }
  }, []);

  useEffect(() => {
    syncDrafts();
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        syncDrafts();
      }
    });
    return () => subscription.remove();
  }, [syncDrafts]);

  const renderTabBar = useCallback(
    (props: BottomTabBarProps) => (
      <FloatingMeowTabBar
        {...props}
        draftCount={draftCount}
        onSyncDrafts={syncDrafts}
      />
    ),
    [draftCount, syncDrafts]
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "shift",
        sceneStyle: { backgroundColor: colors.bg },
      }}
      tabBar={renderTabBar}
    >
      <Tabs.Screen name="index" options={{ title: "Dashboard" }} />
      <Tabs.Screen name="history" options={{ title: "Riwayat" }} />
      <Tabs.Screen name="add" options={{ title: "Catat" }} />
      <Tabs.Screen name="analytics" options={{ title: "Grafik" }} />
      <Tabs.Screen name="settings" options={{ title: "Pengaturan" }} />
    </Tabs>
  );
}
