import { adminApiClient, downloadFile, downloadFileWithBody, uploadFileWithFields } from "./api-client";

export function downloadBackup(): Promise<void> {
  return downloadFile("/api/backup/download", "vismaya-backup.zip");
}

export function restoreBackup(file: File, confirmText: string): Promise<void> {
  return uploadFileWithFields<void>("/api/backup/restore", file, { confirmText });
}

export type BackupSettings = {
  id: string;
  interval_days: number;
  max_backups: number;
  enabled: boolean;
  last_run_at: string | null;
  updated_at: string;
};

export function getBackupSettings(): Promise<BackupSettings> {
  return adminApiClient<BackupSettings>("/api/backup/settings/get", { method: "POST" });
}

export function updateBackupSettings(input: {
  intervalDays: number;
  maxBackups: number;
  enabled: boolean;
}): Promise<BackupSettings> {
  return adminApiClient<BackupSettings>("/api/backup/settings/update", { method: "POST", body: input });
}

export type BackupTrigger = "manual" | "scheduled";

export type BackupRecord = {
  id: string;
  drive_file_id: string;
  file_name: string;
  size_bytes: string | null;
  trigger: BackupTrigger;
  created_at: string;
};

export function listBackups(): Promise<BackupRecord[]> {
  return adminApiClient<BackupRecord[]>("/api/backup/list", { method: "POST" });
}

export function createBackupNow(): Promise<BackupRecord> {
  return adminApiClient<BackupRecord>("/api/backup/create-now", { method: "POST" });
}

export function downloadBackupRecord(id: string, fileName: string): Promise<void> {
  return downloadFileWithBody("/api/backup/download-record", { id }, fileName);
}

export function restoreBackupRecord(id: string, confirmText: string): Promise<void> {
  return adminApiClient<void>("/api/backup/restore-record", { method: "POST", body: { id, confirmText } });
}

// Deletes any file in the Drive backups/ folder that no table row points
// to — cleans up orphans left behind by a past delete failure.
export function syncDriveWithCatalog(): Promise<{ deletedCount: number }> {
  return adminApiClient<{ deletedCount: number }>("/api/backup/sync-drive", { method: "POST" });
}
