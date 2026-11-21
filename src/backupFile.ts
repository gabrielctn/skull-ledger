// Web build: save and open backups through the browser. The iOS and Android
// builds resolve `backupFile.native.ts` instead (Metro platform extensions).
import { downloadBackupJson, pickBackupJsonFile } from "./backup";

export async function saveBackupFile(json: string): Promise<void> {
  downloadBackupJson(json);
}

export function openBackupFile(): Promise<string | null> {
  return pickBackupJsonFile();
}
