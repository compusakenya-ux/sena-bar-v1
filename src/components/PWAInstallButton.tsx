import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Smartphone, X } from 'lucide-react';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'login';
}

const GITHUB_ACTIONS_URL = 'https://github.com/compusakenya-ux/sena-bar-pos/actions';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'sidebar' }) => {
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText('cd android-app && gradle assembleDebug');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restriction in sandbox
    }
  };

  const buttonClass =
    variant === 'sidebar'
      ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-orange-100 bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 rounded-lg transition-colors whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F5F2ED] bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg transition-colors whitespace-nowrap';

  return (
    <>
      <button type="button" onClick={() => setShowGuide(true)} className={buttonClass}>
        <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Android Native APK
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 text-[#181614]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="android-apk-title"
        >
          <div className="bg-white border border-[#E6E2DC] rounded-xl w-full max-w-lg overflow-hidden text-left">
            <div className="px-5 py-4 border-b border-[#ECE8E1] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-orange-600" aria-hidden="true" />
                <h2 id="android-apk-title" className="font-display text-base font-bold text-[#181614]">
                  Sena-Bar POS — Native Android App (.APK)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close Android APK dialog"
                className="p-1.5 text-[#66605A] hover:text-[#181614]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs text-[#3B3632] leading-relaxed">
              <p className="text-[#57534E]">
                A complete <strong>native Kotlin + Jetpack Compose + Room SQLite</strong> Android
                project (not a PWA) is included in{' '}
                <span className="font-mono text-[#181614]">/android-app</span> with full offline
                storage, M-Pesa & Cash checkout in KES (zero tax), 3-layer RBAC PIN login, Google
                Drive/Sheets sync, and native Android PDF/Excel exports.
              </p>

              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-[#181614]">
                  1. Download Compiled .APK Automatically via GitHub Actions
                </h3>
                <ol className="list-decimal pl-5 space-y-1 text-[#57534E]">
                  <li>
                    Push this workspace to{' '}
                    <span className="font-mono text-[#181614]">compusakenya-ux/sena-bar-pos</span>.
                  </li>
                  <li>
                    The included workflow{' '}
                    <span className="font-mono text-[#181614]">build-android-apk.yml</span>{' '}
                    automatically compiles{' '}
                    <span className="font-mono text-[#181614]">Sena-Bar-POS-Android.apk</span> on
                    GitHub.
                  </li>
                  <li>
                    Open GitHub Actions → select the latest run → download{' '}
                    <strong>Sena-Bar-POS-Android-APK</strong> and install on your Android device.
                  </li>
                </ol>
                <a
                  href={GITHUB_ACTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-1 text-xs font-semibold text-orange-700 hover:underline"
                >
                  Open GitHub Actions APK Builds
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="pt-4 border-t border-[#ECE8E1] space-y-2">
                <h3 className="font-display text-sm font-bold text-[#181614]">
                  2. Build Locally in Android Studio
                </h3>
                <p className="text-[#57534E]">
                  Open <span className="font-mono text-[#181614]">android-app/</span> in Android
                  Studio (JDK 17) and run <strong>Build → Build APK(s)</strong>, or run:
                </p>
                <div className="p-2.5 rounded-lg bg-[#FAF9F7] border border-[#E6E2DC] font-mono text-[11px] text-[#181614]">
                  cd android-app && gradle assembleDebug
                </div>
              </div>

              <div className="pt-3 border-t border-[#ECE8E1] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void handleCopyCommand()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D9D4CC] rounded-lg hover:bg-[#F3F0EB] text-[#292524]"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      Build Command Copied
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
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
