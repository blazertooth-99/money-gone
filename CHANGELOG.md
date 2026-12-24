# Changelog

All notable changes to **MoneyGone (MonGone)** are documented in this file.

---

## [1.3.3-meow] — 2026-12-24 (`theme/meow-cat-v2` branch · Theme v2)

### Added
- **About MoneyGone Meow Menu & Pop-up Dialog (`Pengaturan`):**
  - Added a dedicated `About MoneyGone Meow` card at the bottom of the Settings tab featuring the custom straw-hat `?` cat icon (`cat_about_hat`).
  - Added `AboutDialog` center pop-up modal with an overlapping top-center circular heart-eyes cat avatar (`cat_about_love`), soft circular Close (`×`) button at top-right (48dp+ hit target, backdrop & hardware Back dismissal), dynamic version readout (`v 1.3.3`), developer credit (`Developed by Lancea (blazertooth-99)`), and direct GitHub profile link button.
  - Published standalone Android Release APK `MoneyGone-Meow-v1.3.3-meow-android.apk` (`version 1.3.3`, `versionCode 7`).

---

## [1.3.2-meow] — 2026-12-24 (`theme/meow-cat-v2` branch · Hotfix & Optimization)

### Fixed
- **Force Close & Unresponsive Freeze on `Meow Pink` (Critical Root Cause):** Removed conflicting `Appearance.setColorScheme("light")` call inside `ThemeProvider` that ping-ponged infinitely against `Uniwind.setTheme("pink")` on Dark-Mode Android devices, and deduplicated runtime theme sync with `lastAppliedTargetRef` (0 redundant switches, 0 ANR).
- **Splash Screen `MoneyGone` Logo Alignment Bug:** Replaced Android Fabric `react-native-svg` `<SvgText>`/`<TSpan>` wordmark (which shifted letter fills right of the outline) with crisp studio-drawn transparent PNG assets (`assets/meow-splash-logo-{light,dark}.png` & `assets/meow-header-logo-{light,dark}.png`) featuring peeking calico cat, cat-head `'M'`, paw accents, curled tail, `MEOW EDITION` ribbon, and warm-cream die-cut strokes for Dark Mode.

### Performance & Responsiveness
- **Zero-Overhead Static `CatSticker`:** Split `CatSticker` into a memoized `StaticCatSticker` (using hardware-cached `expo-image`, zero Reanimated worklets / `useReducedMotion` subscriptions when `animate="none"`), eliminating 15–40 unnecessary worklet allocations per screen & FlashList scroll.
- **Streamlined `BalanceMoodCat` & Navigation:** Reduced hero crying/smiling balance animation to a single lightweight shared value, kept compact badges static, wrapped `TransactionCard`, `PawWatermark`, and `FloatingMeowTabBar` in `React.memo`, memoized the `tabBar` callback, shortened splash transition to `1.45s` with a `2.2s` hard safety timer, and bumped `version` to `1.3.2` (`versionCode: 6`).

---

## [1.3.1-meow] — 2026-12-24 (`theme/meow-cat-v2` branch · Theme v2)

### Added
- **Release APK Siap Download**: `MoneyGone-Meow-v1.3.1-meow-android.apk` (berbasis fitur lengkap v1.3.0, `versionName 1.3.0` / `versionCode 5` tetap terkunci, OAuth-compatible `com.mongone.app`).
- **Redesigned Cat-Themed Wordmark (`MeowBrandWordmark`)**:
  - Menggantikan logo collegiate/baseball lama di **Splash Screen** (`MonGone` → `MoneyGone` + pita ilustrasi `MEOW EDITION`) dan **Dashboard Header** (`MonGone` dengan kepala kucing `'M'`, telinga, cakar mini, & ekor meliuk di `'e'`).
  - Adaptif penuh untuk 3 tema (`Meow Warm`, `Meow Pink`, dan `Meow Cocoa` dengan warm die-cut sticker outline).
- **Upgraded Dashboard Crying & Smiling Balance Mascot (`BalanceMoodCat`)**:
  - Saldo **minus (merah)** pada kartu Bulan & Tahun menampilkan kucing menangis (`cat_worried_flat`) dengan animasi tetesan air mata pastel & getar lembut.
  - Saldo **positif (plus)** pada kartu Bulan & Tahun menampilkan kucing ceria tersenyum (`cat_cheerful_calico`) dengan animasi bounce & kilau bintang.
- **2nd Light Theme — "Meow Pink" (Blushing Peonies Palette)**:
  - Custom Uniwind `@variant pink` + `PINK_PALETTE` built around `#FCEEED` (Blush Petal), `#F7C6C2` (Soft Peony), `#F7A49E` (Coral Peony), `#D9D7C2` (Muted Sage Cream), and `#948D71` (Olive Stem) with WCAG AA espresso-plum ink (`#3E3031`) and botanical sage/rose-terracotta financial semantics.
  - Backward-compatible persistence (`mongone-theme.json` stores `{ preference, lightVariant }`; legacy configs default cleanly to `warm`).
- **Redesigned Comfy Theme Picker (`Pengaturan`)**:
  - Two-tier layout: minimalist mode pill (`Terang` · `Gelap` · `Sistem`) + two symmetric mini-swatch palette cards (`Meow Warm` & `Meow Pink`) + dynamic status badge (`Meow Warm`, `Meow Pink`, `Meow Cocoa`, `Sistem · ...`).
- **Additional Cat Ornaments (All 3 Themes)**:
  - `Riwayat` Calendar View: soft bottom-right `cat_wink_calico` background watermark (`0.13` Light / `0.11` Dark) with opaque cell backing preserving full numeral & dot contrast.
  - `Catat Transaksi`: reactive peeking cat (`cat_peeking_grey` / `cat_starry_yellow`) on the top-right lip of `NOMINAL (IDR)`.
  - `Grafik & Rekap`: reactive cashflow-mood peeking cat (`BalanceMoodCat`) perched on the top-right edge of the `ARUS KAS` card.
- **Meow / Cat Theme v2 Reskin**:
  - **Meow Warm (Light Mode)**: Warm cream canvas (`#FFF8EE`), ivory cards (`#FFFFFF`), espresso ink (`#3E3233`), category-tinted pastel pill cards (Peach `#FDEBD8`, Butter `#FDF3D0`, Sage Mint `#E1F2E4`, Sky Mist `#E2EFF8`, Blush `#F3E7F2`), and subtle SVG paw-print watermark (`PawWatermark`).
  - **Meow Cocoa (Dark Mode)**: Warm Deep Cocoa (`#1B1615`) and Roasted Mocha (`#251F1E`) surfaces with low-opacity warm tints and WCAG AA coral/mint/butter accents — zero cold blue-navy or harsh black.
- **Sliced 26-Cat Asset Pipeline (`assets/cats/light` & `assets/cats/dark`)**:
  - Connected-component + proximity clustering sprite slicing from the hand-drawn cat pack (preserving whiskers, `?` marks, and swirls with zero neighbor bleed).
  - Pre-baked anti-aliased warm-cream (`#FFF6E9`) **die-cut sticker variants** for Dark Mode, automatically rendered via centralized `CatAssets` registry (`src/constants/catAssets.ts`) and `CatSticker` component.
- **Cozy UX & Mascot Placements**:
  - **Floating Pill Bottom Navigation** with expressive cat stickers that swap expression on active tab and keep `360dp` legibility.
  - **Reactive Peeking Balance Mascot** on Dashboard (starry-eyed surplus, calm zero, worried flat deficit).
  - **Vertical Date Timeline** in Riwayat List View with dot markers and category-tinted pastel transaction pills.
  - **`MeowConfirmDialog`**: Custom confirmation modal with peeking `cat_shocked_white` for single delete / receipt purge and dramatic `cat_dead_orange` (`X X`) for batch delete.
  - Peeking cat accents on `SimpleDatePickerModal`, `MonthYearPickerModal`, Catat Expense/Income toggle, reduced-motion-aware OCR loading wobble, empty states, and reactive Auto-Capture permission status.
- **Separate Meow Build Configuration**:
  - Variant-aware `app.config.js` supporting default OAuth-compatible `com.mongone.app` (`APP_VARIANT=meow`) and opt-in side-by-side `com.mongone.app.meow` (`APP_VARIANT=meow-standalone`).
  - Custom Meow launcher icons (`assets/meow-app-icon.png` & `assets/meow-adaptive-icon.png`) and Meow-specific CI artifact naming (`MoneyGone-Meow-<tag>-android.apk`).
- **Documentation**: Senior-level `README.md` tailored for Theme v2 Meow Edition and full `CHANGELOG.md`.

### Preserved (Strict Feature Freeze)
- All SQLite/Drizzle schemas & queries, integer Rupiah math, Voice STT, high-res tiled OCR + non-receipt validation, Kotlin `NotificationListenerService`, Share Intent bypass, Edit/Batch Delete, Grafik & Rekap, Purge Receipts > 1 Year, `.xlsx` / Google Sheets export, and Google Drive backup remain 100% intact.

---

## [1.3.0] — 2026-12-24 (`main`)

### Added
- `SimpleDatePickerModal` calendar & time picker for Catat and Edit Transaction forms.
- Year stepper & tappable `MonthYearPickerModal` in Riwayat (List & Calendar views) and Dashboard.
- Yearly Balance (`Saldo Bersih Tahun`) summary card on Dashboard.
- New **Grafik & Rekap** tab (`analytics.tsx`) with interactive monthly/yearly SVG bar chart, category recap, and monthly breakdown; moved **Draf Notifikasi** into Pengaturan.
- GitHub Actions Android Gradle release workflow (`.github/workflows/release-android.yml`).

### Fixed
- **OCR Non-Receipt Rejection**: Added `validateReceiptText()` and phone-number/timestamp stripping so WhatsApp chat screenshots and non-financial images are rejected before saving or prefilling.
- **Auto-Clearing Form & OCR Errors**: Validation errors and transient OCR notices automatically clear on edits, mode switches, candidate selection, or timeout.
- **Purge Receipt Photos > 1 Year**: Now queries SQLite by `transaction_date < cutoff` in addition to filename dates, and archives OCR receipts under their parsed date folder.
- Consistent compact `M` icon header across all tabs.

---

## [1.2.0] — 2026-12-23 (`main`)

### Added
- Long-receipt high-res OCR with automatic overlapping vertical tiling (`ocrService.ts`), bottom-up total prioritization, OCR digit-confusion recovery, and tappable candidate nominal pills.
- Single & multi-select batch delete in Riwayat with atomic SQLite transactions and orphan receipt file cleanup.
- Tap-to-edit `TransactionEditModal` with unsaved-changes guard.
- Live OS check for Android `PowerManager.isIgnoringBatteryOptimizations()` alongside Notification Access in Pengaturan.

---

## [1.1.0] — 2026-12-22 (`main`)

### Added & Fixed
- Migrated UI styling to PanelUI Native + Uniwind (Tailwind CSS v4) + Reanimated 4 with Retro Warm Light & Retro Dark Navy palettes, dual Riwayat views, and 3D lettering splash animation.
- Resolved Android Uniwind `SafeAreaView` blank screen issue and Metro release bundle resolution (`expo-clipboard`).

---

## [1.0.0] — 2026-12-21 (`main`)

### Added
- Initial local-first Android release: SQLite + Drizzle ORM, Manual / Voice / OCR / Share Intent / 5-app Kotlin `NotificationListenerService` capture, Drafts inbox, Google Drive Backup, and `.xlsx` / Google Sheets export.
