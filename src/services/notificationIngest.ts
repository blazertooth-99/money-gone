import { getPendingNotifications } from "../../modules/notification-listener";
import {
  batchInsertDraftTransactions,
  formatIsoDateTime,
  getAllCategories,
  type CreateTransactionInput,
} from "@/db";
import { parseNotification } from "@/parsers";

export function ingestPendingNotifications(): number {
  const pending = getPendingNotifications();
  if (pending.length === 0) return 0;

  const categories = getAllCategories();
  const drafts: CreateTransactionInput[] = [];

  for (const item of pending) {
    const parsed = parseNotification(
      {
        packageName: item.packageName,
        title: item.title,
        text: item.text,
        postedAt: item.postedAt,
        rawHash: item.rawHash,
      },
      categories
    );

    if (!parsed || parsed.amount <= 0) continue;

    const txDate =
      item.postedAt && item.postedAt > 0
        ? formatIsoDateTime(new Date(item.postedAt))
        : formatIsoDateTime();

    drafts.push({
      type: parsed.type,
      amount: parsed.amount,
      adminFee: parsed.adminFee,
      categoryId: parsed.categoryId,
      title: parsed.title,
      notes: parsed.notes,
      transactionDate: txDate,
      inputSource: "NOTIFICATION_AUTO",
      status: "DRAFT",
      sourceApp: item.packageName,
      rawHash: item.rawHash || null,
    });
  }

  return batchInsertDraftTransactions(drafts);
}
