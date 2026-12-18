# Sena-Bar POS V1.1 — Native Android Gradle SDK & APK Guide

This repository contains the complete **native Android Kotlin + Jetpack Compose + Room SQLite** project for **Sena-Bar POS V1.1** under `/android-app` (NO Firebase integration and NOT a PWA).

## 1. Download the Gradle SDK Directly From the App Page
Click **Download V1.1 SDK** on the Sena-Bar POS page to download `Sena-Bar-POS-V1.1-Android-Gradle-SDK.zip` directly to your device.

## 2. Build the `.apk` with Gradle
- **Android Studio**: Unzip `Sena-Bar-POS-V1.1-Android-Gradle-SDK.zip`, open the folder in Android Studio (JDK 17 / Android SDK 35), and choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- **Gradle CLI**:
  ```bash
  cd android-app
  gradle testDebugUnitTest assembleDebug --no-daemon
  ```
  The APK is output at `android-app/app/build/outputs/apk/debug/app-debug.apk`.

## 3. Automatic Cloud APK Build via GitHub Actions
Push this repository to `compusakenya-ux/sena-bar-pos`. The included `.github/workflows/build-android-apk.yml` automatically compiles and attaches `Sena-Bar-POS-V1.1-Android.apk` under GitHub Actions artifacts.

---
*Made by Poughkeepsie Limited*
