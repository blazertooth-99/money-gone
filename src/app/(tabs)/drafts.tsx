import { useCallback, useEffect, useState } from "react";
import { View, Text, Pressable, AppState } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { AlertTriangle, Check, RefreshCw, X } from "lucide-react-native";
import {
  getAllCategories,
  getTransactionsByStatus,
  updateTransactionStatus,
  type TransactionRow,
} from "@/db";
import { detectInternalTransfer } from "@/parsers";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { formatIdr } from "@/utils/format";

export default function DraftsScreen() {
  const [drafts, setDrafts] = useState<TransactionRow[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState(false);

  const loadAndSync = useCallback(() => {
    setRefreshing(true);
    try {
      ingestPendingNotifications();
      const cats = getAllCategories();
      const map: Record<string, string> = {};
      for (const c of cats) map[c.id] = c.name;
      setCategoryMap(map);
      setDrafts(getTransactionsByStatus("DRAFT", 200));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAndSync();
    }, [loadAndSync])
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        loadAndSync();
      }
    });
    return () => sub.remove();
  }, [loadAndSync]);

  const handleConfirm = (id: string) => {
    updateTransactionStatus(id, "CONFIRMED");
    setDrafts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleIgnore = (id: string) => {
    updateTransactionStatus(id, "IGNORED");
    setDrafts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <SafeAreaView className="flex-1 bg-brand-bg" edges={["top"]}>
      <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
        <View>
          <Text className="text-xl font-bold text-brand-text">
            Draf Notifikasi
          </Text>
          <Text className="text-xs text-brand-muted">
            Konfirmasi atau abaikan sebelum masuk saldo utama
          </Text>
        </View>
        <Pressable
          onPress={loadAndSync}
          className="flex-row items-center rounded-xl border border-brand-border bg-brand-surface px-3 py-2 active:opacity-75"
        >
          <RefreshCw size={14} color="#10B981" />
          <Text className="ml-1.5 text-xs font-semibold text-brand-text">
            Sync
          </Text>
        </Pressable>
      </View>

      <View className="flex-1 px-5">
        <FlashList
          data={drafts}
          keyExtractor={(item) => item.id}
          estimatedItemSize={132}
          refreshing={refreshing}
          onRefresh={loadAndSync}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListEmptyComponent={
            <View className="mt-10 items-center rounded-2xl border border-dashed border-brand-border px-6 py-12">
              <Text className="text-center text-sm text-brand-muted">
                Tidak ada draf tertunda. Notifikasi dari 5 aplikasi whitelist
                akan muncul di sini secara otomatis.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isIncome = item.type === "INCOME";
            const isPossibleInternal = detectInternalTransfer(
              `${item.title} ${item.notes}`,
              item.sourceApp
            );
            const catName =
              (item.categoryId ? categoryMap[item.categoryId] : undefined) ??
              "Lainnya";

            return (
              <View className="mb-3 rounded-2xl border border-brand-border bg-brand-surface p-4">
                {isPossibleInternal ? (
                  <View className="mb-2.5 flex-row items-center self-start rounded-full border border-brand-warn/40 bg-brand-warn/15 px-2.5 py-1">
                    <AlertTriangle size={12} color="#F59E0B" />
                    <Text className="ml-1.5 text-[11px] font-bold text-brand-warn">
                      Possible Internal Transfer
                    </Text>
                  </View>
                ) : null}

                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text
                      className="text-base font-bold text-brand-text"
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text className="mt-0.5 text-xs text-brand-muted">
                      {catName} • {item.transactionDate.slice(0, 16)}
                    </Text>
                  </View>
                  <Text
                    className={`text-base font-extrabold ${
                      isIncome ? "text-brand-accent" : "text-brand-danger"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatIdr(item.amount)}
                  </Text>
                </View>

                {item.notes ? (
                  <Text
                    className="mt-2 text-xs leading-4 text-brand-muted"
                    numberOfLines={2}
                  >
                    {item.notes}
                  </Text>
                ) : null}

                <View className="mt-3.5 flex-row gap-2.5">
                  <Pressable
                    onPress={() => handleConfirm(item.id)}
                    className="flex-1 flex-row items-center justify-center rounded-xl bg-brand-accent py-2.5 active:opacity-80"
                  >
                    <Check size={15} color="#0B1120" />
                    <Text className="ml-1.5 text-xs font-bold text-brand-bg">
                      Konfirmasi
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleIgnore(item.id)}
                    className="flex-1 flex-row items-center justify-center rounded-xl border border-brand-border bg-brand-card py-2.5 active:opacity-80"
                  >
                    <X size={15} color="#94A3B8" />
                    <Text className="ml-1.5 text-xs font-semibold text-brand-muted">
                      Abaikan
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}
