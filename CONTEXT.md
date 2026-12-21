1. Scope & Kebutuhan Aplikasi — MonGone
Nama Aplikasi: MonGone (tagline/animasi: MonGone → MoneyGone).

Target: Aplikasi pencatatan keuangan pribadi berbasis Android (sideload APK / Dev Build, bukan Play Store).

Prinsip Utama: Local-First (Offline-First) tanpa backend server berbayar.

Animated Splash Screen:

Native splash menggunakan expo-splash-screen (background solid agar zero-flash saat cold start).

Dilanjutkan custom JS/UI Splash Overlay berdurasi ~1.5–2 detik menggunakan Moti / Reanimated:

Teks MonGone muncul (fade/scale).

Animasi extend / morphing huruf secara halus berubah menjadi MoneyGone.

Fade-out mulus langsung masuk ke Dashboard.

Integrasi Akun: Login Google Account (OAuth 2.0 scope minimal: drive.file & spreadsheets) untuk backup database/arsip nota dan export pembukuan.

4 Jalur Input Transaksi:

Manual: Form ringkas pemasukan/pengeluaran.

Speech-to-Text: Input suara bahasa Indonesia (on-device).

OCR Nota & Share Intent: Foto struk fisik, screenshot marketplace, atau langsung Share bukti transfer dari m-Banking/e-Wallet ke aplikasi.

Auto-Capture Notifikasi (Strict Whitelist): Mendengarkan notifikasi masuk/keluar secara real-time khusus dari 5 aplikasi: m-BCA / myBCA, OCTO Mobile, GoPay / Gojek, Shopee / ShopeePay, dan DANA.

Dokumentasi & Export:

Arsip foto nota tertata otomatis di internal storage (YYYY-MM/NOTA_YYYYMMDD_HHmmss.jpg).

Export pembukuan per bulan / per tahun ke Google Sheets dan file .xlsx lokal.


=============================


Tech StackLayerTeknologiKeteranganFramework MobileReact Native (Expo Dev Client / Prebuild) + TypeScriptWajib Dev Client untuk mendukung modul native Kotlin.UI, Styling & MotionNativeWind + Gluestack UI + Moti / Reanimated + expo-image + expo-splash-screenRingan, rapi, animasi splash MonGone → MoneyGone 60fps, dan lazy-load thumbnail nota.Local DatabaseExpo SQLite + Drizzle ORMPenyimpanan offline instan; nominal wajib INTEGER.Auth & CloudGoogle Sign-In + Google Drive / Sheets API v4Sync/backup manual atau saat app aktif (bukan background worker).Voice Inputexpo-speech-recognitionAndroid SpeechRecognizer bawaan.OCR & ImageGoogle ML Kit Text Recognition + expo-image-manipulatorOCR offline di perangkat + kompresi wajib sebelum proses.Share Sheetexpo-share-intentMenerima image/* dan text/plain dari Android Share Sheet.Notif ListenerExpo Module (Kotlin) + Config PluginNotificationListenerService native + SharedPreferences FIFO queue.ParsingRegex Lokal (+ fallback opsional Gemini Flash API free tier)Ekstraksi nominal, biaya admin, merchant, tanggal, dan tipe IN/OUT.Export EngineSheetJS (xlsx) + expo-sharing + Sheets API v4Generate laporan .xlsx lokal dan Google Sheets multi-tab.

==============================

Skema Database Lokal (SQLite + Drizzle)
transactions

id (TEXT / UUID)

type ('INCOME' | 'EXPENSE')

amount (INTEGER — Rupiah penuh tanpa desimal)

admin_fee (INTEGER — default 0)

category_id (TEXT)

title (TEXT — nama merchant / pengirim / penerima)

notes (TEXT)

transaction_date (TEXT — ISO YYYY-MM-DD HH:mm:ss)

input_source ('MANUAL' | 'VOICE' | 'OCR_PHYSICAL' | 'OCR_MARKETPLACE' | 'SHARE_INTENT' | 'NOTIFICATION_AUTO')

status ('CONFIRMED' | 'DRAFT')

source_app (TEXT — opsional, nama package asal untuk auto-capture)

receipt_uri (TEXT — path internal YYYY-MM/NOTA_...jpg atau link Drive)

created_at (TEXT)

categories — id, name, type, icon

sync_logs — id, last_synced_at, drive_backup_file_id

===================================

Kriteria Code Review Kritikal (Mandatory Gate)
Setiap task yang menyentuh file/performa/native/animasi wajib lolos audit 4 poin ini sebelum lanjut ke task berikutnya:

Battery Drain Guard:

NotificationListenerService wajib membuang package di luar 5 whitelist (com.bca, com.bca.mybca.omni.android, id.co.cimbniaga.mobile.android, com.gojek.gopay, com.gojek.app, com.shopee.id, id.dana) di baris pertama.

Wajib ada pre-filter kata kunci transaksi (Rp, transfer, bayar, terima, dll.); khusus com.shopee.id dan com.gojek.app wajib lolos regex Rp.

Dilarang menjalankan API call / Google Drive sync di background.

Internal Storage Guard:

Foto struk/bukti transfer wajib dikompres via expo-image-manipulator (lebar max 1280px, JPEG quality 0.8) sebelum OCR dan sebelum disimpan ke YYYY-MM/NOTA_...jpg.

Hapus file cache/temporary URI dari kamera atau Share Intent segera setelah dicopy ke folder arsip internal.

Batasi queue SharedPreferences Kotlin maksimal 100 item (FIFO) + deduplikasi hash SHA-256 (window 60 detik).

Performance & UI Jank Guard:

Splash Screen Guard: Animasi MonGone → MoneyGone wajib dijalankan di UI thread via Reanimated/Moti, durasi singkat (maks ~2 detik), dan tidak boleh memblokir proses init SQLite / Share Intent (skip atau percepat jika app dibuka dari Share Intent agar langsung masuk layar konfirmasi).

Gunakan expo-image untuk thumbnail nota di riwayat transaksi.

Pemindahan antrian notifikasi ke SQLite saat AppState === 'active' wajib dibungkus satu db.transaction (batch insert).

Gunakan FlatList / FlashList untuk riwayat transaksi.

Data Integrity Guard:

Nominal uang wajib INTEGER (Rupiah penuh tanpa desimal).

Tanggal wajib ISO YYYY-MM-DD HH:mm:ss.


====================================


Daftar Skill Wajib (Simpan di .agents/ / Instruksi Antigravity)
Technical Skills:

expo-rn-ts: Expo Dev Client/Prebuild, TypeScript strict, Expo Router, expo-image, expo-file-system, expo-splash-screen.

tailwind-ui-ux: NativeWind + Gluestack UI + Moti/Reanimated (clean minimalist layout, high-contrast typography nominal, thumb-friendly buttons, smooth splash morphing).

sqlite-drizzle: expo-sqlite + Drizzle ORM, nominal INTEGER, batch db.transaction, query strftime.

notification-listener-android: Native Kotlin NotificationListenerService + Config Plugin AndroidManifest.xml (5 app whitelist + keyword pre-filter + FIFO queue).

share-intent-ocr: expo-share-intent, expo-image-manipulator (resize max 1280px), ML Kit OCR, expo-speech-recognition.

google-sheets-xlsx: Google Sign-In (drive.file, spreadsheets), Sheets API v4, SheetJS (xlsx).

Workflow & Output Quality Skills:

caveman: Gaya respon ultra-ringkas, langsung kode/diff, tanpa basa-basi pembuka/penutup untuk menghemat token limit.

super-power: Fokus pada eksekusi production-ready, tipe data ketat, dan penanganan edge-case (offline, token expired, app killed).

antislop: Larang keras placeholder // TODO, fungsi dummy, boilerplate berlebihan, atau penjelasan teoritis yang tidak diminta.


===================================


Strategi Subagent (Isolasi Konteks di Antigravity)
Subagent A (native-android-agent): Expo Module Kotlin (NotificationListenerService, PendingNotificationStore, Module.kt) & Config Plugin withNotificationListener.js.

Subagent B (db-storage-agent): Skema Drizzle ORM, migrasi SQLite, helper kompresi & manajemen file arsip nota YYYY-MM/.

Subagent C (parser-qa-agent): Regex Parser (Voice, OCR Struk Fisik, OCR Marketplace, Resi m-Banking/e-Wallet, Notifikasi 5 app) + Unit Test Jest/Vitest.

Subagent D (ui-export-agent): Animated Splash Screen (MonGone → MoneyGone), komponen NativeWind/Gluestack UI, Dashboard/Riwayat/Draf, expo-share-intent, Google Sign-In, Sheets API v4, dan .xlsx export.


====================================


Penilaian & Review Per ItemItemNilaiCatatan Review & ImprovisasiScope Kebutuhan9/10Sudah fokus ke tujuan utama (mempermudah pencatatan, ringan, efisien). Revisi: Tambahkan Auto-Categorization Rule berbasis kata kunci/merchant lokal (mis. "Kopi" → Makan, "PLN" → Tagihan, "GoRide" → Transport) agar draf dari notifikasi/OCR tidak perlu dipilih kategorinya manual tiap kali.Tech Stack8.5/10Solid untuk offline-first & gratis. Celah: NotificationListenerService + expo-share-intent + ML Kit OCR adalah kombinasi native yang sensitif terhadap versi Expo SDK & New Architecture. Revisi: Kunci satu versi stabil sejak Task 1; pakai @react-native-ml-kit/text-recognition yang terbukti kompatibel dengan prebuild; tambahkan FlashList sebagai pengganti FlatList untuk riwayat transaksi panjang.Skema DB (SQLite + Drizzle)8/10Nominal INTEGER & tanggal ISO sudah benar. Celah Minor/Major: Belum ada raw_hash (UNIQUE) dan index kolom, sehingga risiko duplikat transaksi saat user meng-impor antrian notif atau mem-backup ulang cukup tinggi, dan query filter bulanan akan melambat saat transaksi mencapai ribuan. Revisi: Tambahkan kolom raw_hash (unique nullable), is_deleted (soft delete opsional untuk sinkronisasi aman), serta index pada transaction_date, type, dan status.Kriteria Code Review9/104 Guard (Battery, Storage, Perf, Integrity) sudah sangat bagus. Revisi: Tambahkan 1 gate wajib: Crash & Permission Resilience Guard—karena izin Notification Access, Camera, Microphone, dan OAuth Token bisa dicabut pengguna kapan saja di Android, aplikasi tidak boleh force close dan wajib menampilkan fallback UI yang ramah.Skillset9/10Kombinasi technical + workflow (caveman, super-power, antislop) sudah pas. Revisi: Tambahkan android-native-debug (khusus adb logcat, build Gradle error, dan pengecekan Battery Optimization di OEM agresif) pada native-android-agent.Strategi Subagent8.5/10Isolasi konteks sudah rapi. Celah: parser-qa-agent memegang Share Intent sekaligus Regex & Tests, dan ui-export-agent terlalu gemuk (UI + Splash + Share Sheet + Google Auth + Export). Revisi: Pindahkan integrasi expo-share-intent ke ui-export-agent (karena erat dengan navigasi/Quick Sheet), dan biarkan parser-qa-agent 100% murni logika (OCR wrapper, Voice wrapper, Regex parser, Auto-categorizer, Jest tests).Task Breakdown8/10Urutan sudah logis. Celah: Belum ada task khusus seeding kategori default + auto-categorizer, serta verifikasi permission Android 13–15. Revisi: Gabungkan seeding kategori & index DB ke Task 3, dan tambahkan pengecekan permission & OEM battery guide di Task 7.AGENTS.md9/10Padat dan hemat token. Perlu update pada skema DB (raw_hash + index), gate ke-5 (Permission Resilience), dan pembagian ulang subagent di atas.


======================================


Celah & Potensi Issue (Software & Hardware)
Dari Sisi Software:

Double Counting (Major): Transfer dari m-BCA ke GoPay/DANA akan memicu 2 notifikasi sekaligus (1 EXPENSE di m-BCA, 1 INCOME di GoPay/DANA). Tanpa fitur penanda "Internal Transfer" / Abaikan di tab Draf, saldo/pengeluaranmu akan terlihat membengkak 2x lipat.

Notifikasi Ganda & Teks Terpotong (Minor): Beberapa versi Android menampilkan teks notifikasi versi ringkas di EXTRA_TEXT dan lengkap di EXTRA_BIG_TEXT, atau mengirim ulang notifikasi saat sinyal berubah. Solusi: tetap pakai raw_hash unik di SQLite + window deduplikasi 60 detik di Kotlin.

Token OAuth Expired (Minor): Karena local-first, saat pengguna klik Export setelah lama tidak sync, token Google akan expired. Wajib ada silent refresh atau tombol re-auth halus tanpa kehilangan data lokal.

Konflik expo-share-intent saat Cold Start (Major): Jika aplikasi dibuka dari tombol Share m-Banking, animasi Splash Screen bisa menimpa atau menunda layar konfirmasi. Wajib auto-skip splash jika hasShareIntent === true.

Dari Sisi Hardware & OS:

Background Kill oleh OEM Android (Major): HP Xiaomi/HyperOS, Oppo/ColorOS, Vivo, atau Samsung sangat agresif mematikan NotificationListenerService saat layar mati lama. Solusi: Sediakan 1 halaman/banner singkat di Pengaturan aplikasi dengan tombol langsung ke Android Battery Optimization ("No Restrictions").

RAM Spike saat OCR & Export (Minor): HP dengan RAM 4–6 GB bisa terasa lambat/hangat jika memproses foto kamera 50 MP langsung ke ML Kit OCR. Solusi: Wajib resize ke lebar max 1280px sebelum OCR dan selalu hapus file cache sementara setelah disalin ke YYYY-MM/.

Storage Bengkak Jangka Panjang (Minor): Jika 1 hari ada 3 foto nota (@300 KB), 1 tahun memakan ~320 MB. Masih ringan, tapi sediakan opsi di halaman Pengaturan untuk "Bersihkan Foto Nota > 1 Tahun" (data angka transaksi di SQLite tetap aman).


====================================


Solusi Pencegahan & Penanggulangan (Siap Eksekusi Antigravity)IssueLevelPencegahan (Sebelum Terjadi)Penanggulangan (Saat Terjadi / Fallback)Target Layer / Task1. Double Counting (Transfer m-BCA → GoPay/DANA)MajorDi parser, deteksi pola kata kunci top up/transfer ke ke e-wallet whitelist lalu tandai draf dengan badge Kemungkinan Transfer Internal.Sediakan 2 tombol cepat di Tab Draf: Abaikan (Internal Transfer) (status = 'IGNORED') dan Gabung; query agregasi Dashboard & Export wajib filter WHERE status = 'CONFIRMED'.parser-qa-agent (Task 5) & ui-export-agent (Task 6)2. Notifikasi Ganda & Teks TerpotongMinorDi Kotlin, selalu prioritaskan EXTRA_BIG_TEXT daripada EXTRA_TEXT. Terapkan deduplikasi hash SHA-256 (window 60 detik) di PendingNotificationStore.Di SQLite, pasang constraint UNIQUE pada kolom raw_hash dan gunakan ON CONFLICT DO NOTHING saat batch insert di db.transaction.native-android-agent (Task 4) & db-storage-agent (Task 3)3. Token OAuth Google ExpiredMinorBungkus semua panggilan Drive/Sheets API dalam satu interceptor helper yang mengecek status token & memanggil silent refresh sebelum request.Jika response 401 Unauthorized atau refresh gagal, tahan proses export, simpan state filter user, tampilkan tombol Login Ulang Google tanpa menghapus/mengubah data SQLite lokal.ui-export-agent (Task 7)4. Konflik expo-share-intent vs Splash ScreenMajorDi root layout (_layout.tsx), cek hasShareIntent sebelum me-render SplashScreenOverlay.Jika hasShareIntent === true, langsung bypass animasi MonGone → MoneyGone (SplashScreen.hideAsync()) dan arahkan navigasi langsung ke Quick Confirmation Sheet.ui-export-agent (Task 2 & Task 6)5. Background Kill oleh OEM Android (HyperOS/ColorOS/OneUI)MajorDi halaman Pengaturan, cek status isNotificationServiceEnabled() + tampilkan status kesehatan listener (terakhir kali menangkap notif).Jika izin mati atau app berjalan di OEM agresif, tampilkan banner dengan 2 shortcut intent Android: Buka Notification Access dan Set Baterai ke No Restrictions.native-android-agent (Task 4) & ui-export-agent (Task 6)6. RAM Spike saat OCR & ExportMinorWajib jalankan expo-image-manipulator (width: 1280, compress: 0.8, JPEG) sebelum URI masuk ke ML Kit OCR. Saat export .xlsx tahunan, query hanya kolom yang dibutuhkan (hindari SELECT * beserta path tidak perlu).Tampilkan loading overlay saat proses kompresi/OCR/export berjalan, dan bungkus pemrosesan OCR dalam try/catch agar jika memori penuh app tidak force close dan tetap memberi opsi input manual.db-storage-agent (Task 3) & parser-qa-agent (Task 5)7. Storage Bengkak Jangka PanjangMinorSimpan foto hasil kompresi saja (bukan file asli kamera) ke folder terstruktur YYYY-MM/NOTA_...jpg, dan hapus URI cache/temp segera setelah proses copy selesai.Tambahkan fitur di Pengaturan: Bersihkan Foto Nota > 1 Tahun (menampilkan ukuran MB yang terpakai, menghapus file fisik di storage + set receipt_uri = NULL, tanpa menyentuh angka transaksi di SQLite).db-storage-agent (Task 3) & ui-export-agent (Task 6)


=======================================


