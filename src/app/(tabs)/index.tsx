import { useCallback, useState } from "react";
import { Image, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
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
  type CategoryRow,
  type PeriodSummary,
  type TransactionRow,
} from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { TransactionCard } from "@/components/TransactionCard";
import { TransactionEditModal } from "@/components/TransactionEditModal";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  formatIdr,
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

const MONGONE_LOGO = require("../../../assets/mongone-lettering.png");

interface CategoryMeta {
  name: string;
  icon: string;
}

export default function DashboardScreen() {
  const { colors } = useAppTheme();
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);
  const [summary, setSummary] = useState<PeriodSummary>({
    period: yearMonth,
    totalIncome: 0,
    totalExpense: 0,
    totalAdminFee: 0,
    netBalance: 0,
    count: 0,
  });
  const [recent, setRecent] = useState<TransactionRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryMeta>>(
    {}
  );
  const [editingTx, setEditingTx] = useState<TransactionRow | null>(null);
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
    setRecent(getConfirmedTransactionsByPeriod(yearMonth).slice(0, 6));
  }, [yearMonth]);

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

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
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
        {/* Top Brand + Month Pill */}
        <View className="mt-3 flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            <Image
              source={MONGONE_LOGO}
              style={{ width: 112, height: 42, marginLeft: -6 }}
              resizeMode="contain"
              accessibilityLabel="MonGone"
            />
            <Text className="-mt-1 text-[11px] font-medium text-muted-foreground">
              Ringkasan Keuangan Terkonfirmasi
            </Text>
          </View>

          <View className="flex-row items-center rounded-full border border-border bg-card px-1.5 py-1">
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => setYearMonth((prev) => shiftYearMonth(prev, -1))}
              className="p-1.5"
              accessibilityLabel="Bulan sebelumnya"
            >
              <ChevronLeft size={15} color={colors.muted} />
            </AnimatedPressable>
            <Text className="px-1.5 text-xs font-semibold text-foreground">
              {formatMonthLabel(yearMonth)}
            </Text>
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

        {/* Main Retro Summary Card */}
        <Animated.View entering={FadeInDown.duration(200)}>
          <Card className="mt-4 p-5 shadow-none">
            <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Saldo Bersih Bulan Ini
            </Text>
            <Text
              className="mt-1.5 text-[30px] font-extrabold tracking-tight"
              style={{
                color:
                  summary.netBalance >= 0 ? colors.text : colors.expense,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatIdr(summary.netBalance)}
            </Text>

            <View className="mt-4 flex-row gap-3">
              <View
                className="flex-1 rounded-xl p-3.5"
                style={{ backgroundColor: colors.incomeSoft }}
              >
                <View className="flex-row items-center">
                  <ArrowDownLeft size={14} color={colors.income} />
                  <Text
                    className="ml-1 text-xs font-semibold"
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
                className="flex-1 rounded-xl p-3.5"
                style={{ backgroundColor: colors.expenseSoft }}
              >
                <View className="flex-row items-center">
                  <ArrowUpRight size={14} color={colors.expense} />
                  <Text
                    className="ml-1 text-xs font-semibold"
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

        {/* Akses Cepat */}
        <Animated.View entering={FadeInDown.delay(50).duration(200)}>
          <Text className="mt-5 mb-2.5 text-sm font-bold text-foreground">
            Akses Cepat
          </Text>
          <View className="flex-row gap-2.5">
            <AnimatedPressable
              pressScale={0.96}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { mode: "manual" },
                })
              }
              className="flex-1 items-center rounded-2xl border border-border bg-card py-4"
            >
              <View className="mb-1.5 h-9 w-9 items-center justify-center rounded-xl bg-surface-secondary">
                <PenLine size={18} color={colors.text} strokeWidth={1.9} />
              </View>
              <Text className="text-xs font-semibold text-foreground">
                Manual
              </Text>
            </AnimatedPressable>

            <AnimatedPressable
              pressScale={0.96}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { mode: "voice" },
                })
              }
              className="flex-1 items-center rounded-2xl border border-border bg-card py-4"
            >
              <View className="mb-1.5 h-9 w-9 items-center justify-center rounded-xl bg-surface-secondary">
                <Mic size={18} color={colors.text} strokeWidth={1.9} />
              </View>
              <Text className="text-xs font-semibold text-foreground">
                Suara
              </Text>
            </AnimatedPressable>

            <AnimatedPressable
              pressScale={0.96}
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/add",
                  params: { mode: "ocr" },
                })
              }
              className="flex-1 items-center rounded-2xl border border-border bg-card py-4"
            >
              <View className="mb-1.5 h-9 w-9 items-center justify-center rounded-xl bg-surface-secondary">
                <Camera size={18} color={colors.text} strokeWidth={1.9} />
              </View>
              <Text className="text-xs font-semibold text-foreground">
                Scan Nota
              </Text>
            </AnimatedPressable>
          </View>
        </Animated.View>

        {/* Transaksi Terbaru */}
        <Animated.View entering={FadeInDown.delay(90).duration(200)}>
          <View className="mt-6 flex-row items-center justify-between">
            <Text className="text-sm font-bold text-foreground">
              Transaksi Terbaru
            </Text>
            <AnimatedPressable
              pressScale={0.95}
              onPress={() => router.push("/(tabs)/history")}
              className="flex-row items-center py-1"
            >
              <Text className="text-xs font-semibold text-muted-foreground">
                Lihat Semua
              </Text>
              <ArrowRight
                size={13}
                color={colors.muted}
                style={{ marginLeft: 3 }}
              />
            </AnimatedPressable>
          </View>

          <View className="mt-2.5 pb-8">
            {recent.length === 0 ? (
              <View className="items-center rounded-2xl border border-dashed border-border bg-card/60 py-10 px-6">
                <Text className="text-center text-sm text-muted-foreground">
                  Belum ada transaksi terkonfirmasi bulan ini.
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

      <TransactionEditModal
        transaction={editingTx}
        categories={categories}
        onClose={() => setEditingTx(null)}
        onSaved={loadData}
      />
    </SafeAreaView>
  );
}
