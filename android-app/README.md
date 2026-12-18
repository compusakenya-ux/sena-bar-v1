# Sena-Bar POS V1.1 — Native Android Gradle App

Built with **Kotlin 2.0.21**, **Jetpack Compose (Material 3)**, **Jetpack Room SQLite**, and **Gradle 8.10.2**.

- **NO Firebase Integration**: Zero Firebase SDK, zero `google-services.json`, zero Firestore.
- **NOT a PWA**: 100% native Android app compiled via Gradle into a standard Android `.apk`.
- **Offline & Online Modes**: All sales, menu items, staff PINs, and facility settings persist locally in Room SQLite (`sena_bar_pos_offline.db`). Native `ConnectivityManager` monitors network availability and queues offline sales for Google Sheets sync when online.
- **Google Drive & Sheets Sync**: Direct Google Sign-In OAuth 2.0 (`drive.file` & `spreadsheets` scopes) + OkHttp REST calls to Google Sheets API v4 and Google Drive API v3 (with automatic writer sharing to assigned facility emails).
- **Kenyan Bar POS Rules**: M-Pesa and Cash only, all amounts in **KES**, strictly **NO taxes billed (KES 0)**, 3-layer RBAC PIN login (Waiter, Supervisor, Admin/Manager), native `PdfDocument` & Excel CSV exports via Android Share Sheet, editable Facility Header, and `"Made by Poughkeepsie Limited"` footer.

## Build the APK with Gradle

### Option A: Android Studio (Recommended)
1. Extract `Sena-Bar-POS-V1.1-Android-Gradle-SDK.zip`.
2. Open the extracted folder in **Android Studio** (JDK 17, Android SDK 35).
3. Wait for Gradle Sync (`Gradle 8.10.2` / AGP `8.7.3`) to complete.
4. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Install `app/build/outputs/apk/debug/app-debug.apk` on your Android tablet or phone.

### Option B: Command Line (Gradle)
```bash
gradle testDebugUnitTest assembleDebug --no-daemon
```
Output APK:
`app/build/outputs/apk/debug/app-debug.apk`

### Option C: GitHub Actions (Automatic Cloud APK)
Push this repository to `compusakenya-ux/sena-bar-pos`. The included `.github/workflows/build-android-apk.yml` runs unit tests and compiles `Sena-Bar-POS-V1.1-Android.apk` as a downloadable artifact.

## Configuring Google Drive & Sheets OAuth (No Firebase Required)
1. Open [Google Cloud Console → APIs & Services](https://console.cloud.google.com/apis/credentials).
2. Enable **Google Drive API** and **Google Sheets API**.
3. Create an **OAuth 2.0 Client ID** of type **Android**:
   - Package name (debug): `com.poughkeepsie.senabarpos.v11.debug`
   - Package name (release): `com.poughkeepsie.senabarpos.v11`
   - SHA-1 signing certificate fingerprint from your keystore (`keytool -list -v -keystore ~/.android/debug.keystore`).
4. No `google-services.json` or Firebase project is needed.

---
*Made by Poughkeepsie Limited*
