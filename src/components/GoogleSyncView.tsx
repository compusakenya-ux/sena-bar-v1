import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  GoogleAuthExpiredError,
  listAppSpreadsheets,
  syncPosToGoogleWorkspace,
  type DriveSpreadsheetItem,
  type SyncExecutionResult,
} from '../services/googleDriveSheets';
import type { AppMode, FacilityConfig, MenuItem, Transaction } from '../types/pos';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSyncViewProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  facility: FacilityConfig;
  transactions: Transaction[];
  menuItems: MenuItem[];
  googleUser: User | null;
  googleToken: string | null;
  isSigningInGoogle: boolean;
  googleAuthNotice: string | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onGoogleSessionExpired: () => void;
  onSyncCompleted: (result: SyncExecutionResult) => void;
  onLinkSpreadsheet: (spreadsheetId: string, spreadsheetUrl: string) => void;
  onNavigateSetup?: () => void;
}

export const GoogleSyncView: React.FC<GoogleSyncViewProps> = ({
  mode,
  onModeChange,
  facility,
  transactions,
  menuItems,
  googleUser,
  googleToken,
  isSigningInGoogle,
  googleAuthNotice,
  onGoogleSignIn,
  onGoogleSignOut,
  onGoogleSessionExpired,
  onSyncCompleted,
  onLinkSpreadsheet,
  onNavigateSetup,
}) => {
  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [shareWithAssigned, setShareWithAssigned] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<SyncExecutionResult | null>(null);

  const unsyncedCount = transactions.filter((t) => !t.syncedToSheet).length;

  const fetchSpreadsheets = async () => {
    if (!googleToken) return;
    setLoadingFiles(true);
    setFilesError(null);
    try {
      const files = await listAppSpreadsheets(googleToken);
      setDriveFiles(files);
    } catch (err) {
      if (err instanceof GoogleAuthExpiredError) {
        onGoogleSessionExpired();
        return;
      }
      setFilesError(err instanceof Error ? err.message : 'Unable to load Google Drive spreadsheets.');
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (googleToken) {
      void fetchSpreadsheets();
    } else {
      setDriveFiles([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleToken]);

  const handleConfirmSync = async () => {
    if (!googleToken) {
      setConfirmOpen(false);
      onGoogleSessionExpired();
      return;
    }
    setIsSyncing(true);
    setSyncError(null);
    try {
      const result = await syncPosToGoogleWorkspace(googleToken, {
        facility,
        transactions,
        menuItems,
        shareWithAssignedEmails: shareWithAssigned,
      });
      setLastResult(result);
      onSyncCompleted(result);
      setConfirmOpen(false);
      await fetchSpreadsheets();
    } catch (err) {
      if (err instanceof GoogleAuthExpiredError) {
        setConfirmOpen(false);
        onGoogleSessionExpired();
        return;
      }
      setSyncError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Operating Mode & Local Queue Overview */}
      <div className="bg-white border border-[#E6E2DC] rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#181614]">
              Offline / Online Mode & Google Drive Sync
            </h2>
            <p className="mt-1 text-xs text-[#66605A]">
              Record sales reliably offline, then push KES ledgers & inventory to Google Sheets and share with assigned emails.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 bg-[#F3F0EB] rounded-lg border border-[#E6E2DC]"
            role="group"
            aria-label="POS operating mode"
          >
            <button
              type="button"
              onClick={() => onModeChange('offline')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'offline'
                  ? 'bg-white text-[#181614] shadow-xs'
                  : 'text-[#66605A] hover:text-[#181614]'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              Offline Mode
            </button>
            <button
              type="button"
              onClick={() => onModeChange('online')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'online'
                  ? 'bg-white text-[#181614] shadow-xs'
                  : 'text-[#66605A] hover:text-[#181614]'
              }`}
            >
              <Wifi className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              Online Mode
            </button>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#F0ECE6] grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-[#66605A]">Pending Local Queue</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#181614]">
              {unsyncedCount} unsynced orders
            </p>
            <p className="mt-0.5 text-xs text-[#78716C]">
              Out of {transactions.length} total stored locally
            </p>
          </div>
          <div>
            <p className="text-xs text-[#66605A]">Assigned Recipient Emails</p>
            <p className="mt-1 text-sm font-medium text-[#181614] break-all">
              {facility.assignedEmails.length > 0
                ? facility.assignedEmails.join(', ')
                : 'No assigned emails configured'}
            </p>
            {onNavigateSetup && (
              <button
                type="button"
                onClick={onNavigateSetup}
                className="mt-1 text-xs font-medium text-orange-700 hover:underline"
              >
                Edit assigned emails in Setup
              </button>
            )}
          </div>
          <div>
            <p className="text-xs text-[#66605A]">Last Google Sheets Sync</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#181614] tabular-nums">
              {facility.lastSyncedAt
                ? new Date(facility.lastSyncedAt).toLocaleString('en-KE')
                : 'Not yet synced'}
            </p>
            {facility.spreadsheetUrl && (
              <a
                href={facility.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
              >
                Open Linked Google Sheet
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Google Workspace Connection Panel */}
      {!googleUser || !googleToken ? (
        <div className="bg-white border border-[#E6E2DC] rounded-xl p-8">
          <div className="max-w-xl space-y-4">
            <h3 className="font-display text-base font-bold text-[#181614]">
              Connect Google Drive & Google Sheets
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Sign in with your Google account to create or update the{' '}
              <span className="font-medium text-[#181614]">Sena-Bar POS</span> workbook in Google
              Sheets (Sales Ledger, Menu Inventory, and Facility Summary in KES) and share access
              directly with your assigned recipient emails via Google Drive.
            </p>

            {mode === 'offline' && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                You are currently in Offline Mode. Switch to Online Mode or sign in below whenever
                internet connectivity is available to sync queued transactions.
              </p>
            )}

            {googleAuthNotice && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {googleAuthNotice}
              </p>
            )}

            <div className="pt-1">
              <GoogleSignInButton
                onClick={onGoogleSignIn}
                disabled={isSigningInGoogle}
                label={isSigningInGoogle ? 'Connecting Google Account...' : 'Sign in with Google'}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#ECE8E1]">
              <div>
                <p className="text-xs text-emerald-700 font-semibold">Google Workspace Connected</p>
                <p className="mt-0.5 text-sm font-medium text-[#181614]">
                  {googleUser.displayName ? `${googleUser.displayName} · ` : ''}
                  {googleUser.email}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void fetchSpreadsheets()}
                  disabled={loadingFiles}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E6E2DC] rounded-lg hover:bg-[#F3F0EB] text-[#292524]"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Refresh Drive List
                </button>
                <button
                  type="button"
                  onClick={onGoogleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E6E2DC] rounded-lg hover:bg-red-50 hover:text-red-700 text-[#57534E]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Disconnect Google
                </button>
              </div>
            </div>

            {/* Sync Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#181614]">
                  {facility.spreadsheetId
                    ? 'Update Linked Google Spreadsheet'
                    : 'Create & Sync New Sena-Bar POS Google Spreadsheet'}
                </p>
                <p className="mt-1 text-xs text-[#66605A]">
                  Writes {transactions.length} transactions (KES, zero tax), {menuItems.length} inventory
                  items, and Facility Summary, then shares with {facility.assignedEmails.length} assigned
                  email(s).
                </p>
              </div>

              <button
                type="button"
                disabled={mode === 'offline' || isSyncing}
                onClick={() => {
                  setSyncError(null);
                  setConfirmOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
                {mode === 'offline' ? 'Switch to Online to Sync' : 'Sync to Google Sheets'}
              </button>
            </div>

            {syncError && (
              <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {syncError}
              </p>
            )}

            {lastResult && (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  Synced {lastResult.syncedTransactionCount} transactions to Google Sheets.
                </div>
                {lastResult.shareResults.length > 0 && (
                  <ul className="space-y-1 pl-6 list-disc">
                    {lastResult.shareResults.map((r) => (
                      <li key={r.email}>
                        <span className="font-mono">{r.email}</span>: {r.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Real App-Created Google Spreadsheets List */}
          <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#ECE8E1] flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#181614]">
                Your Sena-Bar POS Google Drive Spreadsheets
              </h3>
              <span className="text-xs text-[#78716C]">Live Google Drive API</span>
            </div>

            {filesError ? (
              <div className="p-5 text-xs text-red-700">{filesError}</div>
            ) : loadingFiles ? (
              <div className="p-5 space-y-3" aria-busy="true">
                <div className="h-9 bg-[#F3F0EB] rounded animate-pulse" />
                <div className="h-9 bg-[#F3F0EB] rounded animate-pulse" />
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#66605A]">
                No Sena-Bar POS spreadsheets exist in Google Drive yet. Click &ldquo;Sync to Google
                Sheets&rdquo; above to create and share your first ledger.
              </div>
            ) : (
              <div className="divide-y divide-[#F1EDE7]">
                {driveFiles.map((file) => {
                  const isLinked = facility.spreadsheetId === file.id;
                  return (
                    <div
                      key={file.id}
                      className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#181614]">{file.name}</p>
                        <p className="font-mono text-[11px] text-[#78716C] tabular-nums">
                          Updated {new Date(file.modifiedTime).toLocaleString('en-KE')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {isLinked ? (
                          <span className="text-xs font-semibold text-emerald-700">Active Target</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onLinkSpreadsheet(file.id, file.webViewLink)}
                            className="px-3 py-1.5 text-xs font-medium border border-[#E6E2DC] rounded-md hover:bg-[#F3F0EB]"
                          >
                            Use This Sheet
                          </button>
                        )}
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-orange-700 hover:underline"
                        >
                          Open
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog before any Google Drive/Sheets write/share */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sync-confirm-title"
        >
          <div className="bg-white border border-[#E6E2DC] rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#ECE8E1] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-orange-600" aria-hidden="true" />
                <h3 id="sync-confirm-title" className="font-display text-base font-bold text-[#181614]">
                  Confirm Google Drive & Sheets Update
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Cancel Google Sheets sync"
                className="p-1 text-[#66605A] hover:text-[#181614]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-[#3B3632]">
              <p className="leading-relaxed">
                This action will{' '}
                <strong>
                  {facility.spreadsheetId
                    ? 'overwrite the synced worksheet tabs in your linked Google Sheet'
                    : `create a new Google Spreadsheet ("Sena-Bar POS — ${facility.name}")`}
                </strong>{' '}
                with:
              </p>

              <ul className="space-y-1.5 pl-5 list-disc text-[#57534E]">
                <li>
                  <strong className="text-[#181614]">{transactions.length} transactions</strong>{' '}
                  (KES currency, zero tax, M-Pesa & Cash details)
                </li>
                <li>
                  <strong className="text-[#181614]">{menuItems.length} bar menu & stock items</strong>
                </li>
                <li>
                  Facility Header summary ({facility.name}, {facility.telephone}, {facility.address})
                </li>
              </ul>

              {facility.assignedEmails.length > 0 && (
                <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FAF9F7] border border-[#E6E2DC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shareWithAssigned}
                    onChange={(e) => setShareWithAssigned(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Share this Google Sheet via Google Drive with assigned email(s):{' '}
                    <span className="font-mono font-medium text-[#181614]">
                      {facility.assignedEmails.join(', ')}
                    </span>
                  </span>
                </label>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#ECE8E1]">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => setConfirmOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#181614]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void handleConfirmSync()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg disabled:opacity-50"
                >
                  <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                  {isSyncing ? 'Syncing to Google Sheets...' : 'Confirm & Sync Now'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
