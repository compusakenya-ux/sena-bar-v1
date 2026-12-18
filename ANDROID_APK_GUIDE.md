# Native Android App & APK Guide — Sena-Bar POS

A complete **native Android application** (Kotlin + Jetpack Compose + Material 3 + Room SQLite Offline Database + Google Drive/Sheets Sync + Native Android `PdfDocument` & Excel CSV Export) lives in `/android-app/`. This is a true native Android codebase, **not** a PWA or WebView wrapper.

---

## Option 1: Automatic Downloadable `.apk` via GitHub Actions (No Android Studio Required)

1. Push this project to your GitHub repository: `compusakenya-ux/sena-bar-pos`.
2. Open **https://github.com/compusakenya-ux/sena-bar-pos/actions**.
3. Click the **Build Native Android APK (Sena-Bar POS)** workflow run (it starts automatically on every push to `main`, or click **Run workflow**).
4. Under **Artifacts**, download **`Sena-Bar-POS-Android-APK`** and unzip **`Sena-Bar-POS-Android.apk`**.
5. Copy `Sena-Bar-POS-Android.apk` to your Android phone/tablet and tap to install (enable *Install unknown apps* if prompted).

---

## Option 2: Compile Locally in Android Studio

1. Open the `/android-app` folder in **Android Studio** (Ladybug or newer, JDK 17).
2. Let Gradle sync dependencies.
3. Choose **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or run `gradle assembleDebug` inside `android-app/`).
4. Install `android-app/app/build/outputs/apk/debug/app-debug.apk` onto your Android device.

---

### Native Android Features Included
- **Offline-First Room SQLite DB** (`sena_bar_pos_offline.db`) with Kenyan bar catalog (Local Beers, Spirits & Tots, Wines & Ciders, Soft Drinks, Nyama Choma)
- **M-Pesa & Cash ONLY** in **KES** with strictly **KES 0 (No Taxes Billed)**
- **3-Layer RBAC PIN Login**: Admin/Manager (`1111`), Supervisor (`2222`), Waiter (`3333` / `4444`)
- **Facility Header Setup** (Name, Telephone, Address, M-Pesa Till, Assigned Google Drive Emails)
- **Native Google Sign-In + Google Drive/Sheets REST Sync** (`drive.file` + `spreadsheets`) with write confirmation dialog
- **Native Android PDF (`PdfDocument`) & Excel/CSV Export** via Android Share Sheet (`FileProvider`)
- **Persistent Footer**: `Made by Poughkeepsie Limited`
