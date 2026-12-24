import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Mic,
  PenLine,
} from "lucide-react-native";
import { AnimatedPressable, Card } from "panelui-native";
import {
  getAllCategories,
  getConfirmedTransactionsByPeriod,
  getMonthlySummary,
  getYearlySummary,
  type CategoryRow,
  type PeriodSummary,
  type TransactionRow,
  type YearlySummary,
} from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { getBalanceMoodCat } from "@/constants/catAssets";
import { CatSticker } from "@/components/CatSticker";
import { MonthYearPickerModal } from "@/components/MonthYearPickerModal";
import { PawWatermark } from "@/components/PawWatermark";
import { TransactionCard } from "@/components/TransactionCard";
import { TransactionEditModal } from "@/components/TransactionEditModal";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  formatIdr,
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

interface CategoryMeta {
  name: string;
  icon: string;
}

export default function DashboardScreen() {
  const { colors } = useAppTheme();
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);
  const activeYear = yearMonth.slice(0, 4);

  const [summary, setSummary] = useState<PeriodSummary>({
    period: yearMonth,
    totalIncome: 0,
    totalExpense: 0,
    totalAdminFee: 0,
    netBalance: 0,
    count: 0,
  });
  const [yearlySummary, setYearlySummary] = useState<YearlySummary>({
    period: activeYear,
    totalIncome: 0,
    totalExpense: 0,
    totalAdminFee: 0,
    netBalance: 0,
    count: 0,
    monthlyBreakdown: [],
  });
  const [recent, setRecent] = useState<TransactionRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryMeta>>(
    {}
  );
  const [editingTx, setEditingTx] = useState<TransactionRow | null>(null);
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(() => {
    const cats = getAllCategories();
    setCategories(cats);
    const map: Record<string, CategoryMeta> = {};
    for (const c of cats) {
      map[c.id] = { name: c.name, icon: c.icon };
    }
    setCategoryMap(map);

    setSummary(getMonthlySummary(yearMonth));
    setYearlySummary(getYearlySummary(activeYear));
    setRecent(getConfirmedTransactionsByPeriod(yearMonth).slice(0, 6));
  }, [yearMonth, activeYear]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    try {
      ingestPendingNotifications();
      loadData();
    } finally {
      setRefreshing(false);
    }
  };

  const monthMoodCat = getBalanceMoodCat(summary.netBalance);
  const yearMoodCat =
    yearlySummary.netBalance > 0
      ? "cat_smug_yellow"
      : yearlySummary.netBalance < 0
        ? "cat_sad_cream"
        : "cat_calm_white";

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <PawWatermark />
      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* Top Brand + Tappable Month/Year Pill */}
        <View className="mt-3 flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            <View className="flex-row items-center">
              <CatSticker
                name="cat_wink_calico"
                size={32}
                style={{ marginRight: 7 }}
                accessibilityLabel="MonGone Meow"
              />
              <Text className="text-xl font-extrabold tracking-tight text-foreground">
                Mon
                <Text style={{ color: colors.accent }}>Gone</Text>
              </Text>
            </View>
            <Text className="mt-0.5 text-[11px] font-medium text-muted-foreground">
              Catatan Keuangan · Meow Edition
            </Text>
          </View>

          <View className="flex-row items-center rounded-full border border-border bg-card px-1 py-0.5">
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => setYearMonth((prev) => shiftYearMonth(prev, -1))}
              className="p-1.5"
              accessibilityLabel="Bulan sebelumnya"
            >
              <ChevronLeft size={15} color={colors.muted} />
            </AnimatedPressable>
            <AnimatedPressable
              pressScale={0.96}
              onPress={() => setPeriodPickerOpen(true)}
              className="flex-row items-center px-1.5 py-1"
              accessibilityLabel="Pilih bulan dan tahun"
            >
              <Text className="text-xs font-bold text-foreground">
                {formatMonthLabel(yearMonth)}
              </Text>
              <ChevronDown
                size={12}
                color={colors.muted}
                style={{ marginLeft: 3 }}
              />
            </AnimatedPressable>
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => setYearMonth((prev) => shiftYearMonth(prev, 1))}
              className="p-1.5"
              accessibilityLabel="Bulan berikutnya"
            >
              <ChevronRight size={15} color={colors.muted} />
            </AnimatedPressable>
          </View>
        </View>

        {/* Monthly Balance Summary Card with Reactive Peeking Cat */}
        <Animated.View
          entering={FadeInDown.duration(200)}
          style={{ marginTop: 22, paddingTop: 18 }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -8,
              right: 18,
              zIndex: 10,
            }}
          >
            <CatSticker
              name={monthMoodCat}
              size={60}
              animate={summary.netBalance > 0 ? "bob" : "none"}
            />
          </View>

          <Card className="rounded-[26px] p-5 shadow-none">
            <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Saldo Bersih Bulan Ini
            </Text>
            <Text
              className="mt-1.5 pr-12 text-[30px] font-extrabold tracking-tight"
              style={{
                color: summary.netBalance >= 0 ? colors.text : colors.expense,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatIdr(summary.netBalance)}
            </Text>

            <View className="mt-4 flex-row gap-3">
              <View
                className="flex-1 rounded-2xl p-3.5"
                style={{ backgroundColor: colors.incomeSoft }}
              >
                <View className="flex-row items-center">
                  <ArrowDownLeft size={14} color={colors.income} />
                  <Text
                    className="ml-1 text-xs font-bold"
                    style={{ color: colors.income }}
                  >
                    Pemasukan
                  </Text>
                </View>
                <Text
                  className="mt-1 text-[15px] font-extrabold"
                  style={{
                    color: colors.income,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {formatIdr(summary.totalIncome)}
                </Text>
              </View>

              <View
                className="flex-1 rounded-2xl p-3.5"
                style={{ backgroundColor: colors.expenseSoft }}
              >
                <View className="flex-row items-center">
                  <ArrowUpRight size={14} color={colors.expense} />
                  <Text
                    className="ml-1 text-xs font-bold"
                    style={{ color: colors.expense }}
                  >
                    Pengeluaran
                  </Text>
                </View>
                <Text
                  className="mt-1 text-[15px] font-extrabold"
                  style={{
                    color: colors.expense,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {formatIdr(summary.totalExpense)}
                </Text>
              </View>
            </View>

            <View className="mt-3.5 flex-row items-center justify-between border-t border-border pt-3">
              <Text className="text-xs text-muted-foreground">
                Total Biaya Admin ({summary.count} transaksi)
              </Text>
              <Text
                className="text-xs font-bold text-foreground"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {formatIdr(summary.totalAdminFee)}
              </Text>
            </View>
          </Card>
        </Animated.View>

        {/* Yearly Balance Summary Card */}
        <Animated.View entering={FadeInDown.delay(40).duration(200)}>
          <AnimatedPressable
            pressScale={0.985}
            onPress={() => router.push("/(tabs)/analytics")}
            className="mt-3 rounded-[24px] border border-border bg-card p-4"
            accessibilityLabel={`Ringkasan saldo tahun ${activeYear}, ketuk untuk membuka grafik`}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <CatSticker
                  name={yearMoodCat}
                  size={24}
                  badgeTint="butter"
                  style={{ marginRight: 8 }}
                />
                <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  Saldo Bersih Tahun {activeYear}
                </Text>
              </View>
              <View className="flex-row items-center">
                <Text
                  className="text-[11px] font-bold"
                  style={{ color: colors.accent }}
                >
                  Grafik
                </Text>
                <ArrowRight
                  size={12}
                  color={colors.accent}
                  style={{ marginLeft: 2 }}
                />
              </View>
            </View>

            <View className="mt-2 flex-row items-baseline justify-between">
              <Text
                className="text-xl font-extrabold tracking-tight"
                style={{
                  color:
                    yearlySummary.netBalance >= 0
                      ? colors.text
                      : colors.expense,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {formatIdr(yearlySummary.netBalance)}
              </Text>
              <Text
                className="text-[11px] font-medium text-muted-foreground"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {yearlySummary.count} transaksi
              </Text>
            </View>

            <View className="mt-2.5 flex-row gap-2.5 border-t border-border pt-2.5">
              <View className="flex-1 flex-row items-center">
                <ArrowDownLeft size={13} color={colors.income} />
                <Text
                  className="ml-1 text-xs font-bold"
                  style={{
                    color: colors.income,
                    fontVariant: ["tabular-nums"],
                  }}
                  numberOfLines={1}
                >
                  {formatIdr(yearlySummary.totalIncome)}
                </Text>
              </View>
              <View className="flex-1 flex-row items-center justify-end">
                <ArrowUpRight size={13} color={colors.expense} />
                <Text
                  className="ml-1 text-xs font-bold"
                  style={{
                    color: colors.expense,
                    fontVariant: ["tabular-nums"],
                  }}
                  numberOfLines={1}
                >
                  {formatIdr(yearlySummary.totalExpense)}
                </Text>
              </View>
            </View>
          </AnimatedPressable>
        </Animated.View>

        {/* Akses Cepat — Soft Pastel Cat Tiles */}
        <Animated.View entering={FadeInDown.delay(75).duration(200)}>
          <Text className="mt-5 mb-2.5 text-sm font-extrabold text-foreground">
            Akses Cepat
          </Text>
          <View className="flex-row gap-2.5">
            <AnimatedPressable
              pressScale={0.95}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { mode: "manual" },
                })
              }
              className="flex-1 items-center rounded-[22px] border border-border py-3.5"
              style={{ backgroundColor: colors.tints.butter }}
            >
              <View className="mb-1.5 flex-row items-center">
                <CatSticker name="cat_thinking_orange" size={28} />
                <View className="-ml-1.5 h-6 w-6 items-center justify-center rounded-full border border-border bg-card">
                  <PenLine size={12} color={colors.text} strokeWidth={2.2} />
                </View>
              </View>
              <Text className="text-xs font-bold text-foreground">Manual</Text>
            </AnimatedPressable>

            <AnimatedPressable
              pressScale={0.95}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { mode: "voice" },
                })
              }
              className="flex-1 items-center rounded-[22px] border border-border py-3.5"
              style={{ backgroundColor: colors.tints.sky }}
            >
              <View className="mb-1.5 flex-row items-center">
                <CatSticker name="cat_cheerful_calico" size={28} />
                <View className="-ml-1.5 h-6 w-6 items-center justify-center rounded-full border border-border bg-card">
                  <Mic size={12} color={colors.text} strokeWidth={2.2} />
                </View>
              </View>
              <Text className="text-xs font-bold text-foreground">Suara</Text>
            </AnimatedPressable>

            <AnimatedPressable
              pressScale={0.95}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { mode: "ocr" },
                })
              }
              className="flex-1 items-center rounded-[22px] border border-border py-3.5"
              style={{ backgroundColor: colors.tints.mint }}
            >
              <View className="mb-1.5 flex-row items-center">
                <CatSticker name="cat_puppy_white" size={28} />
                <View className="-ml-1.5 h-6 w-6 items-center justify-center rounded-full border border-border bg-card">
                  <Camera size={12} color={colors.text} strokeWidth={2.2} />
                </View>
              </View>
              <Text className="text-xs font-bold text-foreground">
                Scan Nota
              </Text>
            </AnimatedPressable>
          </View>
        </Animated.View>

        {/* Transaksi Terbaru */}
        <Animated.View entering={FadeInDown.delay(110).duration(200)}>
          <View className="mt-6 flex-row items-center justify-between">
            <Text className="text-sm font-extrabold text-foreground">
              Transaksi Terbaru
            </Text>
            <AnimatedPressable
              pressScale={0.95}
              onPress={() => router.push("/(tabs)/history")}
              className="flex-row items-center py-1"
            >
              <Text className="text-xs font-bold text-muted-foreground">
                Lihat Semua
              </Text>
              <ArrowRight
                size={13}
                color={colors.muted}
                style={{ marginLeft: 3 }}
              />
            </AnimatedPressable>
          </View>

          <View className="mt-2.5 pb-6">
            {recent.length === 0 ? (
              <View className="items-center rounded-[24px] border border-dashed border-border bg-card/70 py-9 px-6">
                <CatSticker name="cat_sleepy_orange" size={58} />
                <Text className="mt-2 text-center text-sm font-bold text-foreground">
                  Belum ada catatan bulan ini
                </Text>
                <Text className="mt-1 text-center text-xs text-muted-foreground">
                  Mulai catat manual, suara, atau scan nota di atas.
                </Text>
              </View>
            ) : (
              recent.map((item) => {
                const cat = item.categoryId
                  ? categoryMap[item.categoryId]
                  : undefined;
                return (
                  <TransactionCard
                    key={item.id}
                    item={item}
                    categoryName={cat?.name ?? "Lainnya"}
                    categoryIcon={cat?.icon}
                    onPress={(tx) => setEditingTx(tx)}
                  />
                );
              })
            )}
          </View>
        </Animated.View>
      </ScrollView>

      <MonthYearPickerModal
        visible={periodPickerOpen}
        yearMonth={yearMonth}
        onClose={() => setPeriodPickerOpen(false)}
        onSelect={(nextYm) => setYearMonth(nextYm)}
      />

      <TransactionEditModal
        transaction={editingTx}
        categories={categories}
        onClose={() => setEditingTx(null)}
        onSaved={loadData}
      />
    </SafeAreaView>
  );
}
