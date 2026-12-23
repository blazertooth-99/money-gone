import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSpeechRecognitionEvent } from "expo-speech-recognition";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { AlertTriangle, Camera, Image as ImageIcon, Mic, Square } from "lucide-react-native";
import { AnimatedPressable, Button, Card, Tabs } from "panelui-native";
import {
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
import {
  TransactionForm,
  type TransactionFormValues,
} from "@/components/TransactionForm";
import { useAppTheme } from "@/theme/ThemeProvider";
import { formatIdr } from "@/utils/format";

const ICON_M = require("../../../assets/icon-m.png");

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
  const [ocrWarning, setOcrWarning] = useState<string | null>(null);
  const [amountCandidates, setAmountCandidates] = useState<number[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);

  useEffect(() => {
    if (
      params.mode === "voice" ||
      params.mode === "ocr" ||
      params.mode === "manual"
    ) {
      setMode(params.mode);
    }
  }, [params.mode]);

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
      setOcrWarning(null);
      setAmountCandidates([]);
      setSelectedCandidate(null);
      setStatusMessage("Membaca teks nota resolusi tinggi & mengarsipkan foto...");

      const ocr = await scanReceiptFromImage(result.assets[0].uri, {
        categories,
      });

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
          transactionDate: ocr.parsed.transactionDate ?? undefined,
          receiptUri: ocr.savedReceipt?.relativePath ?? null,
        });
        setStatusMessage(
          ocr.fallbackManual
            ? "Foto nota tersimpan, nominal belum terbaca otomatis. Silakan isi manual."
            : ocr.ambiguousTotal
              ? "Nota dipindai. Periksa kandidat nominal total di bawah sebelum menyimpan."
              : "Nota berhasil dipindai! Periksa data lalu simpan."
        );
      } else {
        setInputSource("OCR_PHYSICAL");
        setOcrWarning(
          ocr.error ?? "OCR gagal. Foto tersimpan, silakan isi data manual."
        );
        setPrefill({
          receiptUri: ocr.savedReceipt?.relativePath ?? null,
        });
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
      receiptUri: null,
    });
    setTranscript("");
    setStatusMessage(null);
    setOcrWarning(null);
    setAmountCandidates([]);
    setSelectedCandidate(null);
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
        {/* Header with Retro M Mark */}
        <View className="mt-3 flex-row items-center">
          <Image
            source={ICON_M}
            style={{ width: 28, height: 28, marginRight: 8 }}
            resizeMode="contain"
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
            <Card className="mb-4 items-center p-5 shadow-none">
              <AnimatedPressable
                pressScale={0.94}
                onPress={handleToggleVoice}
                className="h-16 w-16 items-center justify-center rounded-full"
                style={{
                  backgroundColor: listening ? colors.expense : colors.primary,
                }}
              >
                {listening ? (
                  <Square size={22} color={colors.primaryText} />
                ) : (
                  <Mic size={24} color={colors.primaryText} />
                )}
              </AnimatedPressable>
              <Text className="mt-3 text-xs font-semibold text-foreground">
                {listening
                  ? "Ketuk untuk berhenti"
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
              Memindai teks nota &amp; menyimpan arsip foto...
            </Text>
          </Animated.View>
        ) : null}

        {ocrWarning && !processingOcr ? (
          <View
            className="mb-4 rounded-xl border p-3.5"
            style={{
              backgroundColor: colors.warningSoft,
              borderColor: colors.warning,
            }}
          >
            <View className="flex-row items-start">
              <AlertTriangle size={16} color={colors.warning} style={{ marginTop: 1 }} />
              <Text
                className="ml-2 flex-1 text-xs leading-4 font-medium"
                style={{ color: colors.badgeWarmText }}
              >
                {ocrWarning}
              </Text>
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
                        }}
                        className="rounded-lg border px-2.5 py-1.5"
                        style={{
                          backgroundColor: isPicked ? colors.primary : colors.card,
                          borderColor: isPicked ? colors.primary : colors.border,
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
          </View>
        ) : null}

        {statusMessage && !processingOcr && !ocrWarning ? (
          <View className="mb-4 rounded-xl border border-border bg-card p-3">
            <Text className="text-xs text-muted-foreground">
              {statusMessage}
            </Text>
          </View>
        ) : null}

        <View className="pb-10">
          <TransactionForm
            categories={categories}
            initialValues={prefill}
            possibleInternalTransfer={possibleInternal}
            onSubmit={handleSubmit}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
