import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

export interface PendingNotification {
  packageName: string;
  title: string;
  text: string;
  postedAt: number;
  rawHash: string;
}

interface NativeNotificationListenerModule {
  isPermissionGranted(): boolean;
  isBatteryOptimizationIgnored(): boolean;
  openNotificationSettings(): boolean;
  openBatteryOptimizationSettings(): boolean;
  getPendingNotifications(): PendingNotification[];
  getLastCapturedAt(): number;
}

const nativeModule =
  Platform.OS === "android"
    ? requireOptionalNativeModule<NativeNotificationListenerModule>(
        "NotificationListener"
      )
    : null;

export function isPermissionGranted(): boolean {
  if (!nativeModule) return false;
  try {
    return nativeModule.isPermissionGranted();
  } catch {
    return false;
  }
}

export function isBatteryOptimizationIgnored(): boolean {
  if (!nativeModule) return false;
  try {
    return nativeModule.isBatteryOptimizationIgnored();
  } catch {
    return false;
  }
}

export function openNotificationSettings(): boolean {
  if (!nativeModule) return false;
  try {
    return nativeModule.openNotificationSettings();
  } catch {
    return false;
  }
}

export function openBatteryOptimizationSettings(): boolean {
  if (!nativeModule) return false;
  try {
    return nativeModule.openBatteryOptimizationSettings();
  } catch {
    return false;
  }
}

export function getPendingNotifications(): PendingNotification[] {
  if (!nativeModule) return [];
  try {
    return nativeModule.getPendingNotifications();
  } catch {
    return [];
  }
}

export function getLastCapturedAt(): number {
  if (!nativeModule) return 0;
  try {
    return nativeModule.getLastCapturedAt();
  } catch {
    return 0;
  }
}
