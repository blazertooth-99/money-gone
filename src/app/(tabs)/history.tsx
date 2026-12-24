import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import {
  ArrowUpDown,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  Search,
  Trash2,
  X,
} from "lucide-react-native";
import { AnimatedPressable, Card, Tabs } from "panelui-native";
import {
  deleteTransactionsBatch,
  getAllCategories,
  getConfirmedTransactionsByPeriod,
  type CategoryRow,
  type TransactionRow,
} from "@/db";
import { deleteReceiptFiles } from "@/services/receiptStorage";
import { CatSticker } from "@/components/CatSticker";
import { MeowConfirmDialog } from "@/components/MeowConfirmDialog";
import { MonthYearPickerModal } from "@/components/MonthYearPickerModal";
import { TransactionCard } from "@/components/TransactionCard";
import { TransactionEditModal } from "@/components/TransactionEditModal";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  DAY_SHORT_ID,
  MONTH_NAMES_ID,
  MONTH_SHORT_ID,
  formatDateGroupHeader,
  formatFullDateId,
  formatIdr,
  formatMonthLabel,
  getCurrentYearMonth,
  getTodayIsoDate,
  shiftYearMonth,
} from "@/utils/format";

type ViewMode = "list" | "calendar";
type FilterKind = "all" | "EXPENSE" | "INCOME" | "category";
type CalendarScope = "day" | "month";
type SortOption = "newest" | "oldest" | "highest" | "lowest";

type GroupedListItem =
  | { kind: "header"; key: string; label: string }
  | { kind: "tx"; key: string; tx: TransactionRow };

interface CategoryMeta {
  name: string;
  icon: string;
}

interface DaySummaryDot {
  hasExpense: boolean;
  hasIncome: boolean;
  count: number;
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Terbaru",
  oldest: "Terlama",
  highest: "Terbesar",
  lowest: "Terkecil",
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildCalendarCells(yearMonth: string): Array<number | null> {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr ?? "", 10) || new Date().getFullYear();
  const month = Number.parseInt(mStr ?? "", 10) || 1;
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0=Min .. 6=Sab
  const daysInMonth = new Date(year, month, 0).getDate();

  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function sortTransactions(
  list: readonly TransactionRow[],
  sortBy: SortOption
): TransactionRow[] {
  const copy = [...list];
  switch (sortBy) {
    case "oldest":
      return copy.sort((a, b) =>
        a.transactionDate.localeCompare(b.transactionDate)
      );
    case "highest":
      return copy.sort((a, b) => b.amount - a.amount);
    case "lowest":
      return copy.sort((a, b) => a.amount - b.amount);
    case "newest":
    default:
      return copy.sort((a, b) =>
        b.transactionDate.localeCompare(a.transactionDate)
      );
  }
}

export default function HistoryScreen() {
  const { colors, isDark } = useAppTheme();

  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate);
  const [calendarScope, setCalendarScope] = useState<CalendarScope>("day");

  const [query, setQuery] = useState("");
  const [filterKind, setFilterKind] = useState<FilterKind>("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null
  );
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const [monthItems, setMonthItems] = useState<TransactionRow[]>([]);
  const [yearItems, setYearItems] = useState<TransactionRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryMeta>>(
    {}
  );
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<TransactionRow | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false);
  const [pendingSingleDelete, setPendingSingleDelete] =
    useState<TransactionRow | null>(null);
  const [confirmBatchDeleteOpen, setConfirmBatchDeleteOpen] = useState(false);

  const activeYear = yearMonth.slice(0, 4);

  const loadHistory = useCallback(() => {
    const cats = getAllCategories();
    setCategories(cats);
    const map: Record<string, CategoryMeta> = {};
    for (const c of cats) {
      map[c.id] = { name: c.name, icon: c.icon };
    }
    setCategoryMap(map);
    setMonthItems(getConfirmedTransactionsByPeriod(yearMonth));
    setYearItems(getConfirmedTransactionsByPeriod(activeYear));
  }, [yearMonth, activeYear]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handleShiftMonth = (delta: number) => {
    const nextYm = shiftYearMonth(yearMonth, delta);
    setYearMonth(nextYm);
    // Keep selected date inside the newly selected month
    if (!selectedDate.startsWith(nextYm)) {
      setSelectedDate(`${nextYm}-01`);
    }
  };

  const handleShiftYear = (delta: number) => {
    const nextYear = String((Number.parseInt(activeYear, 10) || 2026) + delta);
    const nextYm = `${nextYear}-${yearMonth.slice(5, 7)}`;
    setYearMonth(nextYm);
    setSelectedDate(`${nextYm}-01`);
  };

  const matchesSearch = useCallback(
    (tx: TransactionRow): boolean => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      const catName = tx.categoryId
        ? (categoryMap[tx.categoryId]?.name ?? "")
        : "";
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    },
    [query, categoryMap]
  );

  // Filtered list for List View
  const filteredListItems = useMemo(() => {
    return monthItems.filter((tx) => {
      if (!matchesSearch(tx)) return false;
      if (filterKind === "EXPENSE" && tx.type !== "EXPENSE") return false;
      if (filterKind === "INCOME" && tx.type !== "INCOME") return false;
      if (
        filterKind === "category" &&
        selectedCategoryId &&
        tx.categoryId !== selectedCategoryId
      ) {
        return false;
      }
      return true;
    });
  }, [monthItems, matchesSearch, filterKind, selectedCategoryId]);

  // Grouped by date headers for List View FlashList
  const groupedListData = useMemo<GroupedListItem[]>(() => {
    const out: GroupedListItem[] = [];
    let currentDay = "";
    for (const tx of filteredListItems) {
      const dayKey = tx.transactionDate.slice(0, 10);
      if (dayKey !== currentDay) {
        currentDay = dayKey;
        out.push({
          kind: "header",
          key: `hdr-${dayKey}`,
          label: formatDateGroupHeader(dayKey),
        });
      }
      out.push({
        kind: "tx",
        key: tx.id,
        tx,
      });
    }
    return out;
  }, [filteredListItems]);

  // Calendar day indicators for active month
  const dayDotMap = useMemo(() => {
    const map: Record<number, DaySummaryDot> = {};
    for (const tx of monthItems) {
      if (!matchesSearch(tx)) continue;
      const day = Number.parseInt(tx.transactionDate.slice(8, 10), 10);
      if (!Number.isFinite(day)) continue;
      const existing = map[day] ?? {
        hasExpense: false,
        hasIncome: false,
        count: 0,
      };
      if (tx.type === "INCOME") existing.hasIncome = true;
      else existing.hasExpense = true;
      existing.count += 1;
      map[day] = existing;
    }
    return map;
  }, [monthItems, matchesSearch]);

  // Calendar month indicators for active year
  const monthDotMap = useMemo(() => {
    const map: Record<number, DaySummaryDot> = {};
    for (const tx of yearItems) {
      if (!matchesSearch(tx)) continue;
      const month = Number.parseInt(tx.transactionDate.slice(5, 7), 10);
      if (!Number.isFinite(month)) continue;
      const existing = map[month] ?? {
        hasExpense: false,
        hasIncome: false,
        count: 0,
      };
      if (tx.type === "INCOME") existing.hasIncome = true;
      else existing.hasExpense = true;
      existing.count += 1;
      map[month] = existing;
    }
    return map;
  }, [yearItems, matchesSearch]);

  const calendarCells = useMemo(
    () => buildCalendarCells(yearMonth),
    [yearMonth]
  );

  // Filtered & sorted items for Calendar Detail View
  const calendarDetailItems = useMemo(() => {
    const base =
      calendarScope === "day"
        ? monthItems.filter(
            (tx) =>
              tx.transactionDate.slice(0, 10) === selectedDate &&
              matchesSearch(tx)
          )
        : monthItems.filter((tx) => matchesSearch(tx));
    return sortTransactions(base, sortBy);
  }, [calendarScope, monthItems, selectedDate, matchesSearch, sortBy]);

  const exitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  }, []);

  useEffect(() => {
    if (!selectionMode) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      exitSelectionMode();
      return true;
    });
    return () => sub.remove();
  }, [selectionMode, exitSelectionMode]);

  const activeVisibleItems =
    viewMode === "list" ? filteredListItems : calendarDetailItems;

  const visibleSelectedCount = useMemo(() => {
    if (selectedIds.size === 0) return 0;
    let count = 0;
    for (const tx of activeVisibleItems) {
      if (selectedIds.has(tx.id)) count += 1;
    }
    return count;
  }, [activeVisibleItems, selectedIds]);

  const allVisibleSelected =
    activeVisibleItems.length > 0 &&
    visibleSelectedCount === activeVisibleItems.length;

  const selectedSummary = useMemo(() => {
    const allKnown = new Map<string, TransactionRow>();
    for (const tx of monthItems) allKnown.set(tx.id, tx);
    for (const tx of yearItems) allKnown.set(tx.id, tx);
    let totalAmount = 0;
    let count = 0;
    for (const id of selectedIds) {
      const tx = allKnown.get(id);
      if (tx) {
        totalAmount += tx.amount;
        count += 1;
      }
    }
    return { count, totalAmount };
  }, [selectedIds, monthItems, yearItems]);

  const toggleSelectItem = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(activeVisibleItems.map((tx) => tx.id)));
    }
  };

  const confirmDeleteSingle = (tx: TransactionRow) => {
    setPendingSingleDelete(tx);
  };

  const executeSingleDelete = async () => {
    if (!pendingSingleDelete) return;
    const tx = pendingSingleDelete;
    setPendingSingleDelete(null);
    const { orphanReceiptUris } = deleteTransactionsBatch([tx.id]);
    if (orphanReceiptUris.length > 0) {
      await deleteReceiptFiles(orphanReceiptUris);
    }
    loadHistory();
  };

  const handleConfirmBatchDelete = () => {
    if (selectedSummary.count === 0) return;
    setConfirmBatchDeleteOpen(true);
  };

  const executeBatchDelete = async () => {
    const idsToDelete = Array.from(selectedIds);
    setConfirmBatchDeleteOpen(false);
    if (idsToDelete.length === 0) return;
    const { orphanReceiptUris } = deleteTransactionsBatch(idsToDelete);
    if (orphanReceiptUris.length > 0) {
      await deleteReceiptFiles(orphanReceiptUris);
    }
    exitSelectionMode();
    loadHistory();
  };

  const handleItemPress = (tx: TransactionRow) => {
    if (selectionMode) {
      toggleSelectItem(tx.id);
    } else {
      setEditingTx(tx);
    }
  };

  const handleItemMenu = (tx: TransactionRow) => {
    const sign = tx.type === "INCOME" ? "+" : "-";
    Alert.alert(tx.title, `${sign}${formatIdr(tx.amount)}`, [
      {
        text: "Edit Transaksi",
        onPress: () => setEditingTx(tx),
      },
      {
        text: "Hapus Transaksi",
        style: "destructive",
        onPress: () => confirmDeleteSingle(tx),
      },
      { text: "Batal", style: "cancel" },
    ]);
  };

  const handleLongPress = (tx: TransactionRow) => {
    if (!selectionMode) {
      setSelectionMode(true);
      setSelectedIds(new Set([tx.id]));
    } else {
      toggleSelectItem(tx.id);
    }
  };

  const selectedDayNum = selectedDate.startsWith(yearMonth)
    ? Number.parseInt(selectedDate.slice(8, 10), 10)
    : -1;
  const activeMonthNum = Number.parseInt(yearMonth.slice(5, 7), 10) || 1;
  const selectedCategoryName = selectedCategoryId
    ? categoryMap[selectedCategoryId]?.name
    : null;

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      {/* Top Header */}
      <View className="px-5 pt-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <CatSticker
              name={selectionMode ? "cat_angry_orange" : "cat_cheerful_calico"}
              size={30}
              style={{ marginRight: 8 }}
              accessibilityLabel="Riwayat"
            />
            <Text className="text-xl font-extrabold tracking-tight text-foreground">
              {selectionMode ? "Pilih Catatan" : "Riwayat"}
            </Text>
          </View>

          <View className="flex-row items-center gap-1.5">
            {activeVisibleItems.length > 0 ? (
              <AnimatedPressable
                pressScale={0.94}
                onPress={() => {
                  if (selectionMode) {
                    exitSelectionMode();
                  } else {
                    setSelectionMode(true);
                  }
                }}
                className="flex-row items-center rounded-xl border px-2.5 py-1.5"
                style={{
                  backgroundColor: selectionMode ? colors.primary : colors.card,
                  borderColor: selectionMode ? colors.primary : colors.border,
                }}
                accessibilityLabel={
                  selectionMode ? "Keluar mode pilih" : "Pilih beberapa transaksi"
                }
              >
                <CheckSquare
                  size={14}
                  color={selectionMode ? colors.primaryText : colors.muted}
                />
                <Text
                  className="ml-1 text-xs font-semibold"
                  style={{
                    color: selectionMode ? colors.primaryText : colors.text,
                  }}
                >
                  {selectionMode ? "Selesai" : "Pilih"}
                </Text>
              </AnimatedPressable>
            ) : null}

            {/* Dual View Toggle (Calendar Grid vs List) */}
            <View className="flex-row items-center rounded-xl border border-border bg-card p-0.5">
              <AnimatedPressable
                pressScale={0.92}
                onPress={() => setViewMode("calendar")}
                className="rounded-lg p-1.5"
                style={
                  viewMode === "calendar"
                    ? { backgroundColor: colors.primary }
                    : undefined
                }
                accessibilityLabel="Tampilan Kalender Detail"
              >
                <CalendarDays
                  size={16}
                  color={
                    viewMode === "calendar" ? colors.primaryText : colors.muted
                  }
                />
              </AnimatedPressable>
              <AnimatedPressable
                pressScale={0.92}
                onPress={() => setViewMode("list")}
                className="rounded-lg p-1.5"
                style={
                  viewMode === "list"
                    ? { backgroundColor: colors.primary }
                    : undefined
                }
                accessibilityLabel="Tampilan Daftar"
              >
                <LayoutList
                  size={16}
                  color={
                    viewMode === "list" ? colors.primaryText : colors.muted
                  }
                />
              </AnimatedPressable>
            </View>
          </View>
        </View>

        {/* Dedicated Month + Year Selector Row for List View */}
        {viewMode === "list" ? (
          <View className="mt-2.5 flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center justify-between rounded-2xl border border-border bg-card px-1.5 py-1">
              <AnimatedPressable
                pressScale={0.9}
                onPress={() => handleShiftMonth(-1)}
                className="p-1.5"
                accessibilityLabel="Bulan sebelumnya"
              >
                <ChevronLeft size={15} color={colors.muted} />
              </AnimatedPressable>
              <AnimatedPressable
                pressScale={0.96}
                onPress={() => setPeriodPickerOpen(true)}
                className="flex-row items-center px-2 py-1"
                accessibilityLabel="Pilih bulan dan tahun"
              >
                <Text
                  className="text-xs font-bold text-foreground"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {formatMonthLabel(yearMonth)}
                </Text>
                <ChevronDown
                  size={13}
                  color={colors.muted}
                  style={{ marginLeft: 4 }}
                />
              </AnimatedPressable>
              <AnimatedPressable
                pressScale={0.9}
                onPress={() => handleShiftMonth(1)}
                className="p-1.5"
                accessibilityLabel="Bulan berikutnya"
              >
                <ChevronRight size={15} color={colors.muted} />
              </AnimatedPressable>
            </View>

            {/* Quick Year Stepper */}
            <View className="flex-row items-center rounded-2xl border border-border bg-card px-1 py-1">
              <AnimatedPressable
                pressScale={0.9}
                onPress={() => handleShiftYear(-1)}
                className="p-1.5"
                accessibilityLabel="Tahun sebelumnya"
              >
                <ChevronLeft size={14} color={colors.muted} />
              </AnimatedPressable>
              <AnimatedPressable
                pressScale={0.95}
                onPress={() => setPeriodPickerOpen(true)}
                className="px-1.5 py-1"
                accessibilityLabel="Pilih tahun"
              >
                <Text
                  className="text-xs font-extrabold"
                  style={{
                    color: colors.accent,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {activeYear}
                </Text>
              </AnimatedPressable>
              <AnimatedPressable
                pressScale={0.9}
                onPress={() => handleShiftYear(1)}
                className="p-1.5"
                accessibilityLabel="Tahun berikutnya"
              >
                <ChevronRight size={14} color={colors.muted} />
              </AnimatedPressable>
            </View>
          </View>
        ) : null}

        {/* Search Bar (Shared across both views) */}
        <View className="mt-3 flex-row items-center rounded-2xl border border-border bg-card px-3.5 py-2.5">
          <Search size={16} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari merchant, kategori, atau catatan..."
            placeholderTextColor={colors.muted}
            className="ml-2.5 flex-1 text-sm text-foreground"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <X size={16} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {viewMode === "list" ? (
        /* ================= LIST VIEW (DEFAULT) ================= */
        <Animated.View
          key="riwayat-list"
          entering={FadeIn.duration(180)}
          className="flex-1"
        >
          {/* Horizontal Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3 max-h-10"
            contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
          >
            {(
              [
                { id: "all", label: "Semua" },
                { id: "EXPENSE", label: "Pengeluaran" },
                { id: "INCOME", label: "Pemasukan" },
                {
                  id: "category",
                  label: selectedCategoryName ?? "Kategori",
                },
              ] as const
            ).map((chip) => {
              const active = filterKind === chip.id;
              return (
                <AnimatedPressable
                  key={chip.id}
                  pressScale={0.95}
                  onPress={() => {
                    if (chip.id === "category") {
                      setFilterKind("category");
                      setShowCategoryPicker((prev) => !prev);
                    } else {
                      setFilterKind(chip.id);
                      setShowCategoryPicker(false);
                    }
                  }}
                  className="items-center justify-center rounded-full border px-4 py-1.5"
                  style={{
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{
                      color: active ? colors.primaryText : colors.muted,
                    }}
                  >
                    {chip.label}
                  </Text>
                </AnimatedPressable>
              );
            })}
          </ScrollView>

          {/* Expandable Category Filter Bar */}
          {showCategoryPicker ? (
            <Animated.View entering={FadeInDown.duration(160)}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mt-2 max-h-9"
                contentContainerStyle={{ paddingHorizontal: 20, gap: 6 }}
              >
                <AnimatedPressable
                  pressScale={0.95}
                  onPress={() => {
                    setSelectedCategoryId(null);
                    setShowCategoryPicker(false);
                  }}
                  className="items-center justify-center rounded-full border px-3 py-1"
                  style={{
                    backgroundColor:
                      selectedCategoryId === null
                        ? colors.accent
                        : colors.surface,
                    borderColor:
                      selectedCategoryId === null
                        ? colors.accent
                        : colors.border,
                  }}
                >
                  <Text
                    className="text-[11px] font-semibold"
                    style={{
                      color:
                        selectedCategoryId === null
                          ? colors.accentText
                          : colors.text,
                    }}
                  >
                    Semua Kategori
                  </Text>
                </AnimatedPressable>
                {categories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <AnimatedPressable
                      key={cat.id}
                      pressScale={0.95}
                      onPress={() => {
                        setSelectedCategoryId(cat.id);
                        setShowCategoryPicker(false);
                      }}
                      className="items-center justify-center rounded-full border px-3 py-1"
                      style={{
                        backgroundColor: active
                          ? colors.accent
                          : colors.surface,
                        borderColor: active ? colors.accent : colors.border,
                      }}
                    >
                      <Text
                        className="text-[11px] font-semibold"
                        style={{
                          color: active ? colors.accentText : colors.text,
                        }}
                      >
                        {cat.name}
                      </Text>
                    </AnimatedPressable>
                  );
                })}
              </ScrollView>
            </Animated.View>
          ) : null}

          <View className="mt-2 flex-1 px-5">
            <FlashList
              data={groupedListData}
              keyExtractor={(item) => item.key}
              getItemType={(item) => item.kind}
              estimatedItemSize={74}
              contentContainerStyle={{ paddingBottom: 28, paddingTop: 4 }}
              ListEmptyComponent={
                <View className="mt-10 items-center rounded-[24px] border border-dashed border-border bg-card/70 py-10 px-6">
                  <CatSticker
                    name={query.trim() ? "cat_question_grey" : "cat_sleepy_orange"}
                    size={62}
                  />
                  <Text className="mt-2.5 text-center text-sm font-bold text-foreground">
                    {query.trim()
                      ? "Catatan tidak ditemukan"
                      : "Belum ada riwayat di periode ini"}
                  </Text>
                  <Text className="mt-1 text-center text-xs text-muted-foreground">
                    {query.trim()
                      ? "Coba kata kunci atau filter kategori lain."
                      : "Transaksi terkonfirmasi akan tampil rapi di timeline ini."}
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                if (item.kind === "header") {
                  return (
                    <View className="mt-3 mb-2 flex-row items-center">
                      <View
                        className="mr-2.5 h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: colors.warning }}
                      />
                      <Text className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
                        {item.label}
                      </Text>
                    </View>
                  );
                }
                const cat = item.tx.categoryId
                  ? categoryMap[item.tx.categoryId]
                  : undefined;
                return (
                  <View className="flex-row">
                    <View className="mr-2.5 w-2.5 items-center">
                      <View
                        className="w-[1.5px] flex-1"
                        style={{ backgroundColor: colors.border }}
                      />
                    </View>
                    <View className="flex-1">
                      <TransactionCard
                        item={item.tx}
                        categoryName={cat?.name ?? "Lainnya"}
                        categoryIcon={cat?.icon}
                        compactTime
                        selectionMode={selectionMode}
                        selected={selectedIds.has(item.tx.id)}
                        onPress={handleItemPress}
                        onPressMenu={handleItemMenu}
                        onPressReceipt={(uri) => setPreviewUri(uri)}
                        onLongPress={handleLongPress}
                      />
                    </View>
                  </View>
                );
              }}
            />
          </View>
        </Animated.View>
      ) : (
        /* ================= DETAIL / CALENDAR VIEW ================= */
        <Animated.View
          key="riwayat-calendar"
          entering={FadeIn.duration(180)}
          className="flex-1"
        >
          <ScrollView
            className="flex-1 px-5"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 32 }}
          >
            {/* Period Pill + Hari / Bulan Segmented Switch */}
            <View className="mt-3 flex-row items-center justify-between gap-3">
              <View className="flex-row items-center rounded-full border border-border bg-card px-1.5 py-1">
                <AnimatedPressable
                  pressScale={0.9}
                  onPress={() =>
                    calendarScope === "day"
                      ? handleShiftMonth(-1)
                      : handleShiftYear(-1)
                  }
                  className="p-1.5"
                >
                  <ChevronLeft size={15} color={colors.muted} />
                </AnimatedPressable>
                <AnimatedPressable
                  pressScale={0.96}
                  onPress={() => setPeriodPickerOpen(true)}
                  className="flex-row items-center px-2 py-1"
                  accessibilityLabel="Pilih bulan atau tahun"
                >
                  <Text
                    className="text-xs font-bold text-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {calendarScope === "day"
                      ? formatMonthLabel(yearMonth)
                      : activeYear}
                  </Text>
                  <ChevronDown
                    size={12}
                    color={colors.muted}
                    style={{ marginLeft: 3 }}
                  />
                </AnimatedPressable>
                <AnimatedPressable
                  pressScale={0.9}
                  onPress={() =>
                    calendarScope === "day"
                      ? handleShiftMonth(1)
                      : handleShiftYear(1)
                  }
                  className="p-1.5"
                >
                  <ChevronRight size={15} color={colors.muted} />
                </AnimatedPressable>
              </View>

              <View className="w-40">
                <Tabs
                  variant="segmented"
                  size="sm"
                  defaultValue="day"
                  value={calendarScope}
                  onValueChange={(val) =>
                    setCalendarScope(val as CalendarScope)
                  }
                >
                  <Tabs.List className="w-full rounded-xl border border-border bg-surface p-0.5">
                    <Tabs.Trigger value="day" className="flex-1">
                      Hari
                    </Tabs.Trigger>
                    <Tabs.Trigger value="month" className="flex-1">
                      Bulan
                    </Tabs.Trigger>
                  </Tabs.List>
                </Tabs>
              </View>
            </View>

            {/* Interactive Calendar Grid (Hari) or Month Grid (Bulan) with subtle bottom-right cat watermark */}
            <Card className="relative mt-3 overflow-hidden p-3.5 shadow-none">
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  right: -10,
                  bottom: -12,
                  zIndex: 0,
                  opacity: isDark ? 0.11 : 0.13,
                  transform: [{ rotate: "-6deg" }],
                }}
              >
                <CatSticker name="cat_wink_calico" size={126} />
              </View>

              <View style={{ zIndex: 1 }}>
              {calendarScope === "day" ? (
                <View>
                  {/* Day Headers: Min - Sab */}
                  <View className="mb-2 flex-row">
                    {DAY_SHORT_ID.map((dayLabel) => (
                      <View key={dayLabel} className="flex-1 items-center">
                        <Text className="text-[11px] font-bold text-muted-foreground">
                          {dayLabel}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Weeks */}
                  {Array.from(
                    { length: calendarCells.length / 7 },
                    (_, weekIdx) => {
                      const row = calendarCells.slice(
                        weekIdx * 7,
                        weekIdx * 7 + 7
                      );
                      return (
                        <View key={`wk-${weekIdx}`} className="mb-1 flex-row">
                          {row.map((dayNum, colIdx) => {
                            if (dayNum === null) {
                              return (
                                <View
                                  key={`empty-${weekIdx}-${colIdx}`}
                                  className="h-11 flex-1"
                                />
                              );
                            }

                            const isSelected = dayNum === selectedDayNum;
                            const dot = dayDotMap[dayNum];
                            const isoDay = `${yearMonth}-${pad2(dayNum)}`;

                            return (
                              <AnimatedPressable
                                key={isoDay}
                                pressScale={0.9}
                                onPress={() => setSelectedDate(isoDay)}
                                className="h-11 flex-1 items-center justify-center rounded-xl border"
                                style={{
                                  backgroundColor: isSelected
                                    ? colors.primary
                                    : dot
                                      ? colors.surface
                                      : "transparent",
                                  borderColor: isSelected
                                    ? colors.primary
                                    : dot
                                      ? colors.borderStrong
                                      : "transparent",
                                }}
                              >
                                <Text
                                  className="text-xs font-bold"
                                  style={{
                                    color: isSelected
                                      ? colors.primaryText
                                      : colors.text,
                                    fontVariant: ["tabular-nums"],
                                  }}
                                >
                                  {dayNum}
                                </Text>
                                <View className="mt-0.5 h-1.5 flex-row items-center gap-0.5">
                                  {dot?.hasExpense ? (
                                    <View
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{
                                        backgroundColor: isSelected
                                          ? colors.primaryText
                                          : colors.expense,
                                      }}
                                    />
                                  ) : null}
                                  {dot?.hasIncome ? (
                                    <View
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{
                                        backgroundColor: isSelected
                                          ? colors.primaryText
                                          : colors.income,
                                      }}
                                    />
                                  ) : null}
                                </View>
                              </AnimatedPressable>
                            );
                          })}
                        </View>
                      );
                    }
                  )}
                </View>
              ) : (
                /* 12-Month Grid */
                <View className="flex-row flex-wrap">
                  {MONTH_SHORT_ID.map((mLabel, idx) => {
                    const monthNumber = idx + 1;
                    const isSelected = monthNumber === activeMonthNum;
                    const dot = monthDotMap[monthNumber];
                    const targetYm = `${activeYear}-${pad2(monthNumber)}`;

                    return (
                      <View
                        key={targetYm}
                        style={{ width: "25%" }}
                        className="p-1"
                      >
                        <AnimatedPressable
                          pressScale={0.94}
                          onPress={() => {
                            setYearMonth(targetYm);
                            setSelectedDate(`${targetYm}-01`);
                          }}
                          className="items-center justify-center rounded-xl border py-3"
                          style={{
                            backgroundColor: isSelected
                              ? colors.primary
                              : dot
                                ? colors.surface
                                : "transparent",
                            borderColor: isSelected
                              ? colors.primary
                              : dot
                                ? colors.border
                                : colors.border,
                          }}
                        >
                          <Text
                            className="text-xs font-bold"
                            style={{
                              color: isSelected
                                ? colors.primaryText
                                : colors.text,
                            }}
                          >
                            {mLabel}
                          </Text>
                          <Text
                            className="mt-0.5 text-[10px]"
                            style={{
                              color: isSelected
                                ? colors.primaryText
                                : colors.muted,
                              fontVariant: ["tabular-nums"],
                            }}
                          >
                            {dot ? `${dot.count} tx` : "—"}
                          </Text>
                        </AnimatedPressable>
                      </View>
                    );
                  })}
                </View>
              )}
              </View>
            </Card>

            {/* Bottom Detail Header + Sort By */}
            <View className="mt-5 mb-2.5 flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  Detail
                </Text>
                <Text className="mt-0.5 text-base font-extrabold text-foreground">
                  {calendarScope === "day"
                    ? formatFullDateId(selectedDate)
                    : `${MONTH_NAMES_ID[activeMonthNum - 1] ?? ""} ${activeYear}`}
                </Text>
              </View>

              <AnimatedPressable
                pressScale={0.95}
                onPress={() => setShowSortMenu((prev) => !prev)}
                className="flex-row items-center rounded-xl border border-border bg-card px-3 py-2"
              >
                <ArrowUpDown size={13} color={colors.muted} />
                <Text className="ml-1.5 text-xs font-semibold text-foreground">
                  {SORT_LABELS[sortBy]}
                </Text>
              </AnimatedPressable>
            </View>

            {showSortMenu ? (
              <Animated.View
                entering={FadeInDown.duration(150)}
                className="mb-3 flex-row flex-wrap gap-2"
              >
                {(
                  ["newest", "oldest", "highest", "lowest"] as const
                ).map((opt) => {
                  const active = sortBy === opt;
                  return (
                    <AnimatedPressable
                      key={opt}
                      pressScale={0.95}
                      onPress={() => {
                        setSortBy(opt);
                        setShowSortMenu(false);
                      }}
                      className="rounded-full border px-3 py-1.5"
                      style={{
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      }}
                    >
                      <Text
                        className="text-xs font-semibold"
                        style={{
                          color: active ? colors.primaryText : colors.text,
                        }}
                      >
                        {SORT_LABELS[opt]}
                      </Text>
                    </AnimatedPressable>
                  );
                })}
              </Animated.View>
            ) : null}

            {/* Detail Transaction Cards */}
            {calendarDetailItems.length === 0 ? (
              <View className="items-center rounded-[24px] border border-dashed border-border bg-card/70 py-9 px-6">
                <CatSticker name="cat_calm_white" size={54} />
                <Text className="mt-2 text-center text-sm font-bold text-foreground">
                  Kosong di {calendarScope === "day" ? "tanggal" : "bulan"} ini
                </Text>
                <Text className="mt-0.5 text-center text-xs text-muted-foreground">
                  Pilih tanggal bertanda titik warna untuk melihat catatan.
                </Text>
              </View>
            ) : (
              calendarDetailItems.map((tx) => {
                const cat = tx.categoryId
                  ? categoryMap[tx.categoryId]
                  : undefined;
                return (
                  <TransactionCard
                    key={tx.id}
                    item={tx}
                    categoryName={cat?.name ?? "Lainnya"}
                    categoryIcon={cat?.icon}
                    compactTime={calendarScope === "day"}
                    selectionMode={selectionMode}
                    selected={selectedIds.has(tx.id)}
                    onPress={handleItemPress}
                    onPressMenu={handleItemMenu}
                    onPressReceipt={(uri) => setPreviewUri(uri)}
                    onLongPress={handleLongPress}
                  />
                );
              })
            )}
          </ScrollView>
        </Animated.View>
      )}

      {/* Multi-Select Contextual Action Bar (docked above bottom tabs) */}
      {selectionMode ? (
        <View
          className="flex-row items-center justify-between border-t border-border px-4 py-3"
          style={{ backgroundColor: colors.card }}
        >
          <View className="flex-row items-center">
            <AnimatedPressable
              pressScale={0.92}
              onPress={exitSelectionMode}
              className="mr-2.5 h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface"
              accessibilityLabel="Batalkan pilihan"
            >
              <X size={16} color={colors.text} />
            </AnimatedPressable>
            <View>
              <Text className="text-xs font-bold text-foreground">
                {selectedSummary.count} dipilih
              </Text>
              <Pressable onPress={handleToggleSelectAll} hitSlop={6}>
                <Text
                  className="mt-0.5 text-[11px] font-semibold"
                  style={{ color: colors.accent }}
                >
                  {allVisibleSelected ? "Batal Pilih Semua" : "Pilih Semua"}
                </Text>
              </Pressable>
            </View>
          </View>

          <AnimatedPressable
            pressScale={0.96}
            disabled={selectedSummary.count === 0}
            onPress={handleConfirmBatchDelete}
            className="flex-row items-center rounded-xl px-4 py-2.5"
            style={{
              backgroundColor:
                selectedSummary.count > 0 ? colors.expense : colors.surfaceSecondary,
              opacity: selectedSummary.count > 0 ? 1 : 0.6,
            }}
            accessibilityLabel={`Hapus ${selectedSummary.count} transaksi`}
          >
            <Trash2
              size={15}
              color={
                selectedSummary.count > 0 ? colors.accentText : colors.muted
              }
            />
            <Text
              className="ml-1.5 text-xs font-bold"
              style={{
                color:
                  selectedSummary.count > 0 ? colors.accentText : colors.muted,
              }}
            >
              Hapus ({selectedSummary.count})
            </Text>
          </AnimatedPressable>
        </View>
      ) : null}

      {/* Month & Year Picker Modal */}
      <MonthYearPickerModal
        visible={periodPickerOpen}
        yearMonth={yearMonth}
        mode={
          viewMode === "calendar" && calendarScope === "month"
            ? "year-only"
            : "month-year"
        }
        onClose={() => setPeriodPickerOpen(false)}
        onSelect={(nextYm) => {
          setYearMonth(nextYm);
          if (!selectedDate.startsWith(nextYm)) {
            setSelectedDate(`${nextYm}-01`);
          }
        }}
      />

      {/* Single Delete Dialog — Shocked Cat */}
      <MeowConfirmDialog
        visible={pendingSingleDelete !== null}
        cat="cat_shocked_white"
        title="Hapus Transaksi?"
        message={
          pendingSingleDelete
            ? `Hapus "${pendingSingleDelete.title}" (${pendingSingleDelete.type === "INCOME" ? "+" : "-"}${formatIdr(pendingSingleDelete.amount)})?`
            : ""
        }
        confirmLabel="Ya, Hapus"
        onCancel={() => setPendingSingleDelete(null)}
        onConfirm={executeSingleDelete}
      />

      {/* Batch Delete Dialog — Dramatic X-X Cat */}
      <MeowConfirmDialog
        visible={confirmBatchDeleteOpen}
        cat="cat_dead_orange"
        title={`Hapus ${selectedSummary.count} Transaksi?`}
        message={`Total ${formatIdr(selectedSummary.totalAmount)} akan dihapus permanen beserta foto nota yang tidak dipakai lagi.`}
        confirmLabel={`Hapus (${selectedSummary.count})`}
        onCancel={() => setConfirmBatchDeleteOpen(false)}
        onConfirm={executeBatchDelete}
      />

      {/* Detail & Edit Transaction Modal */}
      <TransactionEditModal
        transaction={editingTx}
        categories={categories}
        onClose={() => setEditingTx(null)}
        onSaved={loadHistory}
      />

      {/* Fullscreen Receipt Preview Modal */}
      <Modal
        visible={previewUri !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/90 px-4">
          <Pressable
            onPress={() => setPreviewUri(null)}
            className="absolute right-5 top-12 z-10 rounded-full border border-border bg-card p-2.5"
          >
            <X size={20} color={colors.text} />
          </Pressable>
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={{ width: "100%", height: "75%" }}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
