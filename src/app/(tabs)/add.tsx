import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSpeechRecognitionEvent } from "expo-speech-recognition";
import { Camera, Image as ImageIcon, Mic, Square } from "lucide-react-native";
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

type InputMode = "manual" | "voice" | "ocr";

export default function AddTransactionScreen() {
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

  useEffect(() => {
    if (params.mode === "voice" || params.mode === "ocr" || params.mode === "manual") {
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
        perm.error ?? "Izin mikrofon ditolak. Aktifkan di Pengaturan atau isi manual."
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
      setStatusMessage("Mengompresi gambar (1280px) & membaca teks nota...");

      const ocr = await scanReceiptFromImage(result.assets[0].uri, {
        categories,
      });

      if (ocr.parsed) {
        setInputSource(ocr.parsed.inputSource);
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
        setStatusMessage(
          ocr.fallbackManual
            ? "Foto nota tersimpan, nominal belum terbaca otomatis. Silakan isi manual."
            : "Nota berhasil dipindai! Periksa data lalu simpan."
        );
      } else {
        setInputSource("OCR_PHYSICAL");
        setPrefill({
          receiptUri: ocr.savedReceipt?.relativePath ?? null,
        });
        setStatusMessage(
          ocr.error ?? "OCR gagal. Foto tersimpan, silakan isi data manual."
        );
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
    setPossibleInternal(false);
    Alert.alert("Tersimpan", "Transaksi berhasil dicatat.");
    router.push("/(tabs)");
  };

  return (
    <SafeAreaView className="flex-1 bg-brand-bg" edges={["top"]}>
      <ScrollView className="flex-1 px-5" keyboardShouldPersistTaps="handled">
        <Text className="mt-3 text-xl font-bold text-brand-text">
          Catat Transaksi
        </Text>

        <View className="mt-3 mb-4 flex-row rounded-xl bg-brand-surface p-1">
          {(["manual", "voice", "ocr"] as const).map((tab) => {
            const active = mode === tab;
            const label =
              tab === "manual" ? "Manual" : tab === "voice" ? "Suara" : "Nota OCR";
            return (
              <Pressable
                key={tab}
                onPress={() => {
                  setMode(tab);
                  if (tab === "manual") setInputSource("MANUAL");
                }}
                className={`flex-1 items-center rounded-lg py-2 ${
                  active ? "bg-brand-card" : ""
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    active ? "text-brand-accent" : "text-brand-muted"
                  }`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {mode === "voice" ? (
          <View className="mb-4 items-center rounded-2xl border border-brand-border bg-brand-surface p-4">
            <Pressable
              onPress={handleToggleVoice}
              className={`h-16 w-16 items-center justify-center rounded-full ${
                listening ? "bg-brand-danger" : "bg-brand-accent"
              }`}
            >
              {listening ? (
                <Square size={22} color="#FFFFFF" />
              ) : (
                <Mic size={24} color="#0B1120" />
              )}
            </Pressable>
            <Text className="mt-2.5 text-xs font-semibold text-brand-text">
              {listening ? "Ketuk untuk berhenti" : "Ketuk & ucapkan transaksi (ID)"}
            </Text>
            {transcript ? (
              <Text className="mt-2 text-center text-sm italic text-brand-accent">
                "{transcript}"
              </Text>
            ) : null}
          </View>
        ) : null}

        {mode === "ocr" ? (
          <View className="mb-4 flex-row gap-3">
            <Pressable
              onPress={() => handlePickImage(true)}
              disabled={processingOcr}
              className="flex-1 flex-row items-center justify-center rounded-xl border border-brand-border bg-brand-surface py-3.5 active:opacity-75"
            >
              <Camera size={18} color="#10B981" />
              <Text className="ml-2 text-sm font-semibold text-brand-text">
                Kamera
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handlePickImage(false)}
              disabled={processingOcr}
              className="flex-1 flex-row items-center justify-center rounded-xl border border-brand-border bg-brand-surface py-3.5 active:opacity-75"
            >
              <ImageIcon size={18} color="#10B981" />
              <Text className="ml-2 text-sm font-semibold text-brand-text">
                Galeri
              </Text>
            </Pressable>
          </View>
        ) : null}

        {processingOcr ? (
          <View className="mb-4 flex-row items-center rounded-xl border border-brand-accent/40 bg-brand-accent/10 p-3">
            <ActivityIndicator size="small" color="#10B981" />
            <Text className="ml-2.5 text-xs text-brand-accent">
              Mengompresi foto & memindai teks nota...
            </Text>
          </View>
        ) : null}

        {statusMessage && !processingOcr ? (
          <View className="mb-4 rounded-xl border border-brand-border bg-brand-surface p-3">
            <Text className="text-xs text-brand-muted">{statusMessage}</Text>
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
