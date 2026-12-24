import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSpeechRecognitionEvent } from "expo-speech-recognition";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import {
  Camera,
  Image as ImageIcon,
  Mic,
  Square,
  X,
} from "lucide-react-native";
import { AnimatedPressable, Button, Card, Tabs } from "panelui-native";
import {
  formatIsoDateTime,
  getAllCategories,
  insertTransaction,
  type CategoryRow,
  type InputSource,
} from "@/db";
import { parseVoiceTranscript } from "@/parsers";
import { scanReceiptFromImage } from "@/services/ocrService";
import {
  isVoiceRecognitionAvailable,
  requestVoicePermission,
  startIndonesianVoiceRecognition,
  stopVoiceRecognition,
} from "@/services/voiceService";
import { CatSticker } from "@/components/CatSticker";
import {
  TransactionForm,
  type TransactionFormValues,
} from "@/components/TransactionForm";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatIdr } from "@/utils/format";

type InputMode = "manual" | "voice" | "ocr";

export default function AddTransactionScreen() {
  const { colors } = useAppTheme();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<InputMode>("manual");
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [inputSource, setInputSource] = useState<InputSource>("MANUAL");
  const [prefill, setPrefill] = useState<
    Partial<TransactionFormValues> | undefined
  >(undefined);
  const [possibleInternal, setPossibleInternal] = useState(false);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [processingOcr, setProcessingOcr] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [ocrRejectedMessage, setOcrRejectedMessage] = useState<string | null>(
    null
  );
  const [ocrWarning, setOcrWarning] = useState<string | null>(null);
  const [amountCandidates, setAmountCandidates] = useState<number[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(
    null
  );

  const clearTransientFeedback = useCallback(() => {
    setStatusMessage(null);
    setOcrRejectedMessage(null);
    setOcrWarning(null);
    setAmountCandidates([]);
    setSelectedCandidate(null);
  }, []);

  // Auto-dismiss non-blocking status & rejection notices after 5 seconds
  useEffect(() => {
    if (!statusMessage || listening || processingOcr) return;
    const t = setTimeout(() => setStatusMessage(null), 5000);
    return () => clearTimeout(t);
  }, [statusMessage, listening, processingOcr]);

  useEffect(() => {
    if (!ocrRejectedMessage) return;
    const t = setTimeout(() => setOcrRejectedMessage(null), 6000);
    return () => clearTimeout(t);
  }, [ocrRejectedMessage]);

  useEffect(() => {
    if (
      params.mode === "voice" ||
      params.mode === "ocr" ||
      params.mode === "manual"
    ) {
      setMode(params.mode);
      clearTransientFeedback();
    }
  }, [params.mode, clearTransientFeedback]);

  useFocusEffect(
    useCallback(() => {
      setCategories(getAllCategories());
    }, [])
  );

  useSpeechRecognitionEvent("result", (event) => {
    const text = event.results[0]?.transcript ?? "";
    setTranscript(text);
    if (event.isFinal && text.trim()) {
      const parsed = parseVoiceTranscript(text, categories);
      setInputSource("VOICE");
      setPossibleInternal(parsed.possibleInternalTransfer);
      setOcrRejectedMessage(null);
      setOcrWarning(null);
      setPrefill({
        type: parsed.type,
        amount: parsed.amount,
        adminFee: parsed.adminFee,
        title: parsed.title,
        categoryId: parsed.categoryId,
        notes: parsed.notes,
      });
      setStatusMessage(
        parsed.amount > 0
          ? "Suara berhasil diparsing. Periksa lalu simpan."
          : "Nominal belum terdeteksi dari suara. Silakan lengkapi manual."
      );
    }
  });

  useSpeechRecognitionEvent("end", () => {
    setListening(false);
  });

  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    setStatusMessage(
      `Pengenalan suara gagal (${event.error}). Gunakan input manual.`
    );
  });

  const handleToggleVoice = async () => {
    if (listening) {
      stopVoiceRecognition();
      setListening(false);
      return;
    }

    if (!isVoiceRecognitionAvailable()) {
      setStatusMessage(
        "Layanan pengenalan suara tidak tersedia di perangkat ini. Gunakan input manual."
      );
      return;
    }

    const perm = await requestVoicePermission();
    if (!perm.granted) {
      setStatusMessage(
        perm.error ??
          "Izin mikrofon ditolak. Aktifkan di Pengaturan atau isi manual."
      );
      return;
    }

    clearTransientFeedback();
    setTranscript("");
    setStatusMessage("Mendengarkan... Contoh: 'Beli kopi 25rb'");
    const started = startIndonesianVoiceRecognition();
    if (started.started) {
      setListening(true);
    } else {
      setStatusMessage(started.error ?? "Gagal memulai mikrofon.");
    }
  };

  const handlePickImage = async (fromCamera: boolean) => {
    try {
      const permission = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setStatusMessage(
          fromCamera
            ? "Izin kamera ditolak. Aktifkan izin atau gunakan input manual."
            : "Izin galeri ditolak. Aktifkan izin atau gunakan input manual."
        );
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.9,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.9,
          });

      if (result.canceled || !result.assets[0]?.uri) return;

      setProcessingOcr(true);
      clearTransientFeedback();
      setStatusMessage("Memvalidasi & membaca teks nota...");

      const ocr = await scanReceiptFromImage(result.assets[0].uri, {
        categories,
      });

      if (ocr.notReceipt) {
        // Reject non-receipt screenshots (e.g. WhatsApp chats, social feeds) without filling garbage
        setOcrRejectedMessage(
          ocr.error ??
            "Gambar ini bukan struk atau bukti transaksi. Pilih foto nota/resi yang jelas."
        );
        setStatusMessage(null);
        return;
      }

      if (ocr.parsed) {
        setInputSource(ocr.parsed.inputSource);
        setPossibleInternal(ocr.parsed.possibleInternalTransfer);
        setAmountCandidates(ocr.amountCandidates);
        setSelectedCandidate(ocr.parsed.amount > 0 ? ocr.parsed.amount : null);
        setOcrWarning(ocr.warning);
        setPrefill({
          type: ocr.parsed.type,
          amount: ocr.parsed.amount,
          adminFee: ocr.parsed.adminFee,
          title: ocr.parsed.title,
          categoryId: ocr.parsed.categoryId,
          notes: ocr.parsed.notes,
          transactionDate: ocr.parsed.transactionDate ?? formatIsoDateTime(),
          receiptUri: ocr.savedReceipt?.relativePath ?? null,
        });
        setStatusMessage(
          ocr.fallbackManual
            ? "Foto nota tersimpan, nominal belum terbaca otomatis. Silakan isi manual."
            : ocr.ambiguousTotal
              ? null
              : "Nota berhasil dipindai! Periksa data lalu simpan."
        );
      } else {
        setInputSource("OCR_PHYSICAL");
        setOcrRejectedMessage(
          ocr.error ?? "OCR gagal diproses. Silakan coba lagi atau isi manual."
        );
        setStatusMessage(null);
      }
    } catch {
      setStatusMessage("Gagal membuka gambar. Silakan isi transaksi manual.");
    } finally {
      setProcessingOcr(false);
    }
  };

  const handleSubmit = (values: TransactionFormValues) => {
    insertTransaction({
      ...values,
      inputSource,
      status: "CONFIRMED",
    });
    setPrefill({
      type: "EXPENSE",
      amount: 0,
      adminFee: 0,
      title: "",
      notes: "",
      transactionDate: formatIsoDateTime(),
      receiptUri: null,
    });
    setTranscript("");
    clearTransientFeedback();
    setPossibleInternal(false);
    Alert.alert("Tersimpan", "Transaksi berhasil dicatat.");
    router.push("/(tabs)");
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        className="flex-1 px-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Meow Sparkle Cat */}
        <View className="mt-3 flex-row items-center">
          <CatSticker
            name="cat_sparkle_white"
            size={30}
            style={{ marginRight: 8 }}
            accessibilityLabel="Catat Transaksi"
          />
          <Text className="text-xl font-extrabold tracking-tight text-foreground">
            Catat Transaksi
          </Text>
        </View>

        {/* Mode Switcher: Manual | Suara | Nota OCR */}
        <View className="mt-4 mb-4">
          <Tabs
            variant="segmented"
            size="sm"
            defaultValue="manual"
            value={mode}
            onValueChange={(next) => {
              const typed = next as InputMode;
              setMode(typed);
              clearTransientFeedback();
              if (typed === "manual") setInputSource("MANUAL");
            }}
          >
            <Tabs.List className="w-full rounded-xl border border-border bg-surface p-1">
              <Tabs.Trigger value="manual" className="flex-1">
                Manual
              </Tabs.Trigger>
              <Tabs.Trigger value="voice" className="flex-1">
                Suara
              </Tabs.Trigger>
              <Tabs.Trigger value="ocr" className="flex-1">
                Nota OCR
              </Tabs.Trigger>
            </Tabs.List>
          </Tabs>
        </View>

        {mode === "voice" ? (
          <Animated.View entering={FadeInDown.duration(180)}>
            <Card className="mb-4 items-center rounded-[24px] p-5 shadow-none">
              <View className="mb-2">
                <CatSticker
                  name={listening ? "cat_cheerful_calico" : "cat_wink_white"}
                  size={44}
                  animate={listening ? "wobble" : "none"}
                />
              </View>
              <AnimatedPressable
                pressScale={0.94}
                onPress={handleToggleVoice}
                className="h-14 w-14 items-center justify-center rounded-full"
                style={{
                  backgroundColor: listening ? colors.expense : colors.primary,
                }}
              >
                {listening ? (
                  <Square size={20} color={colors.primaryText} />
                ) : (
                  <Mic size={22} color={colors.primaryText} />
                )}
              </AnimatedPressable>
              <Text className="mt-2.5 text-xs font-semibold text-foreground">
                {listening
                  ? "Mendengarkan... ketuk untuk berhenti"
                  : "Ketuk & ucapkan transaksi (ID)"}
              </Text>
              {transcript ? (
                <Text
                  className="mt-2 text-center text-sm italic font-medium"
                  style={{ color: colors.accent }}
                >
                  "{transcript}"
                </Text>
              ) : null}
            </Card>
          </Animated.View>
        ) : null}

        {mode === "ocr" ? (
          <Animated.View
            entering={FadeInDown.duration(180)}
            className="mb-4 flex-row gap-3"
          >
            <Button
              variant="outline"
              size="md"
              disabled={processingOcr}
              onPress={() => handlePickImage(true)}
              className="flex-1 rounded-xl border-border bg-card shadow-none"
              startContent={<Camera size={17} color={colors.accent} />}
            >
              Kamera
            </Button>
            <Button
              variant="outline"
              size="md"
              disabled={processingOcr}
              onPress={() => handlePickImage(false)}
              className="flex-1 rounded-xl border-border bg-card shadow-none"
              startContent={<ImageIcon size={17} color={colors.accent} />}
            >
              Galeri
            </Button>
          </Animated.View>
        ) : null}

        {processingOcr ? (
          <Animated.View
            entering={FadeIn.duration(150)}
            className="mb-4 flex-row items-center rounded-2xl border p-3.5"
            style={{
              backgroundColor: colors.incomeSoft,
              borderColor: colors.accent,
            }}
          >
            <CatSticker name="cat_question_grey" size={34} animate="wobble" />
            <View className="ml-2.5 flex-1">
              <Text
                className="text-xs font-bold"
                style={{ color: colors.accent }}
              >
                Sedang membaca nota...
              </Text>
              <Text className="mt-0.5 text-[11px] text-muted-foreground">
                Memvalidasi teks &amp; mengarsipkan foto
              </Text>
            </View>
            <ActivityIndicator size="small" color={colors.accent} />
          </Animated.View>
        ) : null}

        {/* Non-Receipt Rejection Alert */}
        {ocrRejectedMessage && !processingOcr ? (
          <Animated.View
            entering={FadeIn.duration(160)}
            className="mb-4 rounded-2xl border p-3.5"
            style={{
              backgroundColor: colors.expenseSoft,
              borderColor: colors.expense,
            }}
          >
            <View className="flex-row items-start">
              <CatSticker name="cat_sideeye_grey" size={34} />
              <View className="ml-2.5 flex-1 pr-2">
                <Text
                  className="text-xs font-bold"
                  style={{ color: colors.expense }}
                >
                  Gambar Bukan Struk / Nota
                </Text>
                <Text className="mt-0.5 text-xs leading-4 text-muted-foreground">
                  {ocrRejectedMessage}
                </Text>
              </View>
              <Pressable
                onPress={() => setOcrRejectedMessage(null)}
                hitSlop={8}
              >
                <X size={15} color={colors.expense} />
              </Pressable>
            </View>
          </Animated.View>
        ) : null}

        {/* Ambiguous Total Warning + Candidate Selector */}
        {ocrWarning && !processingOcr ? (
          <Animated.View
            entering={FadeIn.duration(160)}
            className="mb-4 rounded-2xl border p-3.5"
            style={{
              backgroundColor: colors.warningSoft,
              borderColor: colors.warning,
            }}
          >
            <View className="flex-row items-start">
              <CatSticker name="cat_nervous_calico" size={32} />
              <Text
                className="ml-2 flex-1 pr-2 text-xs leading-4 font-medium"
                style={{ color: colors.badgeWarmText }}
              >
                {ocrWarning}
              </Text>
              <Pressable
                onPress={() => {
                  setOcrWarning(null);
                  setAmountCandidates([]);
                }}
                hitSlop={8}
              >
                <X size={15} color={colors.badgeWarmText} />
              </Pressable>
            </View>
            {amountCandidates.length > 1 ? (
              <View className="mt-2.5">
                <Text className="mb-1.5 text-[11px] font-semibold text-muted-foreground">
                  Kandidat nominal total (ketuk untuk memilih):
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {amountCandidates.map((cand) => {
                    const isPicked = selectedCandidate === cand;
                    return (
                      <AnimatedPressable
                        key={cand}
                        pressScale={0.95}
                        onPress={() => {
                          setSelectedCandidate(cand);
                          setPrefill({ amount: cand });
                          setOcrWarning(null);
                          setAmountCandidates([]);
                        }}
                        className="rounded-lg border px-2.5 py-1.5"
                        style={{
                          backgroundColor: isPicked
                            ? colors.primary
                            : colors.card,
                          borderColor: isPicked
                            ? colors.primary
                            : colors.border,
                        }}
                      >
                        <Text
                          className="text-xs font-bold"
                          style={{
                            color: isPicked ? colors.primaryText : colors.text,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {formatIdr(cand)}
                        </Text>
                      </AnimatedPressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </Animated.View>
        ) : null}

        {statusMessage &&
        !processingOcr &&
        !ocrWarning &&
        !ocrRejectedMessage ? (
          <Animated.View
            entering={FadeIn.duration(150)}
            className="mb-4 flex-row items-center justify-between rounded-xl border border-border bg-card p-3"
          >
            <Text className="flex-1 pr-2 text-xs text-muted-foreground">
              {statusMessage}
            </Text>
            <Pressable onPress={() => setStatusMessage(null)} hitSlop={8}>
              <X size={14} color={colors.muted} />
            </Pressable>
          </Animated.View>
        ) : null}

        <View className="pb-10">
          <TransactionForm
            categories={categories}
            initialValues={prefill}
            possibleInternalTransfer={possibleInternal}
            onUserEdit={() => {
              if (ocrRejectedMessage) setOcrRejectedMessage(null);
              if (statusMessage && !listening) setStatusMessage(null);
            }}
            onSubmit={handleSubmit}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
