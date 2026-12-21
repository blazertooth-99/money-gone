import TextRecognition, {
  TextRecognitionScript,
} from "@react-native-ml-kit/text-recognition";
import {
  compressAndSaveReceipt,
  type SavedReceipt,
} from "@/services/receiptStorage";
import {
  parseReceiptText,
  type CategoryKeywordSource,
  type ParsedTransaction,
} from "@/parsers";
import type { InputSource } from "@/db/schema";

export interface OcrScanResult {
  ok: boolean;
  fallbackManual: boolean;
  savedReceipt: SavedReceipt | null;
  rawText: string;
  parsed: ParsedTransaction | null;
  error: string | null;
}

export async function scanReceiptFromImage(
  rawImageUri: string,
  options?: {
    inputSourceOverride?: InputSource;
    categories?: readonly CategoryKeywordSource[];
  }
): Promise<OcrScanResult> {
  let savedReceipt: SavedReceipt | null = null;

  try {
    // Storage & RAM Spike Guard: ALWAYS compress to <=1280px JPEG 0.8 before ML Kit OCR
    savedReceipt = await compressAndSaveReceipt(rawImageUri);
  } catch (err) {
    return {
      ok: false,
      fallbackManual: true,
      savedReceipt: null,
      rawText: "",
      parsed: null,
      error:
        err instanceof Error
          ? `Gagal mengompresi gambar: ${err.message}`
          : "Gagal mengompresi gambar.",
    };
  }

  try {
    const result = await TextRecognition.recognize(
      savedReceipt.absoluteUri,
      TextRecognitionScript.LATIN
    );
    const rawText = result.text?.trim() ?? "";

    if (!rawText) {
      return {
        ok: false,
        fallbackManual: true,
        savedReceipt,
        rawText: "",
        parsed: null,
        error: "Teks nota tidak terbaca. Silakan isi nominal secara manual.",
      };
    }

    const parsed = parseReceiptText(rawText, {
      inputSourceOverride: options?.inputSourceOverride,
      categories: options?.categories,
    });

    return {
      ok: true,
      fallbackManual: parsed.amount <= 0,
      savedReceipt,
      rawText,
      parsed,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      fallbackManual: true,
      savedReceipt,
      rawText: "",
      parsed: null,
      error:
        err instanceof Error
          ? `OCR tidak tersedia: ${err.message}`
          : "OCR gagal diproses. Silakan isi manual.",
    };
  }
}
