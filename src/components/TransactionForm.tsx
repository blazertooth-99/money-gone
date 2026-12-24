import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import Animated, { FadeIn } from "react-native-reanimated";
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronRight,
  Trash2,
  X,
} from "lucide-react-native";
import { AnimatedPressable, Button, Card } from "panelui-native";
import type { CategoryRow, TransactionType } from "@/db";
import { formatIsoDateTime } from "@/db";
import { resolveReceiptUri } from "@/services/receiptStorage";
import { getCategoryCatMeta } from "@/constants/catAssets";
import { CatSticker } from "@/components/CatSticker";
import { SimpleDatePickerModal } from "@/components/SimpleDatePickerModal";
import { useAppTheme } from "@/theme/ThemeProvider";
import {
  formatDisplayDateTime,
  formatIdr,
  parseDigitsToInteger,
} from "@/utils/format";

export interface TransactionFormValues {
  type: TransactionType;
  amount: number;
  adminFee: number;
  title: string;
  categoryId: string | null;
  notes: string;
  transactionDate: string;
  receiptUri: string | null;
}

interface TransactionFormProps {
  categories: readonly CategoryRow[];
  initialValues?: Partial<TransactionFormValues>;
  possibleInternalTransfer?: boolean;
  submitLabel?: string;
  onSubmit: (values: TransactionFormValues) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onUserEdit?: () => void;
  secondaryAction?: {
    label: string;
    destructive?: boolean;
    onPress: () => void;
  };
}

const ISO_DATE_PREFIX_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])/;

export function TransactionForm({
  categories,
  initialValues,
  possibleInternalTransfer = false,
  submitLabel = "Simpan Transaksi",
  onSubmit,
  onDirtyChange,
  onUserEdit,
  secondaryAction,
}: TransactionFormProps) {
  const { colors } = useAppTheme();
  const [type, setType] = useState<TransactionType>(
    initialValues?.type ?? "EXPENSE"
  );
  const [amountText, setAmountText] = useState(
    initialValues?.amount ? String(initialValues.amount) : ""
  );
  const [adminFeeText, setAdminFeeText] = useState(
    initialValues?.adminFee ? String(initialValues.adminFee) : ""
  );
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(
    initialValues?.categoryId ?? null
  );
  const [notes, setNotes] = useState(initialValues?.notes ?? "");
  const [transactionDate, setTransactionDate] = useState(
    initialValues?.transactionDate ?? formatIsoDateTime()
  );
  const [receiptUri, setReceiptUri] = useState<string | null>(
    initialValues?.receiptUri ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Auto-dismiss validation errors after 4 seconds so errors never get stuck
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!onDirtyChange || !initialValues) return;
    const initType = initialValues.type ?? "EXPENSE";
    const initAmount = initialValues.amount ? String(initialValues.amount) : "";
    const initAdmin = initialValues.adminFee ? String(initialValues.adminFee) : "";
    const initTitle = initialValues.title ?? "";
    const initCat = initialValues.categoryId ?? null;
    const initNotes = initialValues.notes ?? "";
    const initDate = initialValues.transactionDate ?? "";
    const initReceipt = initialValues.receiptUri ?? null;

    const dirty =
      type !== initType ||
      amountText !== initAmount ||
      adminFeeText !== initAdmin ||
      title !== initTitle ||
      categoryId !== initCat ||
      notes !== initNotes ||
      (initDate !== "" && transactionDate !== initDate) ||
      receiptUri !== initReceipt;

    onDirtyChange(dirty);
  }, [
    onDirtyChange,
    initialValues,
    type,
    amountText,
    adminFeeText,
    title,
    categoryId,
    notes,
    transactionDate,
    receiptUri,
  ]);

  useEffect(() => {
    if (!initialValues) return;
    setError(null);
    if (initialValues.type) setType(initialValues.type);
    if (initialValues.amount !== undefined) {
      setAmountText(initialValues.amount > 0 ? String(initialValues.amount) : "");
    }
    if (initialValues.adminFee !== undefined) {
      setAdminFeeText(
        initialValues.adminFee > 0 ? String(initialValues.adminFee) : ""
      );
    }
    if (initialValues.title !== undefined) setTitle(initialValues.title);
    if (initialValues.categoryId !== undefined) {
      setCategoryId(initialValues.categoryId);
    }
    if (initialValues.notes !== undefined) setNotes(initialValues.notes);
    if (initialValues.transactionDate !== undefined) {
      setTransactionDate(initialValues.transactionDate);
    }
    if (initialValues.receiptUri !== undefined) {
      setReceiptUri(initialValues.receiptUri);
    }
  }, [initialValues]);

  const filteredCategories = categories.filter((c) => c.type === type);
  const resolvedPreview = resolveReceiptUri(receiptUri);
  const numericAmount = parseDigitsToInteger(amountText);
  const numericAdminFee = parseDigitsToInteger(adminFeeText);

  const clearErrorAndNotify = () => {
    if (error) setError(null);
    onUserEdit?.();
  };

  const handleSave = () => {
    if (numericAmount <= 0) {
      setError("Nominal harus lebih besar dari Rp 0.");
      return;
    }
    const trimmedDate = transactionDate.trim() || formatIsoDateTime();
    if (!ISO_DATE_PREFIX_REGEX.test(trimmedDate)) {
      setError("Format tanggal tidak valid. Pilih tanggal lewat kalender.");
      return;
    }
    setError(null);
    const fallbackCat =
      filteredCategories.find((c) => c.id === categoryId)?.id ??
      filteredCategories[0]?.id ??
      null;

    const normalizedDate =
      trimmedDate.length === 10 ? `${trimmedDate} 12:00:00` : trimmedDate;

    onSubmit({
      type,
      amount: numericAmount,
      adminFee: numericAdminFee,
      title: title.trim() || "Transaksi",
      categoryId: fallbackCat,
      notes: notes.trim(),
      transactionDate: normalizedDate,
      receiptUri,
    });
  };

  return (
    <View>
      {possibleInternalTransfer ? (
        <View
          className="mb-4 flex-row items-center rounded-2xl border p-3.5"
          style={{
            backgroundColor: colors.warningSoft,
            borderColor: colors.warning,
          }}
        >
          <AlertTriangle size={18} color={colors.warning} />
          <Text
            className="ml-2.5 flex-1 text-xs leading-4 font-medium"
            style={{ color: colors.badgeWarmText }}
          >
            Terdeteksi kemungkinan transfer internal (Bank ↔ E-Wallet). Pastikan
            tidak tercatat ganda.
          </Text>
        </View>
      ) : null}

      {/* Type Switch: Pengeluaran / Pemasukan with expressive cats */}
      <View
        className="mb-4 flex-row rounded-2xl border border-border p-1"
        style={{ backgroundColor: colors.surface }}
      >
        <AnimatedPressable
          pressScale={0.98}
          onPress={() => {
            setType("EXPENSE");
            clearErrorAndNotify();
          }}
          className="flex-1 flex-row items-center justify-center rounded-xl py-2.5"
          style={
            type === "EXPENSE" ? { backgroundColor: colors.expense } : undefined
          }
        >
          <CatSticker name="cat_sad_cream" size={20} style={{ marginRight: 6 }} />
          <Text
            className="text-sm font-bold"
            style={{
              color: type === "EXPENSE" ? colors.accentText : colors.muted,
            }}
          >
            Pengeluaran
          </Text>
        </AnimatedPressable>
        <AnimatedPressable
          pressScale={0.98}
          onPress={() => {
            setType("INCOME");
            clearErrorAndNotify();
          }}
          className="flex-1 flex-row items-center justify-center rounded-xl py-2.5"
          style={
            type === "INCOME" ? { backgroundColor: colors.income } : undefined
          }
        >
          <CatSticker name="cat_love_yellow" size={20} style={{ marginRight: 6 }} />
          <Text
            className="text-sm font-bold"
            style={{
              color: type === "INCOME" ? colors.accentText : colors.muted,
            }}
          >
            Pemasukan
          </Text>
        </AnimatedPressable>
      </View>

      {/* Nominal Card with Peeking Cat perched on top-right edge */}
      <View className="relative">
        <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Nominal (IDR)
        </Text>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -2,
            right: 12,
            zIndex: 10,
          }}
        >
          <CatSticker
            name={type === "INCOME" ? "cat_starry_yellow" : "cat_peeking_grey"}
            size={40}
            animate="bob"
          />
        </View>
        <Card className="mb-4 px-4 py-3.5 shadow-none">
          <View className="flex-row items-center">
            <Text
              className="mr-1.5 text-2xl font-extrabold text-muted-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              Rp
            </Text>
            <TextInput
              value={amountText}
              onChangeText={(t) => {
                setAmountText(t.replace(/[^\d]/g, ""));
                clearErrorAndNotify();
              }}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={colors.muted}
              className="flex-1 text-2xl font-extrabold text-foreground"
              style={{ fontVariant: ["tabular-nums"], paddingRight: 44 }}
            />
          </View>
          {numericAmount > 0 ? (
            <Text
              className="mt-1 text-xs font-semibold"
              style={{
                color: type === "INCOME" ? colors.income : colors.expense,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatIdr(numericAmount)}
            </Text>
          ) : null}
        </Card>
      </View>

      {/* Merchant + Biaya Admin */}
      <View className="mb-4 flex-row gap-3">
        <View className="flex-1">
          <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Merchant / Judul
          </Text>
          <TextInput
            value={title}
            onChangeText={(t) => {
              setTitle(t);
              clearErrorAndNotify();
            }}
            placeholder="Contoh: Kopi Kenangan"
            placeholderTextColor={colors.muted}
            className="rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground"
          />
        </View>
        <View className="w-32">
          <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Biaya Admin
          </Text>
          <TextInput
            value={adminFeeText}
            onChangeText={(t) => {
              setAdminFeeText(t.replace(/[^\d]/g, ""));
              clearErrorAndNotify();
            }}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor={colors.muted}
            className="rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground"
            style={{ fontVariant: ["tabular-nums"] }}
          />
        </View>
      </View>

      {/* Kategori Pills */}
      <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Kategori
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-4"
      >
        <View className="flex-row gap-2">
          {filteredCategories.map((cat) => {
            const active = categoryId === cat.id;
            const catMeta = getCategoryCatMeta(cat.icon, cat.type);
            return (
              <AnimatedPressable
                key={cat.id}
                pressScale={0.96}
                onPress={() => {
                  setCategoryId(cat.id);
                  clearErrorAndNotify();
                }}
                className="flex-row items-center rounded-full border px-3 py-1.5"
                style={{
                  backgroundColor: active
                    ? colors.primary
                    : colors.tints[catMeta.tint],
                  borderColor: active ? colors.primary : colors.border,
                }}
              >
                <CatSticker name={catMeta.cat} size={20} />
                <Text
                  className="ml-1.5 text-xs font-bold"
                  style={{
                    color: active ? colors.primaryText : colors.text,
                  }}
                >
                  {cat.name}
                </Text>
              </AnimatedPressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Tanggal & Waktu — Interactive DatePicker Trigger */}
      <Text className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Tanggal &amp; Waktu
      </Text>
      <AnimatedPressable
        pressScale={0.985}
        onPress={() => setDatePickerOpen(true)}
        className="mb-4 flex-row items-center justify-between rounded-xl border border-border bg-card px-3.5 py-3"
        accessibilityRole="button"
        accessibilityLabel="Pilih tanggal dan waktu transaksi"
      >
        <View className="flex-row items-center flex-1">
          <View className="mr-2.5 h-8 w-8 items-center justify-center rounded-lg bg-surface-secondary">
            <Calendar size={15} color={colors.accent} />
          </View>
          <View className="flex-1">
            <Text
              className="text-sm font-semibold text-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatDisplayDateTime(transactionDate)}
            </Text>
            <Text
              className="text-[11px] text-muted-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {transactionDate}
            </Text>
          </View>
        </View>
        <ChevronRight size={16} color={colors.muted} />
      </AnimatedPressable>

      {/* Catatan */}
      <View className="mb-1.5 flex-row items-center justify-between">
        <Text className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Catatan
        </Text>
        {notes.length > 0 ? (
          <Pressable
            onPress={() => {
              setNotes("");
              clearErrorAndNotify();
            }}
            hitSlop={8}
            className="flex-row items-center"
          >
            <X size={12} color={colors.muted} />
            <Text className="ml-0.5 text-[11px] font-medium text-muted-foreground">
              Bersihkan
            </Text>
          </Pressable>
        ) : null}
      </View>
      <TextInput
        value={notes}
        onChangeText={(t) => {
          setNotes(t);
          clearErrorAndNotify();
        }}
        multiline
        numberOfLines={2}
        placeholder="Opsional..."
        placeholderTextColor={colors.muted}
        className="mb-4 rounded-xl border border-border bg-card px-3.5 py-3 text-sm text-foreground"
      />

      {resolvedPreview ? (
        <Card className="mb-4 overflow-hidden shadow-none">
          <Image
            source={{ uri: resolvedPreview }}
            style={{ width: "100%", height: 180 }}
            contentFit="contain"
          />
        </Card>
      ) : null}

      {error ? (
        <Animated.View
          entering={FadeIn.duration(150)}
          className="mb-3 flex-row items-center justify-between rounded-xl border px-3 py-2.5"
          style={{
            backgroundColor: colors.expenseSoft,
            borderColor: colors.expense,
          }}
        >
          <Text
            className="flex-1 pr-2 text-xs font-semibold"
            style={{ color: colors.expense }}
          >
            {error}
          </Text>
          <Pressable onPress={() => setError(null)} hitSlop={8}>
            <X size={14} color={colors.expense} />
          </Pressable>
        </Animated.View>
      ) : null}

      <Button
        onPress={handleSave}
        size="lg"
        fullWidth
        className="rounded-2xl border-0"
        style={{ backgroundColor: colors.accent }}
        startContent={
          <Check size={18} color={colors.accentText} strokeWidth={2.4} />
        }
      >
        <Text
          className="text-base font-bold"
          style={{ color: colors.accentText }}
        >
          {submitLabel}
        </Text>
      </Button>

      {secondaryAction ? (
        <Button
          onPress={secondaryAction.onPress}
          size="md"
          variant="outline"
          fullWidth
          className="mt-3 rounded-2xl shadow-none"
          style={
            secondaryAction.destructive
              ? {
                  backgroundColor: colors.expenseSoft,
                  borderColor: colors.expense,
                }
              : {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }
          }
          startContent={
            secondaryAction.destructive ? (
              <Trash2 size={16} color={colors.expense} />
            ) : undefined
          }
        >
          <Text
            className="text-sm font-bold"
            style={{
              color: secondaryAction.destructive ? colors.expense : colors.text,
            }}
          >
            {secondaryAction.label}
          </Text>
        </Button>
      ) : null}

      <SimpleDatePickerModal
        visible={datePickerOpen}
        value={transactionDate}
        onClose={() => setDatePickerOpen(false)}
        onConfirm={(iso) => {
          setTransactionDate(iso);
          clearErrorAndNotify();
        }}
      />
    </View>
  );
}
