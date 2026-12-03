import { STATUS } from '@/constants/catalog';
import { daysFrom, today } from '@/lib/dates';
import { exportTextFile, pickTextFile } from '@/lib/files';
import { useStore } from '@/store/useStore';
import type { BackupFile } from '@/types';

export const BACKUP_REMINDER_DAYS = 14;

/** Downloads (web) or shares (native) a JSON backup and records the date. */
export async function exportBackup() {
  const { applications, cvs, markExported } = useStore.getState();
  const data: BackupFile = { app: 'ecr-postulaciones', version: 1, exportedAt: new Date().toISOString(), applications, cvs };
  await exportTextFile(`postulaciones-respaldo-${today()}.json`, JSON.stringify(data, null, 2), 'application/json');
  markExported();
}

/** Lets the user pick a backup file. Returns the parsed data or an error message. */
export async function readBackupFile(): Promise<BackupFile | { error: string } | null> {
  const content = await pickTextFile(['application/json', '*/*']);
  if (!content) return null;
  try {
    const data = JSON.parse(content) as BackupFile;
    if (data.app !== 'ecr-postulaciones' || !Array.isArray(data.applications)) {
      return { error: 'Elegí un archivo .json exportado desde esta app.' };
    }
    // Drop unknown statuses so an old or edited file can't break the UI.
    data.applications = data.applications.filter((a) => a && STATUS[a.status]);
    return data;
  } catch {
    return { error: 'El archivo no es un respaldo válido.' };
  }
}

/** Days since the last export, or since the first record if never exported. */
export function daysWithoutBackup(): number | null {
  const { applications, cvs, lastExportAt } = useStore.getState();
  if (applications.length === 0 && cvs.length === 0) return null;
  const since =
    lastExportAt ??
    [...applications.map((a) => a.createdAt), ...cvs.map((c) => c.createdAt)].sort()[0];
  const d = daysFrom(since?.slice(0, 10));
  return d === null ? null : -d;
}
