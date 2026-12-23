import type { InputSource, TransactionType } from "@/db/schema";

export type ReceiptKind = "PHYSICAL" | "MARKETPLACE" | "MBANKING_EWALLET";

export interface CategoryKeywordSource {
  id: string;
  name: string;
  type: TransactionType;
  keywords: string;
}

export interface ParsedTransaction {
  type: TransactionType;
  amount: number;
  adminFee: number;
  title: string;
  notes: string;
  categoryId: string | null;
  inputSource: InputSource;
  sourceApp: string | null;
  possibleInternalTransfer: boolean;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  transactionDate?: string | null;
  amountCandidates?: number[];
  ambiguousTotal?: boolean;
}

export interface RawNotificationInput {
  packageName: string;
  title: string;
  text: string;
  postedAt?: number;
  rawHash?: string;
}
