import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Alert,
  AppState,
  ActivityIndicator,
  Modal,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import type { User } from "@react-native-google-signin/google-signin";
import {
  Bell,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  FileSpreadsheet,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Table,
  Trash2,
} from "lucide-react-native";
import {
  getLastCapturedAt,
  isPermissionGranted,
  openBatteryOptimizationSettings,
  openNotificationSettings,
} from "../../../modules/notification-listener";
import { getLatestSyncLog } from "@/db";
import {
  getReceiptsOlderThanStats,
  purgeReceiptsOlderThan,
  type PurgeStats,
} from "@/services/receiptStorage";
import {
  GoogleAuthExpiredError,
  getCurrentGoogleUser,
  signInWithGoogle,
  signOutGoogle,
} from "@/services/googleAuth";
import { backupToGoogleDrive } from "@/services/driveBackup";
import {
  exportPeriodToGoogleSheets,
  exportPeriodToXlsx,
} from "@/services/exportEngine";
import {
  formatBytes,
  formatEpochTime,
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

type ExportMode = "monthly" | "yearly";

export default function SettingsScreen() {
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [lastCaptured, setLastCaptured] = useState(0);
  const [oldStats, setOldStats] = useState<PurgeStats>({
    fileCount: 0,
    totalBytes: 0,
  });
  const [purging, setPurging] = useState(false);

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Preserved across 401 token expiry so user never loses selected filter
  const [exportMode, setExportMode] = useState<ExportMode>("monthly");
  const [exportMonth, setExportMonth] = useState(getCurrentYearMonth);
  const [exportYear, setExportYear] = useState(() =>
    String(new Date().getFullYear())
  );
  const [busyLabel, setBusyLabel] = useState<string | null>(null);

  const activePeriod = exportMode === "monthly" ? exportMonth : exportYear;

  const refreshStatus = useCallback(async () => {
    setNotifEnabled(isPermissionGranted());
    setLastCaptured(getLastCapturedAt());
    setGoogleUser(getCurrentGoogleUser());
    setLastSyncedAt(getLatestSyncLog()?.lastSyncedAt ?? null);
    try {
      const stats = await getReceiptsOlderThanStats(1);
      setOldStats(stats);
    } catch {
      setOldStats({ fileCount: 0, totalBytes: 0 });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshStatus();
    }, [refreshStatus])
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshStatus();
      }
    });
    return () => sub.remove();
  }, [refreshStatus]);

  const handleGoogleSignIn = async () => {
    try {
      setBusyLabel("Menghubungkan akun Google...");
      const user = await signInWithGoogle();
      setGoogleUser(user);
      setAuthExpired(false);
    } catch (err) {
      Alert.alert(
        "Login Google Gagal",
        err instanceof Error ? err.message : "Tidak dapat terhubung ke Google."
      );
    } finally {
      setBusyLabel(null);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogle();
    setGoogleUser(null);
    setAuthExpired(false);
  };

  const handleDriveBackup = async () => {
    if (!googleUser) {
      setAuthExpired(true);
      Alert.alert("Belum Login", "Hubungkan akun Google terlebih dahulu.");
      return;
    }

    setBusyLabel("Mencadangkan SQLite & foto nota ke Google Drive...");
    try {
      const result = await backupToGoogleDrive();
      setLastSyncedAt(result.syncedAt);
      setAuthExpired(false);
      Alert.alert(
        "Backup Berhasil",
        `Database & ${result.uploadedReceipts} foto nota baru berhasil dicadangkan (${result.skippedReceipts} foto sudah ada).`
      );
    } catch (err) {
      if (err instanceof GoogleAuthExpiredError) {
        setAuthExpired(true);
        Alert.alert("Sesi Google Berakhir", err.message);
      } else {
        Alert.alert(
          "Backup Gagal",
          err instanceof Error
            ? err.message
            : "Periksa koneksi internet Anda. Data lokal tetap aman."
        );
      }
    } finally {
      setBusyLabel(null);
    }
  };

  const handleExportXlsx = async () => {
    setBusyLabel(`Membuat file .xlsx (${activePeriod})...`);
    try {
      const res = await exportPeriodToXlsx(activePeriod);
      Alert.alert(
        "Export .xlsx Selesai",
        `${res.rowCount} transaksi terkonfirmasi berhasil diekspor.`
      );
    } catch (err) {
      Alert.alert(
        "Export .xlsx Gagal",
        err instanceof Error ? err.message : "Gagal membuat file Excel."
      );
    } finally {
      setBusyLabel(null);
    }
  };

  const handleExportGoogleSheets = async () => {
    if (!googleUser) {
      setAuthExpired(true);
      Alert.alert("Belum Login", "Hubungkan akun Google terlebih dahulu.");
      return;
    }

    setBusyLabel(`Mengekspor ke Google Sheets (${activePeriod})...`);
    try {
      const res = await exportPeriodToGoogleSheets(activePeriod);
      setAuthExpired(false);
      Alert.alert(
        "Export Google Sheets Selesai",
        `${res.rowCount} transaksi berhasil ditulis ke spreadsheet baru.`,
        [
          { text: "Tutup", style: "cancel" },
          {
            text: "Buka Sheet",
            onPress: () => {
              Linking.openURL(res.spreadsheetUrl).catch(() => {});
            },
          },
        ]
      );
    } catch (err) {
      if (err instanceof GoogleAuthExpiredError) {
        // Preserve exportMode / exportMonth / exportYear; never touch SQLite
        setAuthExpired(true);
        Alert.alert("Sesi Google Berakhir", err.message);
      } else {
        Alert.alert(
          "Export Google Sheets Gagal",
          err instanceof Error
            ? err.message
            : "Gagal mengirim data ke Google Sheets."
        );
      }
    } finally {
      setBusyLabel(null);
    }
  };

  const handleOpenNotifSettings = () => {
    const opened = openNotificationSettings();
    if (!opened) {
      Alert.alert(
        "Pengaturan Tidak Tersedia",
        "Buka Pengaturan Android > Notifikasi > Akses Notifikasi lalu aktifkan MonGone."
      );
    }
  };

  const handleOpenBatterySettings = () => {
    const opened = openBatteryOptimizationSettings();
    if (!opened) {
      Alert.alert(
        "Pengaturan Baterai",
        "Buka Pengaturan Android > Aplikasi > MonGone > Baterai lalu pilih Tanpa Pembatasan (No Restrictions)."
      );
    }
  };

  const handlePurgeOldReceipts = () => {
    if (oldStats.fileCount === 0) {
      Alert.alert("Sudah Bersih", "Tidak ada foto nota berusia > 1 tahun.");
      return;
    }

    Alert.alert(
      "Bersihkan Foto Nota > 1 Tahun?",
      `${oldStats.fileCount} foto (${formatBytes(
        oldStats.totalBytes
      )}) akan dihapus dari penyimpanan lokal. Data angka transaksi di SQLite tetap aman.`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus Foto",
          style: "destructive",
          onPress: async () => {
            setPurging(true);
            try {
              const result = await purgeReceiptsOlderThan(1);
              Alert.alert(
                "Pembersihan Selesai",
                `${result.fileCount} foto dihapus (${formatBytes(
                  result.totalBytes
                )} dibebaskan). ${result.clearedDbRows} transaksi diperbarui.`
              );
              await refreshStatus();
            } catch {
              Alert.alert("Gagal", "Terjadi kesalahan saat membersihkan arsip.");
            } finally {
              setPurging(false);
            }
          },
        },
      ]
    );
  };

  const stepPeriod = (delta: number) => {
    if (exportMode === "monthly") {
      setExportMonth((prev) => shiftYearMonth(prev, delta));
    } else {
      setExportYear((prev) => String((Number.parseInt(prev, 10) || 2026) + delta));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-brand-bg" edges={["top"]}>
      <ScrollView className="flex-1 px-5" contentContainerStyle={{ paddingBottom: 40 }}>
        <Text className="mt-3 text-xl font-bold text-brand-text">
          Pengaturan
        </Text>

        {/* Export Pembukuan */}
        <View className="mt-4 rounded-2xl border border-brand-border bg-brand-surface p-4">
          <Text className="text-base font-bold text-brand-text">
            Export Pembukuan
          </Text>
          <Text className="mt-1 text-xs text-brand-muted">
            Hanya mengekspor transaksi berstatus CONFIRMED.
          </Text>

          <View className="mt-3 flex-row rounded-xl bg-brand-card p-1">
            <Pressable
              onPress={() => setExportMode("monthly")}
              className={`flex-1 items-center rounded-lg py-2 ${
                exportMode === "monthly" ? "bg-brand-surface" : ""
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  exportMode === "monthly" ? "text-brand-accent" : "text-brand-muted"
                }`}
              >
                Bulanan
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setExportMode("yearly")}
              className={`flex-1 items-center rounded-lg py-2 ${
                exportMode === "yearly" ? "bg-brand-surface" : ""
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  exportMode === "yearly" ? "text-brand-accent" : "text-brand-muted"
                }`}
              >
                Tahunan
              </Text>
            </Pressable>
          </View>

          <View className="mt-3 flex-row items-center justify-between rounded-xl border border-brand-border bg-brand-card px-2 py-2">
            <Pressable onPress={() => stepPeriod(-1)} className="p-1.5">
              <ChevronLeft size={18} color="#94A3B8" />
            </Pressable>
            <Text className="text-sm font-bold text-brand-text">
              {exportMode === "monthly"
                ? formatMonthLabel(exportMonth)
                : `Tahun ${exportYear}`}
            </Text>
            <Pressable onPress={() => stepPeriod(1)} className="p-1.5">
              <ChevronRight size={18} color="#94A3B8" />
            </Pressable>
          </View>

          <View className="mt-3 flex-row gap-2.5">
            <Pressable
              onPress={handleExportXlsx}
              className="flex-1 flex-row items-center justify-center rounded-xl border border-brand-border bg-brand-card py-3 active:opacity-80"
            >
              <FileSpreadsheet size={15} color="#10B981" />
              <Text className="ml-1.5 text-xs font-bold text-brand-text">
                Export .xlsx
              </Text>
            </Pressable>
            <Pressable
              onPress={handleExportGoogleSheets}
              className="flex-1 flex-row items-center justify-center rounded-xl bg-brand-accent py-3 active:opacity-80"
            >
              <Table size={15} color="#0B1120" />
              <Text className="ml-1.5 text-xs font-bold text-brand-bg">
                Google Sheets
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Google Account & Manual Drive Backup */}
        <View className="mt-4 rounded-2xl border border-brand-border bg-brand-surface p-4">
          <Text className="text-base font-bold text-brand-text">
            Google Account &amp; Backup Drive
          </Text>
          <Text className="mt-1 text-xs text-brand-muted">
            Scope minimal: drive.file &amp; spreadsheets. Backup manual saja
            (nol background sync).
          </Text>

          {authExpired ? (
            <View className="mt-3 rounded-xl border border-brand-warn/50 bg-brand-warn/15 p-3">
              <Text className="text-xs font-bold text-brand-warn">
                Sesi Google kedaluwarsa (401)
              </Text>
              <Text className="mt-1 text-xs text-brand-muted">
                Data SQLite lokal &amp; filter periode Anda tetap aman. Hubungkan
                ulang untuk melanjutkan.
              </Text>
              <Pressable
                onPress={handleGoogleSignIn}
                className="mt-2.5 flex-row items-center justify-center rounded-lg bg-brand-warn py-2 active:opacity-80"
              >
                <RefreshCw size={14} color="#0B1120" />
                <Text className="ml-1.5 text-xs font-bold text-brand-bg">
                  Reconnect Google
                </Text>
              </Pressable>
            </View>
          ) : null}

          {googleUser ? (
            <View className="mt-3">
              <View className="flex-row items-center justify-between rounded-xl bg-brand-card px-3.5 py-3">
                <View className="flex-1 pr-2">
                  <Text className="text-xs font-bold text-brand-text" numberOfLines={1}>
                    {googleUser.user.email}
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-brand-muted">
                    Backup terakhir: {lastSyncedAt ?? "Belum pernah"}
                  </Text>
                </View>
                <Pressable
                  onPress={handleGoogleSignOut}
                  className="rounded-lg border border-brand-border px-2.5 py-1.5"
                >
                  <LogOut size={14} color="#94A3B8" />
                </Pressable>
              </View>

              <Pressable
                onPress={handleDriveBackup}
                className="mt-3 flex-row items-center justify-center rounded-xl border border-brand-accent/40 bg-brand-accent/15 py-3 active:opacity-80"
              >
                <CloudUpload size={16} color="#10B981" />
                <Text className="ml-2 text-xs font-bold text-brand-accent">
                  Backup Manual ke Google Drive (.db + Nota)
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={handleGoogleSignIn}
              className="mt-3 flex-row items-center justify-center rounded-xl bg-brand-card py-3 active:opacity-80"
            >
              <LogIn size={16} color="#10B981" />
              <Text className="ml-2 text-xs font-bold text-brand-text">
                Hubungkan Akun Google
              </Text>
            </Pressable>
          )}
        </View>

        {/* Auto-Capture Notification & OEM Battery Guide */}
        <View className="mt-4 rounded-2xl border border-brand-border bg-brand-surface p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              {notifEnabled ? (
                <ShieldCheck size={20} color="#10B981" />
              ) : (
                <ShieldAlert size={20} color="#F59E0B" />
              )}
              <Text className="ml-2 text-base font-bold text-brand-text">
                Auto-Capture Notifikasi
              </Text>
            </View>
            <View
              className={`rounded-full px-2.5 py-1 ${
                notifEnabled ? "bg-brand-accent/20" : "bg-brand-warn/20"
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  notifEnabled ? "text-brand-accent" : "text-brand-warn"
                }`}
              >
                {notifEnabled ? "Aktif" : "Nonaktif"}
              </Text>
            </View>
          </View>

          <Text className="mt-2 text-xs text-brand-muted">
            Terakhir menangkap: {formatEpochTime(lastCaptured)}
          </Text>

          <View className="mt-3 rounded-xl border border-brand-warn/40 bg-brand-warn/10 p-3">
            <Text className="text-xs font-semibold text-brand-warn">
              {notifEnabled
                ? "Panduan Baterai OEM (Xiaomi / Oppo / Vivo / Samsung)"
                : "Izin Notification Access Belum Aktif"}
            </Text>
            <Text className="mt-1 text-xs leading-4 text-brand-muted">
              Agar listener 5 aplikasi bank/e-wallet tidak dimatikan sistem saat
              layar mati, aktifkan Notification Access dan atur baterai MonGone
              ke No Restrictions.
            </Text>

            <View className="mt-3 flex-row gap-2">
              <Pressable
                onPress={handleOpenNotifSettings}
                className="flex-1 flex-row items-center justify-center rounded-xl bg-brand-card px-3 py-2.5 active:opacity-80"
              >
                <Bell size={14} color="#10B981" />
                <Text className="ml-1.5 text-xs font-semibold text-brand-text">
                  Notification Access
                </Text>
              </Pressable>
              <Pressable
                onPress={handleOpenBatterySettings}
                className="flex-1 flex-row items-center justify-center rounded-xl bg-brand-card px-3 py-2.5 active:opacity-80"
              >
                <BatteryCharging size={14} color="#F59E0B" />
                <Text className="ml-1.5 text-xs font-semibold text-brand-text">
                  No Restrictions
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Storage Hygiene */}
        <View className="mt-4 rounded-2xl border border-brand-border bg-brand-surface p-4">
          <Text className="text-base font-bold text-brand-text">
            Penyimpanan Foto Nota
          </Text>
          <Text className="mt-1 text-xs leading-4 text-brand-muted">
            Semua nota otomatis dikompresi (1280px, JPEG 80%) ke folder
            YYYY-MM/. Hapus foto lama tanpa mengubah catatan angka di SQLite.
          </Text>

          <View className="mt-3 flex-row items-center justify-between rounded-xl bg-brand-card px-3.5 py-3">
            <Text className="text-xs text-brand-muted">
              Foto nota &gt; 1 tahun
            </Text>
            <Text className="text-xs font-bold text-brand-text">
              {oldStats.fileCount} file ({formatBytes(oldStats.totalBytes)})
            </Text>
          </View>

          <Pressable
            onPress={handlePurgeOldReceipts}
            disabled={purging}
            className="mt-3 flex-row items-center justify-center rounded-xl border border-brand-danger/50 bg-brand-danger/15 py-3 active:opacity-80"
          >
            {purging ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <Trash2 size={15} color="#EF4444" />
            )}
            <Text className="ml-2 text-xs font-bold text-brand-danger">
              Purge Receipt Photos &gt; 1 Year
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal visible={busyLabel !== null} transparent animationType="fade">
        <View className="flex-1 items-center justify-center bg-black/75 px-8">
          <View className="w-full items-center rounded-2xl border border-brand-border bg-brand-surface p-6">
            <ActivityIndicator size="large" color="#10B981" />
            <Text className="mt-3 text-center text-sm font-semibold text-brand-text">
              {busyLabel}
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
