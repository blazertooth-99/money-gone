import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { categories, type NewCategoryRow } from "./schema";
import type * as schema from "./schema";

export const DEFAULT_CATEGORIES: readonly NewCategoryRow[] = [
  {
    id: "cat_exp_food",
    name: "Makan & Minum",
    type: "EXPENSE",
    icon: "utensils",
    keywords:
      "kopi,coffee,cafe,resto,warung,makan,minum,gofood,grabfood,shopeefood,bakso,mie,nasi,ayam,soto,starbucks,janji jiwa,kenangan,mixue,mcd,kfc,hokben,indomaret,alfamart",
  },
  {
    id: "cat_exp_transport",
    name: "Transportasi",
    type: "EXPENSE",
    icon: "car",
    keywords:
      "goride,gocar,grab,gojek,bensin,pertamina,shell,spbu,parkir,tol,etoll,kereta,kai,mrt,lrt,transjakarta,busway,ojek,taksi,bluebird,maxim",
  },
  {
    id: "cat_exp_shopping",
    name: "Belanja",
    type: "EXPENSE",
    icon: "shopping-bag",
    keywords:
      "shopee,tokopedia,lazada,blibli,tiktok shop,supermarket,hypermart,superindo,transmart,uniqlo,baju,sepatu,elektronik,belanja,mall",
  },
  {
    id: "cat_exp_bills",
    name: "Tagihan & Utilitas",
    type: "EXPENSE",
    icon: "zap",
    keywords:
      "pln,listrik,token,pdam,air,indihome,biznet,firstmedia,wifi,internet,pulsa,paket data,telkomsel,xl,indosat,tri,smartfren,bpjs,cicilan,sewa,kos,kontrakan",
  },
  {
    id: "cat_exp_health",
    name: "Kesehatan",
    type: "EXPENSE",
    icon: "heart-pulse",
    keywords:
      "apotek,kimia farma,k24,halodoc,alodokter,dokter,klinik,rumah sakit,rs,obat,vitamin,lab,medical",
  },
  {
    id: "cat_exp_entertainment",
    name: "Hiburan",
    type: "EXPENSE",
    icon: "film",
    keywords:
      "netflix,spotify,youtube,disney,bioskop,xxi,cgv,cinepolis,steam,playstation,game,topup game,konser,tiket",
  },
  {
    id: "cat_exp_transfer",
    name: "Transfer & Top Up",
    type: "EXPENSE",
    icon: "arrow-left-right",
    keywords:
      "top up,topup,isi saldo,gopay,dana,ovo,shopeepay,linkaja,transfer,bi-fast,bifast,virtual account,va",
  },
  {
    id: "cat_exp_other",
    name: "Pengeluaran Lain",
    type: "EXPENSE",
    icon: "circle-ellipsis",
    keywords: "lainnya,lain,misc,admin,biaya",
  },
  {
    id: "cat_inc_salary",
    name: "Gaji",
    type: "INCOME",
    icon: "briefcase",
    keywords: "gaji,payroll,salary,upah,tunjangan,thr",
  },
  {
    id: "cat_inc_freelance",
    name: "Bonus & Freelance",
    type: "INCOME",
    icon: "sparkles",
    keywords: "bonus,freelance,proyek,project,komisi,insentif,fee,honor",
  },
  {
    id: "cat_inc_sales",
    name: "Penjualan",
    type: "INCOME",
    icon: "store",
    keywords: "penjualan,jual,order,pembayaran,pelanggan,invoice,bayar",
  },
  {
    id: "cat_inc_other",
    name: "Pemasukan Lain",
    type: "INCOME",
    icon: "wallet",
    keywords: "refund,cashback,bunga,dividen,hadiah,kiriman,terima",
  },
] as const;

export function seedDefaultCategories(
  database: ExpoSQLiteDatabase<typeof schema>
): void {
  database.transaction((tx) => {
    for (const cat of DEFAULT_CATEGORIES) {
      tx.insert(categories).values(cat).onConflictDoNothing().run();
    }
  });
}
