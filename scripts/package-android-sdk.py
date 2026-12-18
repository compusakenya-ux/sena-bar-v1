#!/usr/bin/env python3
"""
Packages the native Android Gradle project (Sena-Bar POS V1.1) into a
ready-to-download ZIP archive under public/downloads/ along with a JSON
manifest for the in-page download experience.
"""

import hashlib
import json
import os
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ANDROID_DIR = ROOT / "android-app"
WORKFLOW_FILE = ROOT / ".github" / "workflows" / "build-android-apk.yml"
OUT_DIR = ROOT / "public" / "downloads"
ZIP_NAME = "Sena-Bar-POS-V1.1-Android-Gradle-SDK.zip"
ZIP_PATH = OUT_DIR / ZIP_NAME
MANIFEST_PATH = OUT_DIR / "android-v1.1-manifest.json"
ARCHIVE_PREFIX = "Sena-Bar-POS-V1.1-Android"

FORBIDDEN_FIREBASE_TOKENS = (
    "com.google.firebase",
    "com.google.gms.google-services",
    "firebase-bom",
    "google-services.json",
)


def main() -> None:
    if not ANDROID_DIR.is_dir():
        raise SystemExit(f"Missing Android project directory: {ANDROID_DIR}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    included_files: list[dict[str, object]] = []

    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for path in sorted(ANDROID_DIR.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(ANDROID_DIR).as_posix()
            if rel.startswith((".gradle/", "build/", "app/build/", ".idea/")):
                continue

            # Guardrail: ensure zero Firebase code/plugins leak into the Gradle project
            if path.suffix in {".kts", ".kt", ".xml", ".properties"}:
                content = path.read_text(encoding="utf-8", errors="ignore")
                for token in FORBIDDEN_FIREBASE_TOKENS:
                    if token in content:
                        raise SystemExit(f"Forbidden Firebase reference '{token}' found in {rel}")

            arcname = f"{ARCHIVE_PREFIX}/{rel}"
            zf.write(path, arcname)
            included_files.append({
                "path": rel,
                "bytes": path.stat().st_size,
            })

        if WORKFLOW_FILE.is_file():
            workflow_rel = ".github/workflows/build-android-apk.yml"
            zf.write(WORKFLOW_FILE, f"{ARCHIVE_PREFIX}/{workflow_rel}")
            included_files.append({
                "path": workflow_rel,
                "bytes": WORKFLOW_FILE.stat().st_size,
            })

    zip_bytes = ZIP_PATH.read_bytes()
    sha256 = hashlib.sha256(zip_bytes).hexdigest()

    manifest = {
        "appName": "Sena-Bar POS V1.1",
        "versionName": "1.1.0",
        "versionCode": 2,
        "applicationId": "com.poughkeepsie.senabarpos.v11",
        "archiveFileName": ZIP_NAME,
        "downloadPath": f"/downloads/{ZIP_NAME}",
        "archiveSizeBytes": len(zip_bytes),
        "archiveSizeKB": round(len(zip_bytes) / 1024, 1),
        "sha256": sha256,
        "fileCount": len(included_files),
        "buildSystem": "Gradle 8.10.2 (AGP 8.7.3 · Kotlin 2.0.21 · Compose Material 3)",
        "database": "Room SQLite 2.6.1 (Offline-First)",
        "cloudSync": "Google Drive v3 & Google Sheets v4 via Direct OAuth (NO Firebase)",
        "isPwa": False,
        "usesFirebase": False,
        "files": included_files,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Packaged {ZIP_PATH} ({len(included_files)} files, {len(zip_bytes)} bytes, sha256={sha256[:12]}...)")


if __name__ == "__main__":
    main()
