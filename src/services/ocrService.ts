import * as FileSystem from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import TextRecognition, {
  TextRecognitionScript,
} from "@react-native-ml-kit/text-recognition";
import {
  compressAndSaveReceipt,
  parseIsoDateToDate,
  type SavedReceipt,
} from "@/services/receiptStorage";
import {
  parseReceiptText,
  validateReceiptText,
  type CategoryKeywordSource,
  type ParsedTransaction,
} from "@/parsers";
import type { InputSource } from "@/db/schema";

// Keep text sharp for thermal receipts without blowing up RAM on 48MP photos
const OCR_MAX_WIDTH = 1800;
const TALL_ASPECT_RATIO_THRESHOLD = 2.2;
const TILE_HEIGHT_TO_WIDTH_RATIO = 1.6;
const TILE_OVERLAP_RATIO = 0.12;
const MAX_TILES = 6;

export interface OcrScanResult {
  ok: boolean;
  notReceipt?: boolean;
  fallbackManual: boolean;
  savedReceipt: SavedReceipt | null;
  rawText: string;
  parsed: ParsedTransaction | null;
  amountCandidates: number[];
  ambiguousTotal: boolean;
  warning: string | null;
  error: string | null;
}

async function safeDeleteTemp(uri: string | null): Promise<void> {
  if (!uri || !uri.startsWith("file://")) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Ignore temp file cleanup failures
  }
}

function normalizeLineForDedup(line: string): string {
  return line.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Merges OCR text chunks from overlapping vertical tiles while removing
 * duplicate boundary lines created by the overlap window.
 */
export function mergeTiledOcrTexts(tileTexts: readonly string[]): string {
  const mergedLines: string[] = [];

  for (const chunk of tileTexts) {
    const lines = chunk
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    if (mergedLines.length === 0) {
      mergedLines.push(...lines);
      continue;
    }

    // Check up to the last 6 lines of mergedLines for overlap with the top of this tile
    const tailWindow = mergedLines.slice(-6).map(normalizeLineForDedup);
    let skipCount = 0;

    for (let i = 0; i < Math.min(6, lines.length); i += 1) {
      const norm = normalizeLineForDedup(lines[i] ?? "");
      if (norm.length >= 3 && tailWindow.includes(norm)) {
        skipCount = i + 1;
      } else if (skipCount > 0) {
        break;
      }
    }

    mergedLines.push(...lines.slice(skipCount));
  }

  return mergedLines.join("\n").trim();
}

async function recognizeReceiptWithTiling(rawImageUri: string): Promise<string> {
  const tempFiles: string[] = [];

  // Step 1: Render through ImageManipulator to bake EXIF orientation upright
  // without aggressively downscaling width to 1280px.
  const inspectCtx = ImageManipulator.manipulate(rawImageUri);
  const inspectedRef = await inspectCtx.renderAsync();
  const origWidth = inspectedRef.width;
  const origHeight = inspectedRef.height;

  try {
    let workingUri: string;
    let workWidth = origWidth;
    let workHeight = origHeight;

    if (origWidth > OCR_MAX_WIDTH) {
      inspectedRef.release();
      inspectCtx.release();

      const scaledCtx = ImageManipulator.manipulate(rawImageUri).resize({
        width: OCR_MAX_WIDTH,
      });
      const scaledRef = await scaledCtx.renderAsync();
      try {
        workWidth = scaledRef.width;
        workHeight = scaledRef.height;
        const saved = await scaledRef.saveAsync({
          compress: 0.92,
          format: SaveFormat.JPEG,
        });
        workingUri = saved.uri;
        tempFiles.push(workingUri);
      } finally {
        scaledRef.release();
        scaledCtx.release();
      }
    } else {
      try {
        const saved = await inspectedRef.saveAsync({
          compress: 0.95,
          format: SaveFormat.JPEG,
        });
        workingUri = saved.uri;
        tempFiles.push(workingUri);
      } finally {
        inspectedRef.release();
        inspectCtx.release();
      }
    }

    const aspectRatio = workWidth > 0 ? workHeight / workWidth : 1;

    // Step 2: Single-pass OCR for standard aspect ratios
    if (aspectRatio <= TALL_ASPECT_RATIO_THRESHOLD || workWidth <= 0) {
      const result = await TextRecognition.recognize(
        workingUri,
        TextRecognitionScript.LATIN
      );
      return result.text?.trim() ?? "";
    }

    // Step 3: Vertical tiling with overlap for long thermal receipts / tall screenshots
    const idealTileHeight = Math.max(
      Math.round(workWidth * TILE_HEIGHT_TO_WIDTH_RATIO),
      600
    );
    const overlapPx = Math.round(idealTileHeight * TILE_OVERLAP_RATIO);
    const stepPx = Math.max(idealTileHeight - overlapPx, 300);

    const tileTexts: string[] = [];
    let originY = 0;
    let tileIndex = 0;

    while (originY < workHeight && tileIndex < MAX_TILES) {
      const remaining = workHeight - originY;
      const cropHeight =
        tileIndex === MAX_TILES - 1
          ? remaining
          : Math.min(idealTileHeight, remaining);

      if (cropHeight < 40) break;

      const tileCtx = ImageManipulator.manipulate(workingUri).crop({
        originX: 0,
        originY,
        width: workWidth,
        height: cropHeight,
      });
      const tileRef = await tileCtx.renderAsync();
      let tileUri: string | null = null;
      try {
        const tileSaved = await tileRef.saveAsync({
          compress: 0.92,
          format: SaveFormat.JPEG,
        });
        tileUri = tileSaved.uri;
        tempFiles.push(tileUri);
      } finally {
        tileRef.release();
        tileCtx.release();
      }

      if (tileUri) {
        const tileResult = await TextRecognition.recognize(
          tileUri,
          TextRecognitionScript.LATIN
        );
        const text = tileResult.text?.trim() ?? "";
        if (text) tileTexts.push(text);
      }

      if (originY + cropHeight >= workHeight) break;
      originY += stepPx;
      tileIndex += 1;
    }

    return mergeTiledOcrTexts(tileTexts);
  } finally {
    for (const uri of tempFiles) {
      await safeDeleteTemp(uri);
    }
  }
}

export async function scanReceiptFromImage(
  rawImageUri: string,
  options?: {
    inputSourceOverride?: InputSource;
    categories?: readonly CategoryKeywordSource[];
  }
): Promise<OcrScanResult> {
  let rawText = "";
  let ocrError: string | null = null;

  // 1. Run OCR FIRST on full/high-res upright image (with vertical tiling for tall receipts)
  try {
    rawText = await recognizeReceiptWithTiling(rawImageUri);
  } catch (err) {
    ocrError =
      err instanceof Error
        ? `OCR gagal diproses: ${err.message}`
        : "OCR gagal diproses. Silakan isi data secara manual.";
  }

  if (ocrError) {
    return {
      ok: false,
      fallbackManual: true,
      savedReceipt: null,
      rawText: "",
      parsed: null,
      amountCandidates: [],
      ambiguousTotal: false,
      warning: null,
      error: ocrError,
    };
  }

  if (!rawText || rawText.length < 4) {
    return {
      ok: false,
      notReceipt: true,
      fallbackManual: true,
      savedReceipt: null,
      rawText: "",
      parsed: null,
      amountCandidates: [],
      ambiguousTotal: false,
      warning: null,
      error:
        "Foto terlalu buram atau teks nota tidak terbaca. Pastikan foto struk jelas lalu coba lagi.",
    };
  }

  // 2. Validate that OCR text actually belongs to a receipt / invoice / transfer proof
  // BEFORE archiving the image or filling the transaction form (blocks chat screenshots, etc.)
  const validation = validateReceiptText(rawText);
  if (!validation.isReceipt) {
    return {
      ok: false,
      notReceipt: true,
      fallbackManual: true,
      savedReceipt: null,
      rawText,
      parsed: null,
      amountCandidates: [],
      ambiguousTotal: false,
      warning: null,
      error:
        validation.reason ??
        "Gambar tidak terdeteksi sebagai struk, nota, atau bukti transaksi. Pilih foto struk yang valid.",
    };
  }

  const parsed = parseReceiptText(rawText, {
    inputSourceOverride: options?.inputSourceOverride,
    categories: options?.categories,
  });

  // 3. Archive compressed receipt into YYYY-MM/ matching the receipt date when available
  const archiveDate =
    (parsed.transactionDate ? parseIsoDateToDate(parsed.transactionDate) : null) ??
    new Date();

  let savedReceipt: SavedReceipt | null = null;
  try {
    savedReceipt = await compressAndSaveReceipt(rawImageUri, archiveDate);
  } catch {
    // Keep parsed data even if archive copy failed
  }

  const amountCandidates = parsed.amountCandidates ?? [];
  const ambiguousTotal = Boolean(parsed.ambiguousTotal);

  let warning: string | null = null;
  if (parsed.amount <= 0) {
    warning =
      "Total akhir belum terbaca otomatis. Periksa foto nota lalu isi nominal secara manual.";
  } else if (ambiguousTotal) {
    warning =
      "Label total akhir kurang jelas. Pastikan nominal di bawah sesuai atau pilih kandidat lain.";
  }

  return {
    ok: true,
    notReceipt: false,
    fallbackManual: parsed.amount <= 0,
    savedReceipt,
    rawText,
    parsed,
    amountCandidates,
    ambiguousTotal,
    warning,
    error: null,
  };
}
