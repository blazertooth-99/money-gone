import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react-native";
import { AnimatedPressable, Card, Tabs } from "panelui-native";
import {
  getCategoryRecapByPeriod,
  getConfirmedTransactionsByPeriod,
  getMonthlySummary,
  getYearlySummary,
  type CategoryRecapItem,
  type PeriodSummary,
  type TransactionRow,
  type YearlySummary,
} from "@/db";
import { getCategoryCatMeta } from "@/constants/catAssets";
import { BalanceMoodCat } from "@/components/BalanceMoodCat";
import { CatSticker } from "@/components/CatSticker";
import { MonthYearPickerModal } from "@/components/MonthYearPickerModal";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  MONTH_NAMES_ID,
  MONTH_SHORT_ID,
  formatIdr,
  formatIdrCompact,
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

type AnalyticsScope = "monthly" | "yearly";
type RecapFilter = "EXPENSE" | "INCOME" | "ALL";

interface ChartBucket {
  key: string;
  label: string;
  detailLabel: string;
  income: number;
  expense: number;
  count: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildMonthlyBuckets(
  yearMonth: string,
  txs: readonly TransactionRow[]
): ChartBucket[] {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr ?? "", 10) || new Date().getFullYear();
  const month = Number.parseInt(mStr ?? "", 10) || 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthShort = MONTH_SHORT_ID[month - 1] ?? mStr ?? "";

  const ranges: Array<{ label: string; start: number; end: number }> = [
    { label: "M1", start: 1, end: 7 },
    { label: "M2", start: 8, end: 14 },
    { label: "M3", start: 15, end: 21 },
    { label: "M4", start: 22, end: 28 },
  ];
  if (daysInMonth > 28) {
    ranges.push({ label: "M5", start: 29, end: daysInMonth });
  }

  return ranges.map((r) => {
    let income = 0;
    let expense = 0;
    let count = 0;
    for (const tx of txs) {
      const d = Number.parseInt(tx.transactionDate.slice(8, 10), 10);
      if (d >= r.start && d <= r.end) {
        if (tx.type === "INCOME") income += tx.amount;
        else expense += tx.amount;
        count += 1;
      }
    }
    return {
      key: `${yearMonth}-${r.label}`,
      label: r.label,
      detailLabel: `${r.start}–${r.end} ${monthShort} ${year}`,
      income,
      expense,
      count,
    };
  });
}

function buildYearlyBuckets(
  year: string,
  yearly: YearlySummary
): ChartBucket[] {
  const map = new Map<number, PeriodSummary>();
  for (const row of yearly.monthlyBreakdown) {
    const m = Number.parseInt(row.period.slice(5, 7), 10);
    if (Number.isFinite(m)) map.set(m, row);
  }

  return MONTH_SHORT_ID.map((mLabel, idx) => {
    const monthNum = idx + 1;
    const item = map.get(monthNum);
    return {
      key: `${year}-${pad2(monthNum)}`,
      label: mLabel,
      detailLabel: `${MONTH_NAMES_ID[idx] ?? mLabel} ${year}`,
      income: item?.totalIncome ?? 0,
      expense: item?.totalExpense ?? 0,
      count: item?.count ?? 0,
    };
  });
}

export default function AnalyticsScreen() {
  const { colors } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();

  const [scope, setScope] = useState<AnalyticsScope>("monthly");
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);
  const [recapFilter, setRecapFilter] = useState<RecapFilter>("EXPENSE");
  const [selectedBucketKey, setSelectedBucketKey] = useState<string | null>(
    null
  );
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false);

  const activeYear = yearMonth.slice(0, 4);
  const activePeriod = scope === "monthly" ? yearMonth : activeYear;

  const [monthlySummary, setMonthlySummary] = useState<PeriodSummary>({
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
  const [monthTxs, setMonthTxs] = useState<TransactionRow[]>([]);
  const [categoryRecap, setCategoryRecap] = useState<CategoryRecapItem[]>([]);

  const loadAnalytics = useCallback(() => {
    setMonthlySummary(getMonthlySummary(yearMonth));
    setYearlySummary(getYearlySummary(activeYear));
    setMonthTxs(getConfirmedTransactionsByPeriod(yearMonth));
    setCategoryRecap(getCategoryRecapByPeriod(activePeriod));
  }, [yearMonth, activeYear, activePeriod]);

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
    }, [loadAnalytics])
  );

  const activeSummary: PeriodSummary =
    scope === "monthly" ? monthlySummary : yearlySummary;

  const buckets = useMemo(() => {
    return scope === "monthly"
      ? buildMonthlyBuckets(yearMonth, monthTxs)
      : buildYearlyBuckets(activeYear, yearlySummary);
  }, [scope, yearMonth, monthTxs, activeYear, yearlySummary]);

  const maxChartValue = useMemo(() => {
    let max = 0;
    for (const b of buckets) {
      if (b.income > max) max = b.income;
      if (b.expense > max) max = b.expense;
    }
    return max;
  }, [buckets]);

  const selectedBucket = useMemo(() => {
    if (!selectedBucketKey) return null;
    return buckets.find((b) => b.key === selectedBucketKey) ?? null;
  }, [buckets, selectedBucketKey]);

  const filteredRecap = useMemo(() => {
    if (recapFilter === "ALL") return categoryRecap;
    return categoryRecap.filter((item) => item.type === recapFilter);
  }, [categoryRecap, recapFilter]);

  const recapGrandTotal = useMemo(
    () => filteredRecap.reduce((sum, item) => sum + item.totalAmount, 0),
    [filteredRecap]
  );

  const totalFlow = activeSummary.totalIncome + activeSummary.totalExpense;
  const incomeRatioPct =
    totalFlow > 0 ? Math.round((activeSummary.totalIncome / totalFlow) * 100) : 0;

  const stepPeriod = (delta: number) => {
    setSelectedBucketKey(null);
    if (scope === "monthly") {
      setYearMonth((prev) => shiftYearMonth(prev, delta));
    } else {
      const nextYr = String((Number.parseInt(activeYear, 10) || 2026) + delta);
      setYearMonth(`${nextYr}-${yearMonth.slice(5, 7)}`);
    }
  };

  // Responsive SVG chart geometry
  const chartWidth = Math.max(260, screenWidth - 72);
  const chartHeight = 176;
  const padLeft = 40;
  const padRight = 8;
  const padTop = 14;
  const padBottom = 26;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const slotWidth = buckets.length > 0 ? plotWidth / buckets.length : plotWidth;
  const barWidth = Math.max(
    5,
    Math.min(14, Math.floor((slotWidth - 8) / 2))
  );
  const barGap = 2;

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        className="flex-1 px-5"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 36 }}
      >
        {/* Consistent Header with Starry Cat */}
        <View className="mt-3 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <CatSticker
              name="cat_starry_yellow"
              size={30}
              style={{ marginRight: 8 }}
              accessibilityLabel="Grafik dan Rekap"
            />
            <Text className="text-xl font-extrabold tracking-tight text-foreground">
              Grafik &amp; Rekap
            </Text>
          </View>

          <View className="flex-row items-center rounded-full border border-border bg-card px-1 py-0.5">
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => stepPeriod(-1)}
              className="p-1.5"
              accessibilityLabel="Periode sebelumnya"
            >
              <ChevronLeft size={14} color={colors.muted} />
            </AnimatedPressable>
            <AnimatedPressable
              pressScale={0.96}
              onPress={() => setPeriodPickerOpen(true)}
              className="flex-row items-center px-1.5 py-1"
              accessibilityLabel="Pilih periode"
            >
              <Text
                className="text-xs font-bold text-foreground"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {scope === "monthly" ? formatMonthLabel(yearMonth) : activeYear}
              </Text>
              <ChevronDown
                size={12}
                color={colors.muted}
                style={{ marginLeft: 3 }}
              />
            </AnimatedPressable>
            <AnimatedPressable
              pressScale={0.9}
              onPress={() => stepPeriod(1)}
              className="p-1.5"
              accessibilityLabel="Periode berikutnya"
            >
              <ChevronRight size={14} color={colors.muted} />
            </AnimatedPressable>
          </View>
        </View>

        {/* Bulanan | Tahunan Segmented Switch */}
        <View className="mt-3.5">
          <Tabs
            variant="segmented"
            size="sm"
            defaultValue="monthly"
            value={scope}
            onValueChange={(v) => {
              setScope(v as AnalyticsScope);
              setSelectedBucketKey(null);
            }}
          >
            <Tabs.List className="w-full rounded-xl border border-border bg-surface p-1">
              <Tabs.Trigger value="monthly" className="flex-1">
                Per Bulan
              </Tabs.Trigger>
              <Tabs.Trigger value="yearly" className="flex-1">
                Per Tahun
              </Tabs.Trigger>
            </Tabs.List>
          </Tabs>
        </View>

        {/* Summary Balance & Cashflow Ratio Card with reactive peeking cat */}
        <Animated.View
          entering={FadeInDown.duration(180)}
          className="relative mt-6"
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: -24,
              right: 10,
              zIndex: 10,
            }}
          >
            <BalanceMoodCat
              netBalance={activeSummary.netBalance}
              size={46}
              compact
            />
          </View>
          <Card className="p-4 shadow-none">
            <Text className="pr-12 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              {scope === "monthly"
                ? `Arus Kas · ${formatMonthLabel(yearMonth)}`
                : `Arus Kas · Tahun ${activeYear}`}
            </Text>
            <Text
              className="mt-1 text-2xl font-extrabold tracking-tight"
              style={{
                color:
                  activeSummary.netBalance >= 0 ? colors.text : colors.expense,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatIdr(activeSummary.netBalance)}
            </Text>

            <View className="mt-3 flex-row gap-2.5">
              <View
                className="flex-1 rounded-xl p-3"
                style={{ backgroundColor: colors.incomeSoft }}
              >
                <View className="flex-row items-center">
                  <ArrowDownLeft size={13} color={colors.income} />
                  <Text
                    className="ml-1 text-[11px] font-semibold"
                    style={{ color: colors.income }}
                  >
                    Pemasukan
                  </Text>
                </View>
                <Text
                  className="mt-1 text-sm font-extrabold"
                  style={{
                    color: colors.income,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {formatIdr(activeSummary.totalIncome)}
                </Text>
              </View>

              <View
                className="flex-1 rounded-xl p-3"
                style={{ backgroundColor: colors.expenseSoft }}
              >
                <View className="flex-row items-center">
                  <ArrowUpRight size={13} color={colors.expense} />
                  <Text
                    className="ml-1 text-[11px] font-semibold"
                    style={{ color: colors.expense }}
                  >
                    Pengeluaran
                  </Text>
                </View>
                <Text
                  className="mt-1 text-sm font-extrabold"
                  style={{
                    color: colors.expense,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {formatIdr(activeSummary.totalExpense)}
                </Text>
              </View>
            </View>

            {/* Proportional Ratio Bar */}
            {totalFlow > 0 ? (
              <View className="mt-3">
                <View
                  className="h-2 w-full flex-row overflow-hidden rounded-full"
                  style={{ backgroundColor: colors.expenseSoft }}
                >
                  <View
                    style={{
                      width: `${incomeRatioPct}%`,
                      backgroundColor: colors.income,
                    }}
                  />
                  <View
                    style={{
                      width: `${100 - incomeRatioPct}%`,
                      backgroundColor: colors.expense,
                    }}
                  />
                </View>
                <View className="mt-1.5 flex-row items-center justify-between">
                  <Text
                    className="text-[11px] text-muted-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    Masuk {incomeRatioPct}% · Keluar {100 - incomeRatioPct}%
                  </Text>
                  <Text
                    className="text-[11px] text-muted-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {activeSummary.count} transaksi · Admin{" "}
                    {formatIdr(activeSummary.totalAdminFee)}
                  </Text>
                </View>
              </View>
            ) : null}
          </Card>
        </Animated.View>

        {/* Interactive Bar Chart Card */}
        <Animated.View entering={FadeInDown.delay(45).duration(180)}>
          <Card className="mt-4 p-4 shadow-none">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-sm font-bold text-foreground">
                  Grafik Pemasukan &amp; Pengeluaran
                </Text>
                <Text className="mt-0.5 text-[11px] text-muted-foreground">
                  {scope === "monthly"
                    ? "Distribusi mingguan · Ketuk batang untuk detail"
                    : `Perbandingan 12 bulan (${activeYear}) · Ketuk batang`}
                </Text>
              </View>
            </View>

            {/* Legend */}
            <View className="mt-2.5 flex-row items-center gap-4">
              <View className="flex-row items-center">
                <View
                  className="mr-1.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: colors.income }}
                />
                <Text className="text-[11px] font-semibold text-muted-foreground">
                  Pemasukan
                </Text>
              </View>
              <View className="flex-row items-center">
                <View
                  className="mr-1.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: colors.expense }}
                />
                <Text className="text-[11px] font-semibold text-muted-foreground">
                  Pengeluaran
                </Text>
              </View>
            </View>

            {maxChartValue === 0 ? (
              <View className="mt-4 items-center rounded-2xl border border-dashed border-border bg-surface/60 py-8 px-4">
                <CatSticker name="cat_sleepy_orange" size={50} />
                <Text className="mt-2 text-center text-xs text-muted-foreground">
                  Belum ada data transaksi untuk digrafikkan pada periode ini.
                </Text>
              </View>
            ) : (
              <View className="mt-3">
                <Svg width={chartWidth} height={chartHeight}>
                  {/* Horizontal Gridlines & Y-Axis Labels */}
                  {[0, 0.5, 1].map((ratio) => {
                    const y = padTop + plotHeight * (1 - ratio);
                    const tickVal = Math.round(maxChartValue * ratio);
                    return (
                      <G key={`grid-${ratio}`}>
                        <Line
                          x1={padLeft}
                          y1={y}
                          x2={chartWidth - padRight}
                          y2={y}
                          stroke={colors.border}
                          strokeWidth={1}
                          strokeDasharray={ratio === 0 ? undefined : "3,3"}
                        />
                        <SvgText
                          x={padLeft - 6}
                          y={y + 3}
                          fontSize={9}
                          fill={colors.muted}
                          textAnchor="end"
                        >
                          {formatIdrCompact(tickVal)}
                        </SvgText>
                      </G>
                    );
                  })}

                  {/* Paired Bars */}
                  {buckets.map((bucket, idx) => {
                    const centerX = padLeft + slotWidth * idx + slotWidth / 2;
                    const incH =
                      bucket.income > 0
                        ? Math.max(4, (bucket.income / maxChartValue) * plotHeight)
                        : 0;
                    const expH =
                      bucket.expense > 0
                        ? Math.max(4, (bucket.expense / maxChartValue) * plotHeight)
                        : 0;
                    const baseY = padTop + plotHeight;
                    const isFocused = selectedBucketKey === bucket.key;
                    const dimmed =
                      selectedBucketKey !== null && !isFocused;

                    return (
                      <G key={bucket.key}>
                        {isFocused ? (
                          <Rect
                            x={padLeft + slotWidth * idx + 1}
                            y={padTop - 2}
                            width={Math.max(0, slotWidth - 2)}
                            height={plotHeight + 4}
                            rx={6}
                            fill={colors.surfaceSecondary}
                            opacity={0.7}
                          />
                        ) : null}

                        {/* Income bar */}
                        {incH > 0 ? (
                          <Rect
                            x={centerX - barWidth - barGap / 2}
                            y={baseY - incH}
                            width={barWidth}
                            height={incH}
                            rx={3}
                            fill={colors.income}
                            opacity={dimmed ? 0.35 : 1}
                          />
                        ) : null}

                        {/* Expense bar */}
                        {expH > 0 ? (
                          <Rect
                            x={centerX + barGap / 2}
                            y={baseY - expH}
                            width={barWidth}
                            height={expH}
                            rx={3}
                            fill={colors.expense}
                            opacity={dimmed ? 0.35 : 1}
                          />
                        ) : null}

                        {/* X-axis label */}
                        <SvgText
                          x={centerX}
                          y={chartHeight - 6}
                          fontSize={scope === "yearly" ? 9 : 10}
                          fontWeight={isFocused ? "700" : "500"}
                          fill={isFocused ? colors.text : colors.muted}
                          textAnchor="middle"
                        >
                          {bucket.label}
                        </SvgText>

                        {/* Invisible full-column tap target */}
                        <Rect
                          x={padLeft + slotWidth * idx}
                          y={padTop}
                          width={slotWidth}
                          height={plotHeight + padBottom}
                          fill="transparent"
                          onPress={() =>
                            setSelectedBucketKey((prev) =>
                              prev === bucket.key ? null : bucket.key
                            )
                          }
                        />
                      </G>
                    );
                  })}
                </Svg>

                {/* Interactive Callout for Selected Bar */}
                {selectedBucket ? (
                  <Animated.View
                    entering={FadeIn.duration(140)}
                    className="mt-2 rounded-xl border border-border bg-surface p-3"
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs font-bold text-foreground">
                        {selectedBucket.detailLabel}
                      </Text>
                      <Text className="text-[11px] text-muted-foreground">
                        {selectedBucket.count} transaksi
                      </Text>
                    </View>
                    <View className="mt-1.5 flex-row items-center justify-between">
                      <Text
                        className="text-xs font-bold"
                        style={{
                          color: colors.income,
                          fontVariant: ["tabular-nums"],
                        }}
                      >
                        +{formatIdr(selectedBucket.income)}
                      </Text>
                      <Text
                        className="text-xs font-bold"
                        style={{
                          color: colors.expense,
                          fontVariant: ["tabular-nums"],
                        }}
                      >
                        -{formatIdr(selectedBucket.expense)}
                      </Text>
                      <Text
                        className="text-xs font-extrabold text-foreground"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        {formatIdr(
                          selectedBucket.income - selectedBucket.expense
                        )}
                      </Text>
                    </View>
                  </Animated.View>
                ) : null}
              </View>
            )}
          </Card>
        </Animated.View>

        {/* Rekapan Kategori Card */}
        <Animated.View entering={FadeInDown.delay(85).duration(180)}>
          <Card className="mt-4 p-4 shadow-none">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-bold text-foreground">
                Rekap Per Kategori
              </Text>
              <Text
                className="text-xs font-bold text-muted-foreground"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {formatIdr(recapGrandTotal)}
              </Text>
            </View>

            {/* Filter Pills: Pengeluaran | Pemasukan | Semua */}
            <View className="mt-3 flex-row gap-2">
              {(
                [
                  { id: "EXPENSE", label: "Pengeluaran" },
                  { id: "INCOME", label: "Pemasukan" },
                  { id: "ALL", label: "Semua" },
                ] as const
              ).map((tab) => {
                const active = recapFilter === tab.id;
                return (
                  <AnimatedPressable
                    key={tab.id}
                    pressScale={0.95}
                    onPress={() => setRecapFilter(tab.id)}
                    className="rounded-full border px-3.5 py-1.5"
                    style={{
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{
                        color: active ? colors.primaryText : colors.muted,
                      }}
                    >
                      {tab.label}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>

            <View className="mt-3.5">
              {filteredRecap.length === 0 ? (
                <View className="items-center rounded-xl border border-dashed border-border bg-surface/50 py-8 px-4">
                  <Text className="text-center text-xs text-muted-foreground">
                    Belum ada catatan kategori pada periode ini.
                  </Text>
                </View>
              ) : (
                filteredRecap.map((item) => {
                  const isIncome = item.type === "INCOME";
                  const pct =
                    recapGrandTotal > 0
                      ? Math.round((item.totalAmount / recapGrandTotal) * 100)
                      : 0;
                  const barColor = isIncome ? colors.income : colors.expense;
                  const catMeta = getCategoryCatMeta(item.categoryIcon, item.type);

                  return (
                    <View
                      key={`${item.type}-${item.categoryId ?? "none"}`}
                      className="mb-3 last:mb-0"
                    >
                      <View className="flex-row items-center justify-between">
                        <View className="flex-1 flex-row items-center pr-2">
                          <CatSticker
                            name={catMeta.cat}
                            size={28}
                            badgeTint={catMeta.tint}
                            style={{ marginRight: 10 }}
                          />
                          <View className="flex-1">
                            <Text
                              className="text-xs font-bold text-foreground"
                              numberOfLines={1}
                            >
                              {item.categoryName}
                            </Text>
                            <Text className="text-[11px] text-muted-foreground">
                              {item.count} transaksi · {pct}%
                            </Text>
                          </View>
                        </View>
                        <Text
                          className="text-xs font-extrabold"
                          style={{
                            color: barColor,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {isIncome ? "+" : "-"}
                          {formatIdr(item.totalAmount)}
                        </Text>
                      </View>
                      <View className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                        <View
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, pct)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </Card>
        </Animated.View>

        {/* Monthly Ledger Table inside Yearly Mode */}
        {scope === "yearly" ? (
          <Animated.View entering={FadeInDown.delay(115).duration(180)}>
            <Card className="mt-4 p-4 shadow-none">
              <Text className="text-sm font-bold text-foreground">
                Rekapan Bulanan {activeYear}
              </Text>
              <Text className="mt-0.5 text-[11px] text-muted-foreground">
                Ketuk bulan untuk melihat detail bulanan
              </Text>

              <View className="mt-3">
                {yearlySummary.monthlyBreakdown.length === 0 ? (
                  <View className="items-center rounded-xl border border-dashed border-border bg-surface/50 py-8 px-4">
                    <Text className="text-center text-xs text-muted-foreground">
                      Belum ada transaksi terkonfirmasi di tahun {activeYear}.
                    </Text>
                  </View>
                ) : (
                  yearlySummary.monthlyBreakdown.map((m) => (
                    <AnimatedPressable
                      key={m.period}
                      pressScale={0.985}
                      onPress={() => {
                        setYearMonth(m.period);
                        setScope("monthly");
                        setSelectedBucketKey(null);
                      }}
                      className="mb-2 flex-row items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-3 last:mb-0"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="text-xs font-bold text-foreground">
                          {formatMonthLabel(m.period)}
                        </Text>
                        <Text className="mt-0.5 text-[11px] text-muted-foreground">
                          {m.count} transaksi
                        </Text>
                      </View>

                      <View className="items-end">
                        <Text
                          className="text-xs font-extrabold"
                          style={{
                            color:
                              m.netBalance >= 0 ? colors.text : colors.expense,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {formatIdr(m.netBalance)}
                        </Text>
                        <Text
                          className="mt-0.5 text-[10px] text-muted-foreground"
                          style={{ fontVariant: ["tabular-nums"] }}
                        >
                          +{formatIdrCompact(m.totalIncome)} · -
                          {formatIdrCompact(m.totalExpense)}
                        </Text>
                      </View>
                    </AnimatedPressable>
                  ))
                )}
              </View>
            </Card>
          </Animated.View>
        ) : null}
      </ScrollView>

      <MonthYearPickerModal
        visible={periodPickerOpen}
        yearMonth={yearMonth}
        mode={scope === "yearly" ? "year-only" : "month-year"}
        onClose={() => setPeriodPickerOpen(false)}
        onSelect={(nextYm) => {
          setYearMonth(nextYm);
          setSelectedBucketKey(null);
        }}
      />
    </SafeAreaView>
  );
}
