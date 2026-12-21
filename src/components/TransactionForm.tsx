import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView } from "react-native";
import { Image } from "expo-image";
import { AlertTriangle, Check } from "lucide-react-native";
import type { CategoryRow, TransactionType } from "@/db";
import { formatIsoDateTime } from "@/db";
import { resolveReceiptUri } from "@/services/receiptStorage";
import { formatIdr, parseDigitsToInteger } from "@/utils/format";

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
}

export function TransactionForm({
  categories,
  initialValues,
  possibleInternalTransfer = false,
  submitLabel = "Simpan Transaksi",
  onSubmit,
}: TransactionFormProps) {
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

  useEffect(() => {
    if (!initialValues) return;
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

  const handleSave = () => {
    if (numericAmount <= 0) {
      setError("Nominal harus lebih besar dari Rp 0.");
      return;
    }
    setError(null);
    const fallbackCat =
      filteredCategories.find((c) => c.id === categoryId)?.id ??
      filteredCategories[0]?.id ??
      null;

    onSubmit({
      type,
      amount: numericAmount,
      adminFee: numericAdminFee,
      title: title.trim() || "Transaksi",
      categoryId: fallbackCat,
      notes: notes.trim(),
      transactionDate: transactionDate.trim() || formatIsoDateTime(),
      receiptUri,
    });
  };

  return (
    <View>
      {possibleInternalTransfer ? (
        <View className="mb-4 flex-row items-center rounded-xl border border-brand-warn/40 bg-brand-warn/10 p-3">
          <AlertTriangle size={18} color="#F59E0B" />
          <Text className="ml-2.5 flex-1 text-xs leading-4 text-brand-warn">
            Terdeteksi kemungkinan transfer internal (Bank ↔ E-Wallet). Pastikan
            tidak tercatat ganda.
          </Text>
        </View>
      ) : null}

      <View className="mb-4 flex-row rounded-xl bg-brand-surface p-1">
        <Pressable
          onPress={() => setType("EXPENSE")}
          className={`flex-1 items-center rounded-lg py-2.5 ${
            type === "EXPENSE" ? "bg-brand-danger" : ""
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              type === "EXPENSE" ? "text-white" : "text-brand-muted"
            }`}
          >
            Pengeluaran
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setType("INCOME")}
          className={`flex-1 items-center rounded-lg py-2.5 ${
            type === "INCOME" ? "bg-brand-accent" : ""
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              type === "INCOME" ? "text-white" : "text-brand-muted"
            }`}
          >
            Pemasukan
          </Text>
        </Pressable>
      </View>

      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
        Nominal (IDR)
      </Text>
      <View className="mb-3 rounded-xl border border-brand-border bg-brand-surface px-4 py-3">
        <TextInput
          value={amountText}
          onChangeText={(t) => setAmountText(t.replace(/[^\d]/g, ""))}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor="#64748B"
          className="text-2xl font-extrabold text-brand-text"
        />
        {numericAmount > 0 ? (
          <Text className="mt-1 text-xs text-brand-accent">
            {formatIdr(numericAmount)}
          </Text>
        ) : null}
      </View>

      <View className="mb-3 flex-row gap-3">
        <View className="flex-1">
          <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Merchant / Judul
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Contoh: Kopi Kenangan"
            placeholderTextColor="#64748B"
            className="rounded-xl border border-brand-border bg-brand-surface px-3.5 py-3 text-sm text-brand-text"
          />
        </View>
        <View className="w-32">
          <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Biaya Admin
          </Text>
          <TextInput
            value={adminFeeText}
            onChangeText={(t) => setAdminFeeText(t.replace(/[^\d]/g, ""))}
            keyboardType="number-pad"
            placeholder="0"
            placeholderTextColor="#64748B"
            className="rounded-xl border border-brand-border bg-brand-surface px-3.5 py-3 text-sm text-brand-text"
          />
        </View>
      </View>

      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
        Kategori
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-3"
      >
        <View className="flex-row gap-2">
          {filteredCategories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategoryId(cat.id)}
                className={`rounded-full border px-3.5 py-2 ${
                  active
                    ? "border-brand-accent bg-brand-accent/20"
                    : "border-brand-border bg-brand-surface"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active ? "text-brand-accent" : "text-brand-muted"
                  }`}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
        Tanggal (ISO)
      </Text>
      <TextInput
        value={transactionDate}
        onChangeText={setTransactionDate}
        placeholder="YYYY-MM-DD HH:mm:ss"
        placeholderTextColor="#64748B"
        className="mb-3 rounded-xl border border-brand-border bg-brand-surface px-3.5 py-3 text-sm text-brand-text"
      />

      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
        Catatan
      </Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={2}
        placeholder="Opsional..."
        placeholderTextColor="#64748B"
        className="mb-4 rounded-xl border border-brand-border bg-brand-surface px-3.5 py-3 text-sm text-brand-text"
      />

      {resolvedPreview ? (
        <View className="mb-4 overflow-hidden rounded-xl border border-brand-border bg-brand-surface">
          <Image
            source={{ uri: resolvedPreview }}
            style={{ width: "100%", height: 180 }}
            contentFit="contain"
          />
        </View>
      ) : null}

      {error ? (
        <Text className="mb-3 text-xs font-medium text-brand-danger">
          {error}
        </Text>
      ) : null}

      <Pressable
        onPress={handleSave}
        className="flex-row items-center justify-center rounded-xl bg-brand-accent py-3.5 active:opacity-80"
      >
        <Check size={18} color="#0B1120" />
        <Text className="ml-2 text-base font-bold text-brand-bg">
          {submitLabel}
        </Text>
      </Pressable>
    </View>
  );
}
