import { DEFAULT_CATEGORIES } from "@/db/seed";
import type { TransactionType } from "@/db/schema";
import type { CategoryKeywordSource } from "./types";

const FALLBACK_CATEGORY: Record<TransactionType, string> = {
  EXPENSE: "cat_exp_other",
  INCOME: "cat_inc_other",
};

function getDefaultSources(): CategoryKeywordSource[] {
  return DEFAULT_CATEGORIES.map((cat) => ({
    id: cat.id,
    name: cat.name,
    type: cat.type,
    keywords: cat.keywords ?? "",
  }));
}

export function autoCategorize(
  text: string,
  type: TransactionType,
  categories?: readonly CategoryKeywordSource[]
): string {
  const pool = (categories && categories.length > 0 ? categories : getDefaultSources()).filter(
    (c) => c.type === type
  );
  const lower = text.toLowerCase();

  let bestCategoryId: string | null = null;
  let bestScore = 0;

  for (const category of pool) {
    const keywordList = category.keywords
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    let score = 0;
    for (const kw of keywordList) {
      if (lower.includes(kw)) {
        // Prefer longer, more specific keyword matches (e.g. "gofood" over "go")
        score += kw.length >= 5 ? 3 : 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategoryId = category.id;
    }
  }

  return bestCategoryId ?? FALLBACK_CATEGORY[type];
}
