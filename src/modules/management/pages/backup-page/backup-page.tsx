import { useEffect, useRef, useState, type FormEvent } from "react";
import * as backupApi from "../../../../apis/backup-api";
import { ApiError } from "../../../../apis/api-client";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { Modal } from "../../../../shared/components/modal/modal";
import { formatDateTime } from "../../../../shared/lib/format-date";

const RESTORE_CONFIRMATION = "RESTORE";

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

function formatSize(bytes: string | null): string {
  if (!bytes) return "—";
  const n = Number(bytes);
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupPage() {
  const toast = useToast();

  const [settings, setSettings] = useState<backupApi.BackupSettings | null>(null);
  const [intervalDays, setIntervalDays] = useState(1);
  const [maxBackups, setMaxBackups] = useState(7);
  const [enabled, setEnabled] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const [backups, setBackups] = useState<backupApi.BackupRecord[]>([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(true);
  const [isCreatingNow, setIsCreatingNow] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [restoreTarget, setRestoreTarget] = useState<backupApi.BackupRecord | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState("");
  const [isRestoringRecord, setIsRestoringRecord] = useState(false);
  const [restoreRecordError, setRestoreRecordError] = useState<string | null>(null);

  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  function refreshSettings() {
    return backupApi.getBackupSettings().then((result) => {
      setSettings(result);
      setIntervalDays(result.interval_days);
      setMaxBackups(result.max_backups);
      setEnabled(result.enabled);
    });
  }

  function refreshBackups() {
    setIsLoadingBackups(true);
    return backupApi
      .listBackups()
      .then(setBackups)
      .finally(() => setIsLoadingBackups(false));
  }

  useEffect(() => {
    refreshSettings();
    refreshBackups();
  }, []);

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setSettingsError(null);
    setIsSavingSettings(true);
    try {
      const result = await backupApi.updateBackupSettings({ intervalDays, maxBackups, enabled });
      setSettings(result);
      toast.success("Backup schedule updated.");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to update backup schedule.";
      setSettingsError(message);
      toast.error(message);
    } finally {
      setIsSavingSettings(false);
    }
  }

  async function handleCreateNow() {
    setIsCreatingNow(true);
    try {
      await backupApi.createBackupNow();
      toast.success("Backup created.");
      await refreshBackups();
      refreshSettings();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create backup.");
    } finally {
      setIsCreatingNow(false);
    }
  }

  async function handleSyncDrive() {
    setIsSyncing(true);
    try {
      const result = await backupApi.syncDriveWithCatalog();
      toast.success(
        result.deletedCount > 0
          ? `Removed ${result.deletedCount} orphaned file${result.deletedCount === 1 ? "" : "s"} from Drive.`
          : "Drive is already in sync — nothing to clean up.",
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to sync with Drive.");
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleDownloadRecord(record: backupApi.BackupRecord) {
    setDownloadingId(record.id);
    try {
      await backupApi.downloadBackupRecord(record.id, record.file_name);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to download backup.");
    } finally {
      setDownloadingId(null);
    }
  }

  function openRestoreModal(record: backupApi.BackupRecord) {
    setRestoreTarget(record);
    setRestoreConfirmText("");
    setRestoreRecordError(null);
  }

  async function handleRestoreRecord(event: FormEvent) {
    event.preventDefault();
    if (!restoreTarget) return;
    setRestoreRecordError(null);

    if (restoreConfirmText !== RESTORE_CONFIRMATION) {
      setRestoreRecordError(`Type "${RESTORE_CONFIRMATION}" exactly to confirm.`);
      return;
    }

    setIsRestoringRecord(true);
    try {
      await backupApi.restoreBackupRecord(restoreTarget.id, restoreConfirmText);
      toast.success("Restore completed. Reloading…");
      setRestoreTarget(null);
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to restore backup.";
      setRestoreRecordError(message);
      toast.error(message);
    } finally {
      setIsRestoringRecord(false);
    }
  }

  // Legacy ad-hoc flow (manual zip download / upload-to-restore) — kept as
  // an escape hatch (e.g. restoring from a zip saved outside the catalog,
  // or Google Drive being briefly unreachable).
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadConfirmText, setUploadConfirmText] = useState("");
  const [isUploadRestoring, setIsUploadRestoring] = useState(false);
  const [uploadRestoreError, setUploadRestoreError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleAdHocDownload() {
    setDownloadError(null);
    setIsDownloading(true);
    try {
      await backupApi.downloadBackup();
      toast.success("Backup downloaded.");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to create backup.";
      setDownloadError(message);
      toast.error(message);
    } finally {
      setIsDownloading(false);
    }
  }

  function openUploadRestoreModal() {
    setUploadFile(null);
    setUploadConfirmText("");
    setUploadRestoreError(null);
    setIsUploadModalOpen(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleUploadRestore(event: FormEvent) {
    event.preventDefault();
    setUploadRestoreError(null);

    if (!uploadFile) {
      setUploadRestoreError("Choose a backup .zip file.");
      return;
    }
    if (uploadConfirmText !== RESTORE_CONFIRMATION) {
      setUploadRestoreError(`Type "${RESTORE_CONFIRMATION}" exactly to confirm.`);
      return;
    }

    setIsUploadRestoring(true);
    try {
      await backupApi.restoreBackup(uploadFile, uploadConfirmText);
      toast.success("Restore completed. Reloading…");
      setIsUploadModalOpen(false);
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to restore backup.";
      setUploadRestoreError(message);
      toast.error(message);
    } finally {
      setIsUploadRestoring(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-foreground">Backup &amp; Restore</h1>
      <p className="mt-1 text-sm text-muted">
        A backup is a single .zip containing the full database and every uploaded file — everything
        needed to recreate the system elsewhere. Backups are stored in Google Drive.
      </p>

      <div className="mt-6 border border-border bg-surface p-5">
        <h2 className="font-semibold text-foreground">Automatic Backup Schedule</h2>
        <p className="mt-1 text-sm text-muted">
          Takes a backup automatically every N days and keeps only the most recent ones — older
          ones are deleted once the limit is reached. Requires Google Drive to be connected.
        </p>
        <form onSubmit={handleSaveSettings} className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="text-sm font-medium text-foreground">
            Backup every (days)
            <input
              type="number"
              min={1}
              max={365}
              value={intervalDays}
              onChange={(event) => setIntervalDays(Number(event.target.value) || 1)}
              className={`${inputClasses} w-32`}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Keep up to (backups)
            <input
              type="number"
              min={1}
              max={100}
              value={maxBackups}
              onChange={(event) => setMaxBackups(Number(event.target.value) || 1)}
              className={`${inputClasses} w-32`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
            />
            Enabled
          </label>
          <button
            type="submit"
            disabled={isSavingSettings}
            className="btn-premium bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
          >
            {isSavingSettings ? "Saving…" : "Save Schedule"}
          </button>
        </form>
        {settingsError ? <p className="mt-2 text-sm text-red-600">{settingsError}</p> : null}
        {settings?.last_run_at ? (
          <p className="mt-3 text-xs text-muted">Last backup: {formatDateTime(settings.last_run_at)}</p>
        ) : null}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-semibold text-foreground">Backups</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSyncDrive}
            disabled={isSyncing}
            title="Delete any Drive file that no longer has a row in this table"
            className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background disabled:opacity-60"
          >
            {isSyncing ? "Syncing…" : "Sync with Drive"}
          </button>
          <button
            type="button"
            onClick={handleCreateNow}
            disabled={isCreatingNow}
            className="btn-premium bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
          >
            {isCreatingNow ? "Creating…" : "Take Backup Now"}
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto border border-border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Trigger</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {isLoadingBackups ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={4}>
                  Loading…
                </td>
              </tr>
            ) : backups.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-muted" colSpan={4}>
                  No backups yet.
                </td>
              </tr>
            ) : (
              backups.map((record) => (
                <tr key={record.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-foreground">{formatDateTime(record.created_at)}</td>
                  <td className="px-4 py-3 text-muted capitalize">{record.trigger}</td>
                  <td className="px-4 py-3 text-muted">{formatSize(record.size_bytes)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleDownloadRecord(record)}
                      disabled={downloadingId === record.id}
                      className="mr-3 inline-flex items-center gap-1 text-xs text-primary-700 hover:underline disabled:opacity-60"
                    >
                      {downloadingId === record.id ? "Downloading…" : "Download"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openRestoreModal(record)}
                      className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                    >
                      Restore
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-8 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setIsAdvancedOpen((open) => !open)}
          className="flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"
        >
          <span className={`transition-transform ${isAdvancedOpen ? "rotate-90" : ""}`}>›</span>
          Advanced — manual download / restore from an uploaded file
        </button>

        {isAdvancedOpen ? (
          <div className="mt-4 flex flex-col gap-4">
            <div className="border border-border bg-surface p-5">
              <h3 className="font-semibold text-foreground">Download a One-Off Backup</h3>
              <p className="mt-1 text-sm text-muted">
                Creates a fresh backup right now and downloads it straight to your device only — it's
                never uploaded to Drive, so it won't appear in the table above or be restorable later
                unless you keep the downloaded file yourself.
              </p>
              {downloadError ? <p className="mt-2 text-sm text-red-600">{downloadError}</p> : null}
              <button
                type="button"
                onClick={handleAdHocDownload}
                disabled={isDownloading}
                className="mt-4 border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background disabled:opacity-60"
              >
                {isDownloading ? "Preparing backup…" : "Download Backup"}
              </button>
            </div>

            <div className="border border-red-200 bg-red-50 p-5">
              <h3 className="font-semibold text-red-700">Restore from an Uploaded File</h3>
              <p className="mt-1 text-sm text-red-700">
                Restores from a backup .zip you provide, instead of one in the catalog above (e.g. a
                backup saved outside this system). This replaces all current data and can't be undone.
              </p>
              <button
                type="button"
                onClick={openUploadRestoreModal}
                className="mt-4 border border-red-300 bg-surface px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
              >
                Restore from File…
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <Modal isOpen={restoreTarget !== null} onClose={() => setRestoreTarget(null)}>
        <h2 className="font-semibold text-foreground">Restore Backup</h2>
        {restoreTarget ? (
          <p className="mt-1 text-sm text-red-700">
            This permanently replaces the live database and all uploaded files with the backup from{" "}
            {formatDateTime(restoreTarget.created_at)}. Anything created since then is lost. This
            can't be undone.
          </p>
        ) : null}
        <form onSubmit={handleRestoreRecord} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Type <span className="font-mono font-semibold">{RESTORE_CONFIRMATION}</span> to confirm
            <input
              value={restoreConfirmText}
              onChange={(event) => setRestoreConfirmText(event.target.value)}
              className={inputClasses}
            />
          </label>

          {restoreRecordError ? <p className="text-sm text-red-600">{restoreRecordError}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isRestoringRecord || restoreConfirmText !== RESTORE_CONFIRMATION}
              className="flex-1 bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRestoringRecord ? "Restoring…" : "Restore & Replace Everything"}
            </button>
            <button
              type="button"
              onClick={() => setRestoreTarget(null)}
              className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)}>
        <h2 className="font-semibold text-foreground">Restore from an Uploaded File</h2>
        <p className="mt-1 text-sm text-red-700">
          This permanently replaces all current data. Make sure you have a recent backup of today's
          data first if you want to keep it.
        </p>
        <form onSubmit={handleUploadRestore} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Backup file (.zip)
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip"
              onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)}
              className="mt-1 w-full text-sm text-muted"
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Type <span className="font-mono font-semibold">{RESTORE_CONFIRMATION}</span> to confirm
            <input
              value={uploadConfirmText}
              onChange={(event) => setUploadConfirmText(event.target.value)}
              className={inputClasses}
            />
          </label>

          {uploadRestoreError ? <p className="text-sm text-red-600">{uploadRestoreError}</p> : null}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isUploadRestoring || uploadConfirmText !== RESTORE_CONFIRMATION || !uploadFile}
              className="flex-1 bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploadRestoring ? "Restoring…" : "Restore & Replace Everything"}
            </button>
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(false)}
              className="border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-background"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
