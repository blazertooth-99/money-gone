import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Check, MoreVertical } from "lucide-react-native";
import { AnimatedPressable, Badge } from "panelui-native";
import type { InputSource, TransactionRow } from "@/db";
import { resolveReceiptUri } from "@/services/receiptStorage";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatIdr, formatTimeShort } from "@/utils/format";

interface TransactionCardProps {
  item: TransactionRow;
  categoryName: string;
  categoryIcon?: string | null;
  compactTime?: boolean;
  selectionMode?: boolean;
  selected?: boolean;
  onPress?: (item: TransactionRow) => void;
  onPressMenu?: (item: TransactionRow) => void;
  onPressReceipt?: (uri: string) => void;
  onLongPress?: (item: TransactionRow) => void;
}

export function getSourceBadgeMeta(
  source: InputSource
): { label: string; tone: "warm" | "teal" } {
  switch (source) {
    case "VOICE":
      return { label: "VOICE", tone: "warm" };
    case "MANUAL":
      return { label: "MANUAL", tone: "warm" };
    case "OCR_PHYSICAL":
    case "OCR_MARKETPLACE":
      return { label: "OCR", tone: "warm" };
    case "SHARE_INTENT":
      return { label: "TRANSFER", tone: "teal" };
    case "NOTIFICATION_AUTO":
      return { label: "AUTO", tone: "teal" };
    default:
      return { label: "MANUAL", tone: "warm" };
  }
}

export function TransactionCard({
  item,
  categoryName,
  categoryIcon,
  compactTime = false,
  selectionMode = false,
  selected = false,
  onPress,
  onPressMenu,
  onPressReceipt,
  onLongPress,
}: TransactionCardProps) {
  const { colors } = useAppTheme();
  const isIncome = item.type === "INCOME";
  const resolvedReceipt = resolveReceiptUri(item.receiptUri);
  const badge = getSourceBadgeMeta(item.inputSource);
  const timeText = compactTime
    ? formatTimeShort(item.transactionDate)
    : item.transactionDate.slice(0, 16);

  return (
    <AnimatedPressable
      pressScale={0.985}
      onPress={() => onPress?.(item)}
      onLongPress={() => onLongPress?.(item)}
      className="mb-2.5 flex-row items-center rounded-2xl border bg-card px-3.5 py-3"
      style={{
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: selected ? colors.incomeSoft : colors.card,
      }}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${isIncome ? "pemasukan" : "pengeluaran"} ${formatIdr(item.amount)}`}
    >
      {selectionMode ? (
        <View
          className="mr-3 h-6 w-6 items-center justify-center rounded-lg border"
          style={{
            backgroundColor: selected ? colors.accent : colors.surface,
            borderColor: selected ? colors.accent : colors.borderStrong,
          }}
        >
          {selected ? (
            <Check size={14} color={colors.accentText} strokeWidth={2.8} />
          ) : null}
        </View>
      ) : null}

      {resolvedReceipt ? (
        <Pressable
          onPress={() => {
            if (selectionMode) {
              onPress?.(item);
            } else {
              onPressReceipt?.(resolvedReceipt);
            }
          }}
          className="mr-3 overflow-hidden rounded-xl border border-border bg-surface-secondary"
        >
          <Image
            source={{ uri: resolvedReceipt }}
            style={{ width: 44, height: 44 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={item.id}
          />
        </Pressable>
      ) : (
        <View
          className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-border"
          style={{
            backgroundColor: isIncome
              ? colors.incomeSoft
              : colors.surfaceSecondary,
          }}
        >
          <CategoryIcon
            name={categoryIcon}
            size={19}
            color={isIncome ? colors.income : colors.text}
          />
        </View>
      )}

      <View className="flex-1 pr-2">
        <Text
          className="text-[15px] font-semibold text-foreground"
          numberOfLines={1}
        >
          {item.title}
        </Text>
        <Text
          className="mt-0.5 text-xs text-muted-foreground"
          numberOfLines={1}
        >
          {categoryName} • {timeText}
        </Text>
        {item.adminFee > 0 ? (
          <Text
            className="mt-0.5 text-[11px] font-medium"
            style={{
              color: colors.warning,
              fontVariant: ["tabular-nums"],
            }}
          >
            Admin {formatIdr(item.adminFee)}
          </Text>
        ) : null}
      </View>

      <View className="items-end">
        <Text
          className="text-[15px] font-bold"
          style={{
            color: isIncome ? colors.income : colors.expense,
            fontVariant: ["tabular-nums"],
          }}
        >
          {isIncome ? "+" : "-"}
          {formatIdr(item.amount)}
        </Text>
        <View className="mt-1.5">
          <Badge
            size="xs"
            variant={badge.tone === "teal" ? "info" : "warning"}
            className="rounded-md px-1.5 py-0.5"
            style={{
              backgroundColor:
                badge.tone === "teal" ? colors.badgeTealBg : colors.badgeWarmBg,
            }}
            labelClassName="text-[9px] font-bold tracking-wider"
          >
            <Text
              style={{
                fontSize: 9,
                fontWeight: "700",
                letterSpacing: 0.6,
                color:
                  badge.tone === "teal"
                    ? colors.badgeTealText
                    : colors.badgeWarmText,
              }}
            >
              {badge.label}
            </Text>
          </Badge>
        </View>
      </View>

      {!selectionMode && onPressMenu ? (
        <Pressable
          onPress={() => onPressMenu(item)}
          hitSlop={10}
          className="ml-2 h-9 w-7 items-center justify-center rounded-lg"
          accessibilityLabel={`Menu aksi untuk ${item.title}`}
          accessibilityRole="button"
        >
          <MoreVertical size={16} color={colors.muted} />
        </Pressable>
      ) : null}
    </AnimatedPressable>
  );
}
