// Native build: the browser file input and download link do not exist here, so
// backups go through the system document picker and the share sheet.
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import {
  assertBackupTextSize,
  BackupError,
  defaultBackupFilename,
  MAX_BACKUP_BYTES,
} from "./backup";

export async function saveBackupFile(json: string): Promise<void> {
  assertBackupTextSize(json);
  if (!(await Sharing.isAvailableAsync())) {
    throw new BackupError(
      "unsupported_environment",
      "Sharing is not available on this device"
    );
  }
  const file = new File(Paths.cache, defaultBackupFilename());
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    UTI: "public.json",
    dialogTitle: file.name,
  });
}

/** Open the system file picker. Resolves null when the user cancels. */
export async function openBackupFile(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    // Some apps save JSON as plain text, so accept both.
    type: ["application/json", "text/plain", "public.json", "public.text"],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets?.[0];
  if (!asset) return null;

  if (asset.size !== undefined && asset.size > MAX_BACKUP_BYTES) {
    throw new BackupError(
      "too_large",
      `Backup exceeds the ${MAX_BACKUP_BYTES}-byte import limit`
    );
  }
  try {
    const json = await new File(asset.uri).text();
    assertBackupTextSize(json);
    return json;
  } catch (cause) {
    if (cause instanceof BackupError) throw cause;
    throw new BackupError("file_read_failed", "Could not read backup file", {
      cause,
    });
  }
}
