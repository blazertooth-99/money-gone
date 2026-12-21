import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { Tabs } from "expo-router";
import {
  LayoutDashboard,
  History,
  PlusCircle,
  Inbox,
  Settings,
} from "lucide-react-native";
import { getTransactionsByStatus } from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { COLORS } from "@/constants/theme";

export default function TabLayout() {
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
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.income,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, size }) => (
            <LayoutDashboard size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "Riwayat",
          tabBarIcon: ({ color, size }) => <History size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Catat",
          tabBarIcon: ({ color, size }) => (
            <PlusCircle size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="drafts"
        options={{
          title: "Draf",
          tabBarBadge: draftCount > 0 ? draftCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: COLORS.warning,
            color: COLORS.bg,
            fontSize: 10,
            fontWeight: "700",
          },
          tabBarIcon: ({ color, size }) => <Inbox size={size} color={color} />,
        }}
        listeners={{
          tabPress: () => syncDrafts(),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Pengaturan",
          tabBarIcon: ({ color, size }) => (
            <Settings size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
