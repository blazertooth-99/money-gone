import { useCallback, useState } from "react";
import { View, Text, Pressable, ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  Camera,
  PenLine,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react-native";
import {
  getAllCategories,
  getConfirmedTransactionsByPeriod,
  getMonthlySummary,
  type PeriodSummary,
  type TransactionRow,
} from "@/db";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { TransactionCard } from "@/components/TransactionCard";
import {
  formatIdr,
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

export default function DashboardScreen() {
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
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(() => {
    const cats = getAllCategories();
    const map: Record<string, string> = {};
    for (const c of cats) map[c.id] = c.name;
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
    <SafeAreaView className="flex-1 bg-brand-bg" edges={["top"]}>
      <ScrollView
        className="flex-1 px-5"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#10B981"
          />
        }
      >
        <View className="mt-3 flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-extrabold tracking-tight text-brand-text">
              Mon<Text className="text-brand-accent">Gone</Text>
            </Text>
            <Text className="text-xs text-brand-muted">
              Ringkasan Keuangan Terkonfirmasi
            </Text>
          </View>

          <View className="flex-row items-center rounded-xl border border-brand-border bg-brand-surface px-1 py-1">
            <Pressable
              onPress={() => setYearMonth((prev) => shiftYearMonth(prev, -1))}
              className="p-1.5 active:opacity-60"
            >
              <ChevronLeft size={16} color="#94A3B8" />
            </Pressable>
            <Text className="px-2 text-xs font-semibold text-brand-text">
              {formatMonthLabel(yearMonth)}
            </Text>
            <Pressable
              onPress={() => setYearMonth((prev) => shiftYearMonth(prev, 1))}
              className="p-1.5 active:opacity-60"
            >
              <ChevronRight size={16} color="#94A3B8" />
            </Pressable>
          </View>
        </View>

        <View className="mt-5 rounded-2xl border border-brand-border bg-brand-surface p-5">
          <Text className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Saldo Bersih Bulan Ini
          </Text>
          <Text
            className={`mt-1.5 text-3xl font-extrabold tracking-tight ${
              summary.netBalance >= 0 ? "text-brand-text" : "text-brand-danger"
            }`}
          >
            {formatIdr(summary.netBalance)}
          </Text>

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1 rounded-xl bg-brand-card p-3">
              <View className="flex-row items-center">
                <ArrowDownLeft size={14} color="#10B981" />
                <Text className="ml-1 text-xs text-brand-muted">Pemasukan</Text>
              </View>
              <Text className="mt-1 text-sm font-bold text-brand-accent">
                {formatIdr(summary.totalIncome)}
              </Text>
            </View>

            <View className="flex-1 rounded-xl bg-brand-card p-3">
              <View className="flex-row items-center">
                <ArrowUpRight size={14} color="#EF4444" />
                <Text className="ml-1 text-xs text-brand-muted">Pengeluaran</Text>
              </View>
              <Text className="mt-1 text-sm font-bold text-brand-danger">
                {formatIdr(summary.totalExpense)}
              </Text>
            </View>
          </View>

          <View className="mt-3 flex-row items-center justify-between border-t border-brand-border pt-3">
            <Text className="text-xs text-brand-muted">
              Total Biaya Admin ({summary.count} transaksi)
            </Text>
            <Text className="text-xs font-bold text-brand-warn">
              {formatIdr(summary.totalAdminFee)}
            </Text>
          </View>
        </View>

        <View className="mt-4 flex-row gap-2.5">
          <Pressable
            onPress={() => router.push({ pathname: "/(tabs)/add", params: { mode: "manual" } })}
            className="flex-1 items-center rounded-2xl border border-brand-border bg-brand-surface py-3.5 active:opacity-75"
          >
            <PenLine size={18} color="#10B981" />
            <Text className="mt-1.5 text-xs font-semibold text-brand-text">
              Manual
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: "/(tabs)/add", params: { mode: "voice" } })}
            className="flex-1 items-center rounded-2xl border border-brand-border bg-brand-surface py-3.5 active:opacity-75"
          >
            <Mic size={18} color="#10B981" />
            <Text className="mt-1.5 text-xs font-semibold text-brand-text">
              Suara
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: "/(tabs)/add", params: { mode: "ocr" } })}
            className="flex-1 items-center rounded-2xl border border-brand-border bg-brand-surface py-3.5 active:opacity-75"
          >
            <Camera size={18} color="#10B981" />
            <Text className="mt-1.5 text-xs font-semibold text-brand-text">
              Scan Nota
            </Text>
          </Pressable>
        </View>

        <View className="mt-6 flex-row items-center justify-between">
          <Text className="text-sm font-bold text-brand-text">
            Transaksi Terbaru
          </Text>
          <Pressable onPress={() => router.push("/(tabs)/history")}>
            <Text className="text-xs font-semibold text-brand-accent">
              Lihat Semua
            </Text>
          </Pressable>
        </View>

        <View className="mt-3 pb-8">
          {recent.length === 0 ? (
            <View className="items-center rounded-2xl border border-dashed border-brand-border py-10">
              <Text className="text-sm text-brand-muted">
                Belum ada transaksi terkonfirmasi bulan ini.
              </Text>
            </View>
          ) : (
            recent.map((item) => (
              <TransactionCard
                key={item.id}
                item={item}
                categoryName={
                  (item.categoryId ? categoryMap[item.categoryId] : undefined) ??
                  "Lainnya"
                }
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
