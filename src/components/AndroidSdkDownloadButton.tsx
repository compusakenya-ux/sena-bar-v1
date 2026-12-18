import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FolderArchive,
  Smartphone,
  X,
} from 'lucide-react';

interface AndroidSdkManifestFile {
  path: string;
  bytes: number;
}

interface AndroidSdkManifest {
  appName: string;
  versionName: string;
  versionCode: number;
  applicationId: string;
  archiveFileName: string;
  downloadPath: string;
  archiveSizeBytes: number;
  archiveSizeKB: number;
  sha256: string;
  fileCount: number;
  buildSystem: string;
  database: string;
  cloudSync: string;
  isPwa: boolean;
  usesFirebase: boolean;
  files: AndroidSdkManifestFile[];
}

interface AndroidSdkDownloadButtonProps {
  variant?: 'header' | 'sidebar' | 'login';
}

const GITHUB_ACTIONS_URL = 'https://github.com/compusakenya-ux/sena-bar-pos/actions';
const DEFAULT_DOWNLOAD_PATH = '/downloads/Sena-Bar-POS-V1.1-Android-Gradle-SDK.zip';
const DEFAULT_ARCHIVE_NAME = 'Sena-Bar-POS-V1.1-Android-Gradle-SDK.zip';

const FALLBACK_MANIFEST: AndroidSdkManifest = {
  appName: 'Sena-Bar POS V1.1',
  versionName: '1.1.0',
  versionCode: 2,
  applicationId: 'com.poughkeepsie.senabarpos.v11',
  archiveFileName: DEFAULT_ARCHIVE_NAME,
  downloadPath: DEFAULT_DOWNLOAD_PATH,
  archiveSizeBytes: 228676,
  archiveSizeKB: 223.3,
  sha256: '',
  fileCount: 27,
  buildSystem: 'Gradle 8.10.2 (AGP 8.7.3 · Kotlin 2.0.21 · Compose Material 3)',
  database: 'Room SQLite 2.6.1 (Offline-First)',
  cloudSync: 'Google Drive v3 & Google Sheets v4 via Direct OAuth (NO Firebase)',
  isPwa: false,
  usesFirebase: false,
  files: [],
};

export const AndroidSdkDownloadButton: React.FC<AndroidSdkDownloadButtonProps> = ({
  variant = 'sidebar',
}) => {
  const [open, setOpen] = useState(false);
  const [manifest, setManifest] = useState<AndroidSdkManifest>(FALLBACK_MANIFEST);
  const [showFiles, setShowFiles] = useState(false);
  const [downloadedNotice, setDownloadedNotice] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/downloads/android-v1.1-manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AndroidSdkManifest | null) => {
        if (!cancelled && data && data.downloadPath) {
          setManifest(data);
        }
      })
      .catch(() => {
        // Retain fallback metadata if manifest fetch fails offline
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText('gradle testDebugUnitTest assembleDebug --no-daemon');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard may be restricted in iframe sandboxes
    }
  };

  const buttonClass =
    variant === 'header'
      ? 'inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 text-xs font-semibold text-white bg-[#161412] hover:bg-[#292524] rounded-lg transition-colors whitespace-nowrap shrink-0'
      : variant === 'sidebar'
        ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-orange-100 bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 rounded-lg transition-colors whitespace-nowrap'
        : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={variant === 'header' ? 'Download V1.1 SDK' : undefined}
        title="Download Sena-Bar POS V1.1 Android Gradle SDK"
        className={buttonClass}
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {variant === 'header' ? (
          <span className="hidden sm:inline">Download V1.1 SDK</span>
        ) : (
          <span>Download Android V1.1 SDK</span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 text-[#181614]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-v11-sdk-title"
        >
          <div className="bg-white border border-[#E6E2DC] rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden text-left shadow-xl">
            {/* Dialog Header */}
            <div className="px-5 py-4 border-b border-[#ECE8E1] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#161412] text-orange-400 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="android-v11-sdk-title"
                    className="font-display text-base font-bold text-[#181614] truncate"
                  >
                    {manifest.appName} — Android Gradle SDK
                  </h2>
                  <p className="text-[11px] text-[#66605A] truncate">
                    Native Kotlin + Jetpack Compose · No Firebase · No PWA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Android V1.1 SDK download dialog"
                className="p-1.5 text-[#66605A] hover:text-[#181614] rounded-lg"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 space-y-4 overflow-y-auto text-xs text-[#3B3632] leading-relaxed">
              {/* Primary Direct Download Action */}
              <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E6E2DC] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold text-[#181614]">
                      Direct Device Download (Complete Gradle Project)
                    </p>
                    <p className="mt-0.5 text-[#57534E]">
                      Download the full self-contained Android V1.1 source archive—including Gradle
                      scripts, Kotlin Room SQLite offline database, direct Google Drive/Sheets
                      OAuth sync, PDF/Excel export, launcher icons, and unit tests.
                    </p>
                  </div>
                </div>

                <a
                  href={manifest.downloadPath}
                  download={manifest.archiveFileName}
                  onClick={() => {
                    setDownloadedNotice(true);
                    window.setTimeout(() => setDownloadedNotice(false), 6000);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Download {manifest.archiveFileName} ({manifest.archiveSizeKB} KB)
                </a>

                {downloadedNotice && (
                  <p role="status" className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Download started on your device. Extract the ZIP to open in Android Studio or build via Gradle.
                  </p>
                )}
              </div>

              {/* Clean Key-Value Technical Specs */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 px-1 text-xs">
                <div className="pb-2 border-b border-[#ECE8E1]">
                  <dt className="text-[#66605A]">Application ID &amp; Version</dt>
                  <dd className="font-mono text-[#181614] font-medium mt-0.5">
                    {manifest.applicationId} (v{manifest.versionName})
                  </dd>
                </div>
                <div className="pb-2 border-b border-[#ECE8E1]">
                  <dt className="text-[#66605A]">Gradle Toolchain</dt>
                  <dd className="text-[#181614] font-medium mt-0.5">{manifest.buildSystem}</dd>
                </div>
                <div className="pb-2 border-b border-[#ECE8E1]">
                  <dt className="text-[#66605A]">Offline Storage</dt>
                  <dd className="text-[#181614] font-medium mt-0.5">{manifest.database}</dd>
                </div>
                <div className="pb-2 border-b border-[#ECE8E1]">
                  <dt className="text-[#66605A]">Cloud Sync &amp; Exclusions</dt>
                  <dd className="text-[#181614] font-medium mt-0.5">
                    Google Drive &amp; Sheets · NO Firebase · NO PWA
                  </dd>
                </div>
              </dl>

              {/* Expandable Included Files List */}
              {manifest.files.length > 0 && (
                <div className="border border-[#E6E2DC] rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowFiles((prev) => !prev)}
                    aria-expanded={showFiles}
                    className="w-full px-3.5 py-2.5 bg-[#FAF9F7] hover:bg-[#F3F0EB] flex items-center justify-between text-xs font-medium text-[#181614]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FolderArchive className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
                      Inspect Included SDK Files ({manifest.fileCount} files · {manifest.archiveSizeKB} KB)
                    </span>
                    {showFiles ? (
                      <ChevronUp className="w-4 h-4 text-[#66605A]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#66605A]" aria-hidden="true" />
                    )}
                  </button>
                  {showFiles && (
                    <div className="max-h-44 overflow-y-auto divide-y divide-[#F0ECE6] bg-white px-3.5 py-1">
                      {manifest.files.map((file) => (
                        <div
                          key={file.path}
                          className="py-1.5 flex items-center justify-between gap-3 font-mono text-[11px]"
                        >
                          <span className="text-[#292524] truncate">{file.path}</span>
                          <span className="text-[#66605A] shrink-0 tabular-nums">
                            {(file.bytes / 1024).toFixed(1)} KB
                          </span>
                        </div>
                      ))}
                      {manifest.sha256 && (
                        <div className="py-2 text-[10px] font-mono text-[#66605A] break-all">
                          SHA-256: {manifest.sha256}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Build to APK Instructions */}
              <div className="space-y-2 pt-1">
                <h3 className="font-display text-sm font-bold text-[#181614]">
                  Compile to Installable .APK
                </h3>
                <ol className="list-decimal pl-5 space-y-1 text-[#57534E]">
                  <li>
                    <strong>Android Studio / Local Gradle:</strong> Extract the downloaded ZIP, open
                    in Android Studio (JDK 17 / SDK 35), and click{' '}
                    <strong>Build → Build APK(s)</strong>, or run:
                  </li>
                </ol>
                <div className="p-2.5 rounded-lg bg-[#FAF9F7] border border-[#E6E2DC] font-mono text-[11px] text-[#181614]">
                  gradle testDebugUnitTest assembleDebug --no-daemon
                </div>
                <p className="text-[#57534E]">
                  <strong>Cloud APK via GitHub Actions:</strong> Push to{' '}
                  <span className="font-mono text-[#181614]">compusakenya-ux/sena-bar-pos</span> to
                  auto-compile{' '}
                  <span className="font-mono text-[#181614]">Sena-Bar-POS-V1.1-Android.apk</span>.{' '}
                  <a
                    href={GITHUB_ACTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-orange-700 hover:underline"
                  >
                    GitHub Actions
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </p>
              </div>
            </div>

            {/* Dialog Footer */}
            <div className="px-5 py-3.5 border-t border-[#ECE8E1] bg-[#FAF9F7] flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyCommand()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D9D4CC] bg-white rounded-lg hover:bg-[#F3F0EB] text-[#292524]"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    Gradle Command Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Gradle Command
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 text-xs font-semibold bg-[#161412] hover:bg-[#292524] text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
