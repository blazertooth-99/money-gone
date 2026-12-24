import { useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useShareIntentContext } from "expo-share-intent";
import { X } from "lucide-react-native";
import { AnimatedPressable } from "panelui-native";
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
import { useAppTheme } from "@/theme/ThemeProvider";

const ICON_M = require("../../assets/icon-m.png");

export default function QuickConfirmScreen() {
  const { colors } = useAppTheme();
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

        if (ocr.notReceipt) {
          setStatusNote(
            ocr.error ??
              "Gambar yang dibagikan tidak terdeteksi sebagai struk/bukti transaksi. Anda tetap dapat mengisi manual."
          );
          setLoading(false);
          return;
        }

        if (ocr.parsed) {
          setPossibleInternal(ocr.parsed.possibleInternalTransfer);
          setPrefill({
            type: ocr.parsed.type,
            amount: ocr.parsed.amount,
            adminFee: ocr.parsed.adminFee,
            title: ocr.parsed.title,
            categoryId: ocr.parsed.categoryId,
            notes: ocr.parsed.notes,
            transactionDate: ocr.parsed.transactionDate ?? undefined,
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
        <View className="flex-row items-center">
          <Image
            source={ICON_M}
            style={{ width: 24, height: 24, marginRight: 8 }}
            resizeMode="contain"
          />
          <Text className="text-lg font-extrabold text-foreground">
            Quick Confirmation
          </Text>
        </View>
        <AnimatedPressable
          pressScale={0.92}
          onPress={handleClose}
          className="flex-row items-center rounded-xl border border-border bg-card px-3 py-1.5"
        >
          <X size={15} color={colors.muted} />
          <Text className="ml-1 text-xs font-semibold text-muted-foreground">
            Tutup
          </Text>
        </AnimatedPressable>
      </View>

      <ScrollView
        className="flex-1 px-5 py-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View
            className="mb-4 flex-row items-center rounded-xl border p-3.5"
            style={{
              backgroundColor: colors.incomeSoft,
              borderColor: colors.accent,
            }}
          >
            <ActivityIndicator size="small" color={colors.accent} />
            <Text
              className="ml-2.5 text-xs font-semibold"
              style={{ color: colors.accent }}
            >
              {statusNote ?? "Memproses..."}
            </Text>
          </View>
        ) : statusNote ? (
          <View className="mb-4 rounded-xl border border-border bg-card p-3">
            <Text className="text-xs text-muted-foreground">{statusNote}</Text>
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
