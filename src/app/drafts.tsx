import { useCallback, useEffect, useState } from "react";
import { AppState, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  RefreshCw,
  X,
} from "lucide-react-native";
import { AnimatedPressable, Badge, Button, Card } from "panelui-native";
import {
  getAllCategories,
  getTransactionsByStatus,
  updateTransactionStatus,
  type TransactionRow,
} from "@/db";
import { detectInternalTransfer } from "@/parsers";
import { ingestPendingNotifications } from "@/services/notificationIngest";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatIdr } from "@/utils/format";

interface CategoryMeta {
  name: string;
  icon: string;
}

export default function DraftsScreen() {
  const { colors } = useAppTheme();
  const [drafts, setDrafts] = useState<TransactionRow[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, CategoryMeta>>(
    {}
  );
  const [refreshing, setRefreshing] = useState(false);

  const loadAndSync = useCallback(() => {
    setRefreshing(true);
    try {
      ingestPendingNotifications();
      const cats = getAllCategories();
      const map: Record<string, CategoryMeta> = {};
      for (const c of cats) map[c.id] = { name: c.name, icon: c.icon };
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

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/settings");
    }
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <View className="flex-row items-center justify-between px-5 pt-3 pb-3">
        <View className="flex-1 flex-row items-center pr-3">
          <AnimatedPressable
            pressScale={0.92}
            onPress={handleBack}
            className="mr-3 h-9 w-9 items-center justify-center rounded-xl border border-border bg-card"
            accessibilityLabel="Kembali ke Pengaturan"
          >
            <ArrowLeft size={17} color={colors.text} />
          </AnimatedPressable>
          <View className="flex-1">
            <Text className="text-lg font-extrabold tracking-tight text-foreground">
              Draf Notifikasi
            </Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              Konfirmasi atau abaikan sebelum masuk saldo utama
            </Text>
          </View>
        </View>
        <AnimatedPressable
          pressScale={0.94}
          onPress={loadAndSync}
          className="flex-row items-center rounded-xl border border-border bg-card px-3 py-2"
        >
          <RefreshCw size={14} color={colors.accent} />
          <Text className="ml-1.5 text-xs font-semibold text-foreground">
            Sync
          </Text>
        </AnimatedPressable>
      </View>

      <View className="flex-1 px-5">
        <FlashList
          data={drafts}
          keyExtractor={(item) => item.id}
          estimatedItemSize={148}
          refreshing={refreshing}
          onRefresh={loadAndSync}
          contentContainerStyle={{ paddingBottom: 28 }}
          ListEmptyComponent={
            <View className="mt-10 items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12">
              <Text className="text-center text-sm text-muted-foreground">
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
            const cat = item.categoryId
              ? categoryMap[item.categoryId]
              : undefined;

            return (
              <Card className="mb-3 p-4 shadow-none">
                {isPossibleInternal ? (
                  <View className="mb-2.5 self-start">
                    <Badge
                      size="sm"
                      variant="warning"
                      className="rounded-full border px-2.5 py-1"
                      style={{
                        backgroundColor: colors.warningSoft,
                        borderColor: colors.warning,
                      }}
                    >
                      <AlertTriangle size={12} color={colors.warning} />
                      <Text
                        className="ml-1 text-[11px] font-bold"
                        style={{ color: colors.badgeWarmText }}
                      >
                        Possible Internal Transfer
                      </Text>
                    </Badge>
                  </View>
                ) : null}

                <View className="flex-row items-start justify-between">
                  <View className="flex-1 flex-row items-center pr-3">
                    <View
                      className="mr-3 h-10 w-10 items-center justify-center rounded-xl border border-border"
                      style={{
                        backgroundColor: isIncome
                          ? colors.incomeSoft
                          : colors.surfaceSecondary,
                      }}
                    >
                      <CategoryIcon
                        name={cat?.icon}
                        size={17}
                        color={isIncome ? colors.income : colors.text}
                      />
                    </View>
                    <View className="flex-1">
                      <Text
                        className="text-[15px] font-bold text-foreground"
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text className="mt-0.5 text-xs text-muted-foreground">
                        {cat?.name ?? "Lainnya"} •{" "}
                        {item.transactionDate.slice(0, 16)}
                      </Text>
                    </View>
                  </View>

                  <Text
                    className="text-[15px] font-extrabold"
                    style={{
                      color: isIncome ? colors.income : colors.expense,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {isIncome ? "+" : "-"}
                    {formatIdr(item.amount)}
                  </Text>
                </View>

                {item.notes ? (
                  <Text
                    className="mt-2.5 text-xs leading-4 text-muted-foreground"
                    numberOfLines={2}
                  >
                    {item.notes}
                  </Text>
                ) : null}

                <View className="mt-3.5 flex-row gap-2.5">
                  <Button
                    size="sm"
                    onPress={() => handleConfirm(item.id)}
                    className="flex-1 rounded-xl border-0 shadow-none"
                    style={{ backgroundColor: colors.accent }}
                    startContent={<Check size={15} color={colors.accentText} />}
                  >
                    <Text
                      className="text-xs font-bold"
                      style={{ color: colors.accentText }}
                    >
                      Konfirmasi
                    </Text>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => handleIgnore(item.id)}
                    className="flex-1 rounded-xl border-border bg-surface shadow-none"
                    startContent={<X size={15} color={colors.muted} />}
                  >
                    <Text className="text-xs font-semibold text-muted-foreground">
                      Abaikan
                    </Text>
                  </Button>
                </View>
              </Card>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}
