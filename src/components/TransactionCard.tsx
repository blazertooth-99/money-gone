import { View, Text, Pressable } from "react-native";
import { Image } from "expo-image";
import { Receipt } from "lucide-react-native";
import type { TransactionRow } from "@/db";
import { resolveReceiptUri } from "@/services/receiptStorage";
import { formatIdr } from "@/utils/format";

interface TransactionCardProps {
  item: TransactionRow;
  categoryName: string;
  onPressReceipt?: (uri: string) => void;
  onLongPress?: (item: TransactionRow) => void;
}

export function TransactionCard({
  item,
  categoryName,
  onPressReceipt,
  onLongPress,
}: TransactionCardProps) {
  const isIncome = item.type === "INCOME";
  const resolvedReceipt = resolveReceiptUri(item.receiptUri);

  return (
    <Pressable
      onLongPress={() => onLongPress?.(item)}
      className="mb-2.5 flex-row items-center rounded-2xl border border-brand-border bg-brand-surface p-3.5 active:opacity-80"
    >
      {resolvedReceipt ? (
        <Pressable
          onPress={() => onPressReceipt?.(resolvedReceipt)}
          className="mr-3 overflow-hidden rounded-xl border border-brand-border bg-brand-card"
        >
          <Image
            source={{ uri: resolvedReceipt }}
            style={{ width: 46, height: 46 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={item.id}
          />
        </Pressable>
      ) : (
        <View className="mr-3 h-[46px] w-[46px] items-center justify-center rounded-xl bg-brand-card">
          <Receipt size={18} color="#94A3B8" />
        </View>
      )}

      <View className="flex-1 pr-2">
        <Text
          className="text-base font-semibold text-brand-text"
          numberOfLines={1}
        >
          {item.title}
        </Text>
        <Text className="mt-0.5 text-xs text-brand-muted" numberOfLines={1}>
          {categoryName} • {item.transactionDate.slice(0, 16)}
        </Text>
        {item.adminFee > 0 ? (
          <Text className="mt-0.5 text-[11px] text-brand-warn">
            Admin: {formatIdr(item.adminFee)}
          </Text>
        ) : null}
      </View>

      <View className="items-end">
        <Text
          className={`text-base font-bold ${
            isIncome ? "text-brand-accent" : "text-brand-danger"
          }`}
        >
          {isIncome ? "+" : "-"}
          {formatIdr(item.amount)}
        </Text>
        <Text className="mt-0.5 text-[10px] uppercase tracking-wider text-brand-muted">
          {item.inputSource.replace("_", " ")}
        </Text>
      </View>
    </Pressable>
  );
}
