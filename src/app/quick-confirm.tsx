import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useShareIntentContext } from "expo-share-intent";
import {
  getAllCategories,
  insertTransaction,
  type CategoryRow,
} from "@/db";
import { parseReceiptText } from "@/parsers";
import { scanReceiptFromImage } from "@/services/ocrService";
import {
  TransactionForm,
  type TransactionFormValues,
} from "@/components/TransactionForm";

export default function QuickConfirmScreen() {
  const { shareIntent, resetShareIntent } = useShareIntentContext();
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [possibleInternal, setPossibleInternal] = useState(false);
  const [prefill, setPrefill] = useState<
    Partial<TransactionFormValues> | undefined
  >(undefined);

  const sharedFile = shareIntent.files?.[0];
  const sharedText = shareIntent.text?.trim() ?? "";

  useEffect(() => {
    const cats = getAllCategories();
    setCategories(cats);

    let cancelled = false;

    async function processShareIntent() {
      if (sharedFile?.path) {
        setLoading(true);
        setStatusNote("Mengompresi bukti transfer & membaca teks (OCR)...");
        const ocr = await scanReceiptFromImage(sharedFile.path, {
          inputSourceOverride: "SHARE_INTENT",
          categories: cats,
        });
        if (cancelled) return;

        if (ocr.parsed) {
          setPossibleInternal(ocr.parsed.possibleInternalTransfer);
          setPrefill({
            type: ocr.parsed.type,
            amount: ocr.parsed.amount,
            adminFee: ocr.parsed.adminFee,
            title: ocr.parsed.title,
            categoryId: ocr.parsed.categoryId,
            notes: ocr.parsed.notes,
            receiptUri: ocr.savedReceipt?.relativePath ?? null,
          });
          setStatusNote(
            ocr.fallbackManual
              ? "Bukti tersimpan, nominal belum terbaca. Silakan lengkapi manual."
              : "Bukti berhasil dipindai. Periksa lalu konfirmasi."
          );
        } else {
          setPrefill({
            receiptUri: ocr.savedReceipt?.relativePath ?? null,
          });
          setStatusNote(
            ocr.error ?? "OCR gagal. Silakan lengkapi transaksi secara manual."
          );
        }
        setLoading(false);
        return;
      }

      if (sharedText.length > 0) {
        const parsed = parseReceiptText(sharedText, {
          inputSourceOverride: "SHARE_INTENT",
          categories: cats,
        });
        setPossibleInternal(parsed.possibleInternalTransfer);
        setPrefill({
          type: parsed.type,
          amount: parsed.amount,
          adminFee: parsed.adminFee,
          title: parsed.title,
          categoryId: parsed.categoryId,
          notes: parsed.notes,
        });
        setStatusNote(
          parsed.amount > 0
            ? "Teks berhasil diparsing. Periksa lalu konfirmasi."
            : "Nominal belum terdeteksi dari teks. Lengkapi manual."
        );
      }
    }

    processShareIntent();
    return () => {
      cancelled = true;
    };
  }, [sharedFile?.path, sharedText]);

  const handleClose = () => {
    resetShareIntent(true);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const handleSave = (values: TransactionFormValues) => {
    insertTransaction({
      ...values,
      inputSource: "SHARE_INTENT",
      status: "CONFIRMED",
    });
    resetShareIntent(true);
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView className="flex-1 bg-brand-bg">
      <View className="flex-row items-center justify-between border-b border-brand-border px-5 py-4">
        <Text className="text-lg font-bold text-brand-text">
          Quick Confirmation
        </Text>
        <Pressable
          onPress={handleClose}
          className="rounded-lg bg-brand-card px-3 py-1.5 active:opacity-75"
        >
          <Text className="text-sm font-medium text-brand-muted">Tutup</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1 px-5 py-4" keyboardShouldPersistTaps="handled">
        {loading ? (
          <View className="mb-4 flex-row items-center rounded-xl border border-brand-accent/40 bg-brand-accent/10 p-3.5">
            <ActivityIndicator size="small" color="#10B981" />
            <Text className="ml-2.5 text-xs text-brand-accent">
              {statusNote ?? "Memproses..."}
            </Text>
          </View>
        ) : statusNote ? (
          <View className="mb-4 rounded-xl border border-brand-border bg-brand-surface p-3">
            <Text className="text-xs text-brand-muted">{statusNote}</Text>
          </View>
        ) : null}

        <View className="pb-10">
          <TransactionForm
            categories={categories}
            initialValues={prefill}
            possibleInternalTransfer={possibleInternal}
            submitLabel="Konfirmasi & Simpan"
            onSubmit={handleSave}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
