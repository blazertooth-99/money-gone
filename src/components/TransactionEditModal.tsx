import { useCallback, useMemo, useState } from "react";
import { Alert, Modal, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { AnimatedPressable, Badge } from "panelui-native";
import {
  deleteTransactionsBatch,
  updateTransaction,
  type CategoryRow,
  type TransactionRow,
} from "@/db";
import { deleteReceiptFiles } from "@/services/receiptStorage";
import { CatSticker } from "@/components/CatSticker";
import { MeowConfirmDialog } from "@/components/MeowConfirmDialog";
import { getSourceBadgeMeta } from "@/components/TransactionCard";
import {
  TransactionForm,
  type TransactionFormValues,
} from "@/components/TransactionForm";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatIdr } from "@/utils/format";

interface TransactionEditModalProps {
  transaction: TransactionRow | null;
  categories: readonly CategoryRow[];
  onClose: () => void;
  onSaved: () => void;
}

export function TransactionEditModal({
  transaction,
  categories,
  onClose,
  onSaved,
}: TransactionEditModalProps) {
  const { colors } = useAppTheme();
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const initialValues = useMemo<Partial<TransactionFormValues> | undefined>(() => {
    if (!transaction) return undefined;
    return {
      type: transaction.type,
      amount: transaction.amount,
      adminFee: transaction.adminFee,
      title: transaction.title,
      categoryId: transaction.categoryId,
      notes: transaction.notes,
      transactionDate: transaction.transactionDate,
      receiptUri: transaction.receiptUri,
    };
  }, [transaction]);

  const handleRequestClose = useCallback(() => {
    if (!isDirty) {
      onClose();
      return;
    }
    Alert.alert("Buang perubahan?", "Perubahan yang belum disimpan akan hilang.", [
      { text: "Lanjut Edit", style: "cancel" },
      {
        text: "Buang",
        style: "destructive",
        onPress: () => {
          setIsDirty(false);
          onClose();
        },
      },
    ]);
  }, [isDirty, onClose]);

  const handleSubmit = (values: TransactionFormValues) => {
    if (!transaction) return;
    updateTransaction(transaction.id, {
      type: values.type,
      amount: values.amount,
      adminFee: values.adminFee,
      title: values.title,
      categoryId: values.categoryId,
      notes: values.notes,
      transactionDate: values.transactionDate,
      receiptUri: values.receiptUri,
    });
    setIsDirty(false);
    onSaved();
    onClose();
  };

  const executeDelete = async () => {
    if (!transaction) return;
    setConfirmDeleteOpen(false);
    const { orphanReceiptUris } = deleteTransactionsBatch([transaction.id]);
    if (orphanReceiptUris.length > 0) {
      await deleteReceiptFiles(orphanReceiptUris);
    }
    setIsDirty(false);
    onSaved();
    onClose();
  };

  const badge = transaction ? getSourceBadgeMeta(transaction.inputSource) : null;
  const deleteSign = transaction?.type === "INCOME" ? "+" : "-";

  return (
    <Modal
      visible={transaction !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleRequestClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View className="flex-row items-center justify-between border-b border-border px-5 py-3.5">
          <View className="flex-row items-center gap-2">
            <CatSticker name="cat_thinking_orange" size={28} />
            <Text className="text-lg font-extrabold tracking-tight text-foreground">
              Edit Transaksi
            </Text>
            {badge ? (
              <Badge
                size="xs"
                variant={badge.tone === "teal" ? "info" : "warning"}
                className="rounded-full px-2 py-0.5"
                style={{
                  backgroundColor:
                    badge.tone === "teal"
                      ? colors.badgeTealBg
                      : colors.badgeWarmBg,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    letterSpacing: 0.5,
                    color:
                      badge.tone === "teal"
                        ? colors.badgeTealText
                        : colors.badgeWarmText,
                  }}
                >
                  {badge.label}
                </Text>
              </Badge>
            ) : null}
          </View>

          <AnimatedPressable
            pressScale={0.92}
            onPress={handleRequestClose}
            className="flex-row items-center rounded-xl border border-border bg-card px-3 py-1.5"
            accessibilityLabel="Tutup edit transaksi"
          >
            <X size={15} color={colors.muted} />
            <Text className="ml-1 text-xs font-semibold text-muted-foreground">
              Tutup
            </Text>
          </AnimatedPressable>
        </View>

        {transaction ? (
          <ScrollView
            className="flex-1 px-5 py-4"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="pb-10">
              <TransactionForm
                key={transaction.id}
                categories={categories}
                initialValues={initialValues}
                submitLabel="Simpan Perubahan"
                onDirtyChange={setIsDirty}
                onSubmit={handleSubmit}
                secondaryAction={{
                  label: "Hapus Transaksi",
                  destructive: true,
                  onPress: () => setConfirmDeleteOpen(true),
                }}
              />
            </View>
          </ScrollView>
        ) : null}

        <MeowConfirmDialog
          visible={confirmDeleteOpen && transaction !== null}
          cat="cat_shocked_white"
          title="Hapus Transaksi?"
          message={
            transaction
              ? `Hapus "${transaction.title}" (${deleteSign}${formatIdr(transaction.amount)})? Catatan yang dihapus tidak dapat dikembalikan.`
              : ""
          }
          confirmLabel="Ya, Hapus"
          onCancel={() => setConfirmDeleteOpen(false)}
          onConfirm={executeDelete}
        />
      </SafeAreaView>
    </Modal>
  );
}
