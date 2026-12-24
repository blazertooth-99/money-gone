import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Linking,
  Modal,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import type { User } from "@react-native-google-signin/google-signin";
import {
  AlertCircle,
  BatteryCharging,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  FileSpreadsheet,
  Inbox,
  LogIn,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  Table,
  Trash2,
} from "lucide-react-native";
import { AnimatedPressable, Badge, Button, Card, Tabs } from "panelui-native";
import {
  getLastCapturedAt,
  isBatteryOptimizationIgnored,
  isPermissionGranted,
  openBatteryOptimizationSettings,
  openNotificationSettings,
} from "../../../modules/notification-listener";
import { getLatestSyncLog, getTransactionsByStatus } from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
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
import type { ThemePreference } from "@/constants/theme";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  formatBytes,
  formatEpochTime,
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

const ICON_M = require("../../../assets/icon-m.png");

type ExportMode = "monthly" | "yearly";

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
}> = [
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
  { value: "system", label: "Sistem" },
];

export default function SettingsScreen() {
  const { preference, resolvedTheme, colors, setPreference } = useAppTheme();

  const [notifEnabled, setNotifEnabled] = useState(false);
  const [batteryUnrestricted, setBatteryUnrestricted] = useState(false);
  const [lastCaptured, setLastCaptured] = useState(0);
  const [draftCount, setDraftCount] = useState(0);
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
    setBatteryUnrestricted(isBatteryOptimizationIgnored());
    setLastCaptured(getLastCapturedAt());
    setGoogleUser(getCurrentGoogleUser());
    setLastSyncedAt(getLatestSyncLog()?.lastSyncedAt ?? null);
    try {
      ingestPendingNotifications();
      setDraftCount(getTransactionsByStatus("DRAFT", 200).length);
    } catch {
      setDraftCount(0);
    }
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
      setExportYear((prev) =>
        String((Number.parseInt(prev, 10) || 2026) + delta)
      );
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View className="mt-3 flex-row items-center">
          <Image
            source={ICON_M}
            style={{ width: 26, height: 26, marginRight: 8 }}
            resizeMode="contain"
            accessibilityLabel="MonGone"
          />
          <Text className="text-xl font-extrabold tracking-tight text-foreground">
            Pengaturan
          </Text>
        </View>

        {/* Draf Notifikasi (Moved from Bottom Tabs) */}
        <AnimatedPressable
          pressScale={0.985}
          onPress={() => router.push("/drafts")}
          className="mt-4 flex-row items-center justify-between rounded-2xl border border-border bg-card p-4"
          accessibilityRole="button"
          accessibilityLabel="Buka Draf Notifikasi"
        >
          <View className="flex-1 flex-row items-center pr-3">
            <View
              className="mr-3 h-10 w-10 items-center justify-center rounded-xl border border-border"
              style={{
                backgroundColor:
                  draftCount > 0 ? colors.warningSoft : colors.surfaceSecondary,
              }}
            >
              <Inbox
                size={19}
                color={draftCount > 0 ? colors.warning : colors.accent}
              />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-foreground">
                Draf Notifikasi
              </Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">
                Konfirmasi atau abaikan transaksi otomatis dari notifikasi
              </Text>
            </View>
          </View>
          <View className="flex-row items-center">
            <Badge
              size="sm"
              variant={draftCount > 0 ? "warning" : "secondary"}
              className="mr-1.5 rounded-full px-2.5 py-0.5"
              style={{
                backgroundColor:
                  draftCount > 0
                    ? colors.warningSoft
                    : colors.surfaceSecondary,
              }}
            >
              <Text
                className="text-[11px] font-bold"
                style={{
                  color:
                    draftCount > 0 ? colors.badgeWarmText : colors.muted,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {draftCount > 0 ? `${draftCount} draf` : "Kosong"}
              </Text>
            </Badge>
            <ChevronRight size={16} color={colors.muted} />
          </View>
        </AnimatedPressable>

        {/* Tampilan & Tema (Light / Dark / System Switcher) */}
        <Card className="mt-4 p-4 shadow-none">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Palette size={18} color={colors.accent} />
              <Text className="ml-2 text-base font-bold text-foreground">
                Tampilan &amp; Tema
              </Text>
            </View>
            <Badge
              size="sm"
              variant="info"
              className="rounded-full px-2.5 py-0.5"
              style={{ backgroundColor: colors.badgeTealBg }}
            >
              <Text
                className="text-[11px] font-bold"
                style={{ color: colors.badgeTealText }}
              >
                {resolvedTheme === "dark" ? "Retro Dark" : "Retro Warm"}
              </Text>
            </Badge>
          </View>
          <Text className="mt-1 text-xs text-muted-foreground">
            Pilih tema aplikasi. Preferensi tersimpan otomatis di perangkat.
          </Text>

          <View className="mt-3 flex-row gap-2">
            {THEME_OPTIONS.map((opt) => {
              const active = preference === opt.value;
              const IconComp =
                opt.value === "light"
                  ? Sun
                  : opt.value === "dark"
                    ? Moon
                    : Smartphone;
              return (
                <AnimatedPressable
                  key={opt.value}
                  pressScale={0.96}
                  onPress={() => setPreference(opt.value)}
                  className="flex-1 flex-row items-center justify-center rounded-xl border py-2.5"
                  style={{
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  }}
                >
                  <IconComp
                    size={15}
                    color={active ? colors.primaryText : colors.muted}
                  />
                  <Text
                    className="ml-1.5 text-xs font-bold"
                    style={{
                      color: active ? colors.primaryText : colors.text,
                    }}
                  >
                    {opt.label}
                  </Text>
                </AnimatedPressable>
              );
            })}
          </View>
        </Card>

        {/* Export Pembukuan */}
        <Card className="mt-4 p-4 shadow-none">
          <Text className="text-base font-bold text-foreground">
            Export Pembukuan
          </Text>
          <Text className="mt-1 text-xs text-muted-foreground">
            Hanya mengekspor transaksi berstatus CONFIRMED.
          </Text>

          <View className="mt-3">
            <Tabs
              variant="segmented"
              size="sm"
              defaultValue="monthly"
              value={exportMode}
              onValueChange={(v) => setExportMode(v as ExportMode)}
            >
              <Tabs.List className="w-full rounded-xl border border-border bg-surface p-1">
                <Tabs.Trigger value="monthly" className="flex-1">
                  Bulanan
                </Tabs.Trigger>
                <Tabs.Trigger value="yearly" className="flex-1">
                  Tahunan
                </Tabs.Trigger>
              </Tabs.List>
            </Tabs>
          </View>

          <View className="mt-3 flex-row items-center justify-between rounded-xl border border-border bg-surface px-2 py-2">
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => stepPeriod(-1)}
              className="p-1.5"
            >
              <ChevronLeft size={18} color={colors.muted} />
            </AnimatedPressable>
            <Text
              className="text-sm font-bold text-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {exportMode === "monthly"
                ? formatMonthLabel(exportMonth)
                : `Tahun ${exportYear}`}
            </Text>
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => stepPeriod(1)}
              className="p-1.5"
            >
              <ChevronRight size={18} color={colors.muted} />
            </AnimatedPressable>
          </View>

          <View className="mt-3 flex-row gap-2.5">
            <Button
              size="sm"
              variant="outline"
              onPress={handleExportXlsx}
              className="flex-1 rounded-xl border-border bg-surface shadow-none"
              startContent={<FileSpreadsheet size={15} color={colors.accent} />}
            >
              <Text className="text-xs font-bold text-foreground">
                Export .xlsx
              </Text>
            </Button>
            <Button
              size="sm"
              onPress={handleExportGoogleSheets}
              className="flex-1 rounded-xl border-0 shadow-none"
              style={{ backgroundColor: colors.accent }}
              startContent={<Table size={15} color={colors.accentText} />}
            >
              <Text
                className="text-xs font-bold"
                style={{ color: colors.accentText }}
              >
                Google Sheets
              </Text>
            </Button>
          </View>
        </Card>

        {/* Google Account & Manual Drive Backup */}
        <Card className="mt-4 p-4 shadow-none">
          <Text className="text-base font-bold text-foreground">
            Google Account &amp; Backup Drive
          </Text>
          <Text className="mt-1 text-xs text-muted-foreground">
            Scope minimal: drive.file &amp; spreadsheets. Backup manual saja
            (nol background sync).
          </Text>

          {authExpired ? (
            <View
              className="mt-3 rounded-xl border p-3"
              style={{
                backgroundColor: colors.warningSoft,
                borderColor: colors.warning,
              }}
            >
              <Text
                className="text-xs font-bold"
                style={{ color: colors.badgeWarmText }}
              >
                Sesi Google kedaluwarsa (401)
              </Text>
              <Text className="mt-1 text-xs text-muted-foreground">
                Data SQLite lokal &amp; filter periode Anda tetap aman. Hubungkan
                ulang untuk melanjutkan.
              </Text>
              <Button
                size="sm"
                onPress={handleGoogleSignIn}
                className="mt-2.5 rounded-lg border-0 shadow-none"
                style={{ backgroundColor: colors.warning }}
                startContent={<RefreshCw size={14} color={colors.accentText} />}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: colors.accentText }}
                >
                  Reconnect Google
                </Text>
              </Button>
            </View>
          ) : null}

          {googleUser ? (
            <View className="mt-3">
              <View className="flex-row items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
                <View className="flex-1 pr-2">
                  <Text
                    className="text-xs font-bold text-foreground"
                    numberOfLines={1}
                  >
                    {googleUser.user.email}
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-muted-foreground">
                    Backup terakhir: {lastSyncedAt ?? "Belum pernah"}
                  </Text>
                </View>
                <AnimatedPressable
                  pressScale={0.92}
                  onPress={handleGoogleSignOut}
                  className="rounded-lg border border-border bg-card px-2.5 py-1.5"
                >
                  <LogOut size={14} color={colors.muted} />
                </AnimatedPressable>
              </View>

              <Button
                size="sm"
                variant="outline"
                onPress={handleDriveBackup}
                className="mt-3 rounded-xl shadow-none"
                style={{
                  backgroundColor: colors.incomeSoft,
                  borderColor: colors.accent,
                }}
                startContent={<CloudUpload size={16} color={colors.accent} />}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: colors.accent }}
                >
                  Backup Manual ke Google Drive (.db + Nota)
                </Text>
              </Button>
            </View>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onPress={handleGoogleSignIn}
              className="mt-3 rounded-xl border-border bg-surface shadow-none"
              startContent={<LogIn size={16} color={colors.accent} />}
            >
              <Text className="text-xs font-bold text-foreground">
                Hubungkan Akun Google
              </Text>
            </Button>
          )}
        </Card>

        {/* Auto-Capture Notification & OEM Battery Guide */}
        {(() => {
          const allGranted = notifEnabled && batteryUnrestricted;
          const partialGranted = notifEnabled !== batteryUnrestricted;

          const badgeLabel = allGranted
            ? "Aktif"
            : partialGranted
              ? "Perlu 1 Izin"
              : "Nonaktif";
          const badgeBg = allGranted
            ? colors.incomeSoft
            : partialGranted
              ? colors.warningSoft
              : colors.surfaceSecondary;
          const badgeTextColor = allGranted
            ? colors.income
            : partialGranted
              ? colors.badgeWarmText
              : colors.muted;

          return (
            <Card className="mt-4 p-4 shadow-none">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  {allGranted ? (
                    <ShieldCheck size={20} color={colors.income} />
                  ) : (
                    <ShieldAlert
                      size={20}
                      color={partialGranted ? colors.warning : colors.muted}
                    />
                  )}
                  <Text className="ml-2 text-base font-bold text-foreground">
                    Auto-Capture Notifikasi
                  </Text>
                </View>
                <Badge
                  size="sm"
                  variant={allGranted ? "success" : "warning"}
                  className="rounded-full px-2.5 py-0.5"
                  style={{ backgroundColor: badgeBg }}
                >
                  <View className="flex-row items-center">
                    {allGranted ? (
                      <CheckCircle2
                        size={12}
                        color={colors.income}
                        style={{ marginRight: 4 }}
                      />
                    ) : null}
                    <Text
                      className="text-xs font-bold"
                      style={{ color: badgeTextColor }}
                    >
                      {badgeLabel}
                    </Text>
                  </View>
                </Badge>
              </View>

              <Text className="mt-2 text-xs text-muted-foreground">
                Terakhir menangkap: {formatEpochTime(lastCaptured)}
              </Text>

              {allGranted ? (
                <View
                  className="mt-3 rounded-xl border p-3"
                  style={{
                    backgroundColor: colors.incomeSoft,
                    borderColor: colors.income,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: colors.income }}
                  >
                    Aktif memantau notifikasi 5 aplikasi bank/e-wallet
                  </Text>
                  <Text className="mt-1 text-xs leading-4 text-muted-foreground">
                    Transaksi dari m-BCA/myBCA, OCTO Mobile, GoPay, ShopeePay,
                    dan DANA otomatis masuk ke menu Draf Notifikasi di Pengaturan.
                  </Text>

                  <View className="mt-2.5 gap-1.5">
                    <AnimatedPressable
                      pressScale={0.98}
                      onPress={handleOpenNotifSettings}
                      className="flex-row items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
                    >
                      <View className="flex-row items-center">
                        <CheckCircle2 size={14} color={colors.income} />
                        <Text className="ml-2 text-xs font-semibold text-foreground">
                          Notification Access
                        </Text>
                      </View>
                      <Text
                        className="text-[11px] font-bold"
                        style={{ color: colors.income }}
                      >
                        Aktif · Ubah
                      </Text>
                    </AnimatedPressable>

                    <AnimatedPressable
                      pressScale={0.98}
                      onPress={handleOpenBatterySettings}
                      className="flex-row items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
                    >
                      <View className="flex-row items-center">
                        <CheckCircle2 size={14} color={colors.income} />
                        <Text className="ml-2 text-xs font-semibold text-foreground">
                          Baterai (No Restrictions)
                        </Text>
                      </View>
                      <Text
                        className="text-[11px] font-bold"
                        style={{ color: colors.income }}
                      >
                        Aktif · Ubah
                      </Text>
                    </AnimatedPressable>
                  </View>
                </View>
              ) : (
                <View
                  className="mt-3 rounded-xl border p-3"
                  style={{
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warning,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: colors.badgeWarmText }}
                  >
                    {!notifEnabled && !batteryUnrestricted
                      ? "Izin Notification Access Belum Aktif"
                      : !notifEnabled
                        ? "Perlu Mengaktifkan Notification Access"
                        : "Perlu Mengatur Baterai ke No Restrictions"}
                  </Text>
                  <Text className="mt-1 text-xs leading-4 text-muted-foreground">
                    {!notifEnabled && !batteryUnrestricted
                      ? "Agar listener 5 aplikasi bank/e-wallet tidak dimatikan sistem saat layar mati, aktifkan Notification Access dan atur baterai MonGone ke No Restrictions."
                      : !notifEnabled
                        ? "Pengaturan baterai sudah optimal. Aktifkan Notification Access agar MonGone dapat membaca notifikasi transaksi."
                        : "Notification Access sudah aktif. Atur baterai MonGone ke No Restrictions agar sistem tidak menghentikan listener saat layar mati."}
                  </Text>

                  <View className="mt-3 gap-2">
                    <AnimatedPressable
                      pressScale={0.98}
                      onPress={handleOpenNotifSettings}
                      className="flex-row items-center justify-between rounded-xl border px-3 py-2.5"
                      style={{
                        backgroundColor: colors.card,
                        borderColor: notifEnabled
                          ? colors.income
                          : colors.border,
                      }}
                    >
                      <View className="flex-row items-center">
                        {notifEnabled ? (
                          <CheckCircle2 size={15} color={colors.income} />
                        ) : (
                          <Bell size={15} color={colors.warning} />
                        )}
                        <Text className="ml-2 text-xs font-semibold text-foreground">
                          Notification Access
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        {!notifEnabled ? (
                          <AlertCircle
                            size={12}
                            color={colors.warning}
                            style={{ marginRight: 4 }}
                          />
                        ) : null}
                        <Text
                          className="text-[11px] font-bold"
                          style={{
                            color: notifEnabled
                              ? colors.income
                              : colors.badgeWarmText,
                          }}
                        >
                          {notifEnabled ? "Aktif" : "Belum Aktif"}
                        </Text>
                      </View>
                    </AnimatedPressable>

                    <AnimatedPressable
                      pressScale={0.98}
                      onPress={handleOpenBatterySettings}
                      className="flex-row items-center justify-between rounded-xl border px-3 py-2.5"
                      style={{
                        backgroundColor: colors.card,
                        borderColor: batteryUnrestricted
                          ? colors.income
                          : colors.border,
                      }}
                    >
                      <View className="flex-row items-center">
                        {batteryUnrestricted ? (
                          <CheckCircle2 size={15} color={colors.income} />
                        ) : (
                          <BatteryCharging size={15} color={colors.warning} />
                        )}
                        <Text className="ml-2 text-xs font-semibold text-foreground">
                          No Restrictions (Baterai)
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        {!batteryUnrestricted ? (
                          <AlertCircle
                            size={12}
                            color={colors.warning}
                            style={{ marginRight: 4 }}
                          />
                        ) : null}
                        <Text
                          className="text-[11px] font-bold"
                          style={{
                            color: batteryUnrestricted
                              ? colors.income
                              : colors.badgeWarmText,
                          }}
                        >
                          {batteryUnrestricted ? "Aktif" : "Belum Aktif"}
                        </Text>
                      </View>
                    </AnimatedPressable>
                  </View>
                </View>
              )}
            </Card>
          );
        })()}

        {/* Storage Hygiene */}
        <Card className="mt-4 p-4 shadow-none">
          <Text className="text-base font-bold text-foreground">
            Penyimpanan Foto Nota
          </Text>
          <Text className="mt-1 text-xs leading-4 text-muted-foreground">
            Semua nota otomatis dikompresi (1280px, JPEG 80%) ke folder
            YYYY-MM/. Hapus foto lama tanpa mengubah catatan angka di SQLite.
          </Text>

          <View className="mt-3 flex-row items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3">
            <Text className="text-xs text-muted-foreground">
              Foto nota &gt; 1 tahun
            </Text>
            <Text
              className="text-xs font-bold text-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {oldStats.fileCount} file ({formatBytes(oldStats.totalBytes)})
            </Text>
          </View>

          <Button
            size="sm"
            variant="outline"
            disabled={purging}
            onPress={handlePurgeOldReceipts}
            className="mt-3 rounded-xl shadow-none"
            style={{
              backgroundColor: colors.expenseSoft,
              borderColor: colors.expense,
            }}
            startContent={
              purging ? (
                <ActivityIndicator size="small" color={colors.expense} />
              ) : (
                <Trash2 size={15} color={colors.expense} />
              )
            }
          >
            <Text
              className="text-xs font-bold"
              style={{ color: colors.expense }}
            >
              Purge Receipt Photos &gt; 1 Year
            </Text>
          </Button>
        </Card>
      </ScrollView>

      <Modal visible={busyLabel !== null} transparent animationType="fade">
        <View className="flex-1 items-center justify-center bg-black/75 px-8">
          <Card className="w-full items-center p-6 shadow-none">
            <ActivityIndicator size="large" color={colors.accent} />
            <Text className="mt-3 text-center text-sm font-semibold text-foreground">
              {busyLabel}
            </Text>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
