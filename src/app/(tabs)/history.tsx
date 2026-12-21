import { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react-native";
import {
  deleteTransaction,
  getAllCategories,
  getConfirmedTransactionsByPeriod,
  type TransactionRow,
} from "@/db";
import { TransactionCard } from "@/components/TransactionCard";
import {
  formatMonthLabel,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/utils/format";

export default function HistoryScreen() {
  const [yearMonth, setYearMonth] = useState(getCurrentYearMonth);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<TransactionRow[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const loadHistory = useCallback(() => {
    const cats = getAllCategories();
    const map: Record<string, string> = {};
    for (const c of cats) map[c.id] = c.name;
    setCategoryMap(map);
    setItems(getConfirmedTransactionsByPeriod(yearMonth));
  }, [yearMonth]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (tx) =>
        tx.title.toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q) ||
        (tx.categoryId &&
          (categoryMap[tx.categoryId] ?? "").toLowerCase().includes(q))
    );
  }, [items, query, categoryMap]);

  const handleLongPress = (tx: TransactionRow) => {
    Alert.alert("Hapus Transaksi", `Hapus "${tx.title}" dari riwayat?`, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          deleteTransaction(tx.id);
          loadHistory();
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-brand-bg" edges={["top"]}>
      <View className="px-5 pt-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-xl font-bold text-brand-text">Riwayat</Text>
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

        <View className="mt-3 mb-3 flex-row items-center rounded-xl border border-brand-border bg-brand-surface px-3.5 py-2.5">
          <Search size={16} color="#94A3B8" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari merchant, kategori, atau catatan..."
            placeholderTextColor="#64748B"
            className="ml-2.5 flex-1 text-sm text-brand-text"
          />
          {query.length > 0 ? (
            <Pressable onPress={() => setQuery("")}>
              <X size={16} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="flex-1 px-5">
        <FlashList
          data={filtered}
          keyExtractor={(item) => item.id}
          estimatedItemSize={78}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={
            <View className="mt-10 items-center rounded-2xl border border-dashed border-brand-border py-12">
              <Text className="text-sm text-brand-muted">
                Tidak ada transaksi ditemukan.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TransactionCard
              item={item}
              categoryName={
                (item.categoryId ? categoryMap[item.categoryId] : undefined) ??
                "Lainnya"
              }
              onPressReceipt={(uri) => setPreviewUri(uri)}
              onLongPress={handleLongPress}
            />
          )}
        />
      </View>

      <Modal
        visible={previewUri !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/90 px-4">
          <Pressable
            onPress={() => setPreviewUri(null)}
            className="absolute right-5 top-12 z-10 rounded-full bg-brand-card p-2.5"
          >
            <X size={20} color="#F8FAFC" />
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
