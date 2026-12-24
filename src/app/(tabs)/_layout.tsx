import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { Tabs } from "expo-router";
import {
  BarChart3,
  History,
  LayoutGrid,
  Settings,
  SquarePen,
} from "lucide-react-native";
import { getTransactionsByStatus } from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { useAppTheme } from "@/theme/ThemeProvider";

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

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "shift",
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: Platform.OS === "ios" ? 82 : 64,
          paddingBottom: Platform.OS === "ios" ? 22 : 8,
          paddingTop: 8,
          elevation: 0,
        },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, focused }) => (
            <LayoutGrid
              size={21}
              color={color}
              strokeWidth={focused ? 2.2 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "Riwayat",
          tabBarIcon: ({ color, focused }) => (
            <History
              size={21}
              color={color}
              strokeWidth={focused ? 2.2 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Catat",
          tabBarIcon: ({ color, focused }) => (
            <SquarePen
              size={21}
              color={color}
              strokeWidth={focused ? 2.2 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: "Grafik",
          tabBarIcon: ({ color, focused }) => (
            <BarChart3
              size={21}
              color={color}
              strokeWidth={focused ? 2.2 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Pengaturan",
          tabBarBadge: draftCount > 0 ? draftCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.warning,
            color: colors.primaryText,
            fontSize: 10,
            fontWeight: "700",
          },
          tabBarIcon: ({ color, focused }) => (
            <Settings
              size={21}
              color={color}
              strokeWidth={focused ? 2.2 : 1.75}
            />
          ),
        }}
        listeners={{
          tabPress: () => syncDrafts(),
        }}
      />
    </Tabs>
  );
}
