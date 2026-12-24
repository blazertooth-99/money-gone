import {
  autoCategorize,
  detectInternalTransfer,
  extractAdminFee,
  extractAmountsFromOcrLine,
  extractFirstAmount,
  normalizeFormattedInteger,
  parseNotification,
  parseReceiptText,
  parseVoiceTranscript,
  validateReceiptText,
} from "@/parsers";
import {
  formatDisplayDateTime,
  formatIdrCompact,
} from "@/utils/format";

describe("amountUtils", () => {
  it("parses Indonesian and international IDR formats into exact integers", () => {
    expect(normalizeFormattedInteger("25.000")).toBe(25_000);
    expect(normalizeFormattedInteger("1.500.000,00")).toBe(1_500_000);
    expect(normalizeFormattedInteger("150,000.00")).toBe(150_000);
    expect(extractFirstAmount("Pembayaran Rp 47.500 berhasil")).toBe(47_500);
    expect(extractFirstAmount("Total IDR 1.250.000")).toBe(1_250_000);
  });

  it("extracts admin fee separately as integer", () => {
    expect(extractAdminFee("Transfer Rp 100.000 Biaya Admin Rp 2.500")).toBe(2_500);
    expect(extractAdminFee("Top up GoPay 50rb admin 1000")).toBe(1_000);
    expect(extractAdminFee("Biaya Layanan: Rp1.500")).toBe(1_500);
  });
});

describe("notificationParser (5 whitelist apps)", () => {
  it("parses m-BCA / myBCA transfer to GoPay and flags internal transfer", () => {
    const res = parseNotification({
      packageName: "com.bca.mybca.omni.android",
      title: "myBCA",
      text: "Transfer ke GOPAY sebesar Rp 100.000 berhasil. Biaya Admin Rp 1.000",
    });
    expect(res).not.toBeNull();
    expect(res?.type).toBe("EXPENSE");
    expect(res?.amount).toBe(100_000);
    expect(res?.adminFee).toBe(1_000);
    expect(res?.possibleInternalTransfer).toBe(true);
    expect(res?.sourceApp).toBe("com.bca.mybca.omni.android");
  });

  it("parses OCTO Mobile QRIS merchant payment without internal transfer flag", () => {
    const res = parseNotification({
      packageName: "id.co.cimbniaga.mobile.android",
      title: "OCTO Mobile",
      text: "Pembayaran QRIS di Kopi Kenangan sebesar Rp 32.000 berhasil",
    });
    expect(res).not.toBeNull();
    expect(res?.type).toBe("EXPENSE");
    expect(res?.amount).toBe(32_000);
    expect(res?.possibleInternalTransfer).toBe(false);
    expect(res?.categoryId).toBe("cat_exp_food");
  });

  it("parses GoPay top-up received from BCA as INCOME + internal transfer", () => {
    const res = parseNotification({
      packageName: "com.gojek.gopay",
      title: "GoPay",
      text: "Top up berhasil! Saldo masuk Rp 100.000 dari BCA",
    });
    expect(res).not.toBeNull();
    expect(res?.type).toBe("INCOME");
    expect(res?.amount).toBe(100_000);
    expect(res?.possibleInternalTransfer).toBe(true);
  });

  it("parses ShopeePay purchase notification", () => {
    const res = parseNotification({
      packageName: "com.shopee.id",
      title: "ShopeePay",
      text: "Pembayaran ke Indomaret sebesar Rp 54.000 berhasil",
    });
    expect(res).not.toBeNull();
    expect(res?.type).toBe("EXPENSE");
    expect(res?.amount).toBe(54_000);
    expect(res?.possibleInternalTransfer).toBe(false);
  });

  it("parses DANA incoming transfer", () => {
    const res = parseNotification({
      packageName: "id.dana",
      title: "DANA",
      text: "Kamu menerima Rp 250.000 dari Budi Santoso",
    });
    expect(res).not.toBeNull();
    expect(res?.type).toBe("INCOME");
    expect(res?.amount).toBe(250_000);
    expect(res?.possibleInternalTransfer).toBe(false);
  });
});

describe("receiptParser", () => {
  it("parses physical receipt (Indomaret)", () => {
    const ocr = `
      INDOMARET SUDIRMAN
      21/12/2026 14:20
      AQUA 600ML         4.000
      ROTI TAWAR        18.000
      TOTAL             Rp 22.000
      TUNAI             Rp 50.000
    `;
    const res = parseReceiptText(ocr);
    expect(res.inputSource).toBe("OCR_PHYSICAL");
    expect(res.type).toBe("EXPENSE");
    expect(res.amount).toBe(22_000);
    expect(res.categoryId).toBe("cat_exp_food");
    expect(res.possibleInternalTransfer).toBe(false);
  });

  it("parses marketplace screenshot (Shopee)", () => {
    const ocr = `
      Rincian Pesanan Shopee
      Toko: Official Tech Store
      Subtotal Produk Rp 199.000
      Biaya Layanan Rp 2.000
      Total Pembayaran
      Rp 201.000
    `;
    const res = parseReceiptText(ocr);
    expect(res.inputSource).toBe("OCR_MARKETPLACE");
    expect(res.amount).toBe(201_000);
    expect(res.adminFee).toBe(2_000);
    expect(res.title).toBe("Official Tech Store");
    expect(res.categoryId).toBe("cat_exp_shopping");
  });

  it("parses m-banking transfer receipt with admin fee and internal transfer flag", () => {
    const ocr = `
      m-BCA
      Transaksi Berhasil
      Penerima: DANA TOP UP
      Nominal: Rp 300.000
      Biaya Admin: Rp 2.500
    `;
    const res = parseReceiptText(ocr);
    expect(res.inputSource).toBe("SHARE_INTENT");
    expect(res.amount).toBe(300_000);
    expect(res.adminFee).toBe(2_500);
    expect(res.title).toBe("DANA TOP UP");
    expect(res.possibleInternalTransfer).toBe(true);
  });
});

describe("voiceParser (Indonesian slang)", () => {
  it("handles rb, k, juta, and puluh ribu slang accurately as integers", () => {
    const kopi = parseVoiceTranscript("beli kopi kenangan 25rb");
    expect(kopi.type).toBe("EXPENSE");
    expect(kopi.amount).toBe(25_000);
    expect(kopi.categoryId).toBe("cat_exp_food");

    const makan = parseVoiceTranscript("makan siang 35k");
    expect(makan.amount).toBe(35_000);

    const gaji = parseVoiceTranscript("gajian 5,5 juta");
    expect(gaji.type).toBe("INCOME");
    expect(gaji.amount).toBe(5_500_000);
    expect(gaji.categoryId).toBe("cat_inc_salary");

    const spoken = parseVoiceTranscript("naik gojek dua puluh lima ribu");
    expect(spoken.amount).toBe(25_000);
    expect(spoken.categoryId).toBe("cat_exp_transport");

    const topup = parseVoiceTranscript("top up gopay 100rb admin 1000");
    expect(topup.amount).toBe(100_000);
    expect(topup.adminFee).toBe(1_000);
    expect(topup.possibleInternalTransfer).toBe(true);
  });
});

describe("internalTransfer & autoCategorizer", () => {
  it("flags bank <-> e-wallet transfers and avoids false positives", () => {
    expect(detectInternalTransfer("Top up DANA dari BCA", "com.bca")).toBe(true);
    expect(detectInternalTransfer("Isi saldo ShopeePay via Virtual Account")).toBe(true);
    expect(detectInternalTransfer("Bayar parkir mall Rp 5.000", "id.dana")).toBe(false);
  });

  it("matches Indonesian keywords and falls back cleanly", () => {
    expect(autoCategorize("Token listrik PLN", "EXPENSE")).toBe("cat_exp_bills");
    expect(autoCategorize("GoRide ke kantor", "EXPENSE")).toBe("cat_exp_transport");
    expect(autoCategorize("Bonus proyek desain", "INCOME")).toBe("cat_inc_freelance");
    expect(autoCategorize("Sesuatu yang unik", "EXPENSE")).toBe("cat_exp_other");
  });
});

describe("long thermal receipt OCR parser", () => {
  it("prioritizes bottom GRAND TOTAL over subtotal, items, tunai, and kembali", () => {
    const longReceipt = `
      ALFAMART JEND SUDIRMAN
      JL. SUDIRMAN NO 12
      TELP 021-5551234
      22/12/2026 19:45
      INDOMIE GORENG 2x       7.000
      SUSU ULTRA 1L          19.500
      ROTI SARI ROTI         14.000
      KOPI BOTOL              8.500
      SABUN MANDI            24.000
      TELUR AYAM 1KG         28.000
      SUBTOTAL              101.000
      DISKON MEMBER          -5.000
      PPN 11%                10.560
      TOTAL ITEM                  6
      GRAND TOTAL           Rp 106.560
      TUNAI                 Rp 150.000
      KEMBALI               Rp 43.440
    `;
    const res = parseReceiptText(longReceipt);
    expect(res.amount).toBe(106_560);
    expect(res.title).toBe("ALFAMART JEND SUDIRMAN");
    expect(res.transactionDate).toBe("2026-12-22 19:45:00");
    expect(res.adminFee).toBe(0);
    expect(res.ambiguousTotal).toBe(false);
    expect(res.notes).toContain("Item:");
    expect(res.notes).toContain("INDOMIE GORENG");
  });

  it("handles OCR digit confusions and spaced thousands in total line", () => {
    const noisyReceipt = `
      WARUNG PADANG SEDERHANA
      NASI RENDANG   22.000
      ES TEH MANIS    5.000
      TOTAL BAYAR   Rp 27 . 0OO
      TUNAI         Rp 50.000
    `;
    const res = parseReceiptText(noisyReceipt);
    expect(res.amount).toBe(27_000);
    expect(res.title).toBe("WARUNG PADANG SEDERHANA");
  });

  it("flags ambiguousTotal and excludes TUNAI/KEMBALI when total label is missing", () => {
    const noLabelReceipt = `
      KEDAI KOPI NUSANTARA
      ESPRESSO     18.000
      CROISSANT    24.000
      42.000
      TUNAI       100.000
      KEMBALI      58.000
    `;
    const res = parseReceiptText(noLabelReceipt);
    expect(res.amount).toBe(42_000);
    expect(res.ambiguousTotal).toBe(true);
    expect(res.amountCandidates).toContain(42_000);
    expect(res.amountCandidates).not.toContain(100_000);
    expect(res.amountCandidates).not.toContain(58_000);
  });
});

describe("OCR non-receipt validation & phone number guard (v1.3.0 regression)", () => {
  it("rejects WhatsApp chat list screenshots with unread counts and phone numbers", () => {
    const waChatList = `
      09:23
      Edit
      Chats
      +62 812-3456-7890
      314
      NAOMI OLIVIA LIVE
      Ada yg tau sol...
      244
      KAKBJ s Live(10|20H) Live stream ended (7 hours)
      141
    `;
    const check = validateReceiptText(waChatList);
    expect(check.isReceipt).toBe(false);
    expect(extractAmountsFromOcrLine("+62 812-3456-7890")).toEqual([]);
    expect(extractAmountsFromOcrLine("0813-9988-7766")).toEqual([]);
  });

  it("rejects generic non-financial screenshots and contact lists", () => {
    const contacts = `
      Kontak Saya
      Budi 0812-9876-5432
      Siti 0857-1122-3344
      Last seen yesterday at 21:45
    `;
    expect(validateReceiptText(contacts).isReceipt).toBe(false);
    expect(validateReceiptText("Hello world 123").isReceipt).toBe(false);
  });

  it("accepts valid physical receipts, marketplace orders, and m-banking transfers", () => {
    const physical = `
      FRESH UTAN KAYU
      04/10/2024 12:00
      AYAM POTONG   27.000
      TOTAL BAYAR   Rp 27.000
    `;
    expect(validateReceiptText(physical).isReceipt).toBe(true);
    const parsed = parseReceiptText(physical);
    expect(parsed.amount).toBe(27_000);
    expect(parsed.transactionDate).toBe("2024-10-04 12:00:00");

    const unlabeledMultiPrice = `
      KEDAI KOPI NUSANTARA
      ESPRESSO     18.000
      CROISSANT    24.000
      42.000
    `;
    expect(validateReceiptText(unlabeledMultiPrice).isReceipt).toBe(true);

    const mbanking = `
      m-BCA
      Transfer Berhasil
      Penerima: Budi
      Nominal: Rp 150.000
    `;
    expect(validateReceiptText(mbanking).isReceipt).toBe(true);
  });
});

describe("format utilities (v1.3.0)", () => {
  it("formats compact IDR labels and readable date-time strings", () => {
    expect(formatIdrCompact(0)).toBe("0");
    expect(formatIdrCompact(250_000)).toBe("250rb");
    expect(formatIdrCompact(1_500_000)).toBe("1,5jt");
    expect(formatDisplayDateTime("2026-12-24 09:22:36")).toBe(
      "24 Des 2026 · 09:22"
    );
  });
});
