import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { z } from 'zod';
import type { SqlAdapter } from '../db/sqlite-adapter';

const BackupSchema = z.object({
  schemaVersion: z.number().int().min(1),
  exportedAt: z.number(),
  app: z.literal('vice-city-life'),
  data: z.object({
    users: z.array(z.record(z.unknown())),
    attributes: z.array(z.record(z.unknown())),
    attribute_progress: z.array(z.record(z.unknown())),
    activity_windows: z.array(z.record(z.unknown())),
    workouts: z.array(z.record(z.unknown())),
    workout_exercises: z.array(z.record(z.unknown())),
    workout_sets: z.array(z.record(z.unknown())),
    cardio_sessions: z.array(z.record(z.unknown())),
    focus_sessions: z.array(z.record(z.unknown())),
    meals: z.array(z.record(z.unknown())),
    meal_items: z.array(z.record(z.unknown())),
    water_records: z.array(z.record(z.unknown())),
    weight_records: z.array(z.record(z.unknown())),
    sleep_records: z.array(z.record(z.unknown())),
    leisure_activities: z.array(z.record(z.unknown())),
    progression_transactions: z.array(z.record(z.unknown())),
    user_settings: z.array(z.record(z.unknown())),
    activity_templates: z.array(z.record(z.unknown())).optional(),
  }),
});

export type BackupPayload = z.infer<typeof BackupSchema>;

const TABLES_IN_INSERT_ORDER = [
  'users',
  'attributes',
  'attribute_progress',
  'activity_windows',
  'workouts',
  'workout_exercises',
  'workout_sets',
  'cardio_sessions',
  'focus_sessions',
  'meals',
  'meal_items',
  'water_records',
  'weight_records',
  'sleep_records',
  'leisure_activities',
  'progression_transactions',
  'user_settings',
  'activity_templates',
] as const;

export async function exportDatabaseToJson(db: SqlAdapter, now = Date.now()): Promise<BackupPayload> {
  const data: Record<string, Record<string, unknown>[]> = {};
  for (const table of TABLES_IN_INSERT_ORDER) {
    data[table] = await db.query(`SELECT * FROM ${table}`);
  }
  return {
    schemaVersion: 1,
    exportedAt: now,
    app: 'vice-city-life',
    data: data as BackupPayload['data'],
  };
}

export function validateBackupJson(rawText: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Arquivo JSON inválido. Verifique se o arquivo não está corrompido.');
  }
  const result = BackupSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error('Estrutura de backup incompatível com o Vice City Life.');
  }
  return result.data;
}

export async function restoreDatabaseFromBackup(
  db: SqlAdapter,
  payload: BackupPayload
): Promise<void> {
  await db.execute('PRAGMA foreign_keys = OFF;');
  try {
    await db.transaction(async () => {
      for (let i = TABLES_IN_INSERT_ORDER.length - 1; i >= 0; i--) {
        const table = TABLES_IN_INSERT_ORDER[i];
        await db.execute(`DELETE FROM ${table};`);
      }

      for (const table of TABLES_IN_INSERT_ORDER) {
        const rows = payload.data[table] ?? [];
        for (const row of rows) {
          const cols = Object.keys(row);
          if (cols.length === 0) continue;
          const placeholders = cols.map(() => '?').join(', ');
          const values = cols.map((c) => {
            const val = row[c];
            if (val === undefined) return null;
            if (typeof val === 'string' || typeof val === 'number' || val === null) {
              return val;
            }
            return JSON.stringify(val);
          });
          await db.run(
            `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`,
            values
          );
        }
      }
    });
  } finally {
    await db.execute('PRAGMA foreign_keys = ON;');
  }
}

export async function saveAndShareBackupFile(payload: BackupPayload): Promise<string> {
  const fileName = `vice-city-life-backup-${new Date(payload.exportedAt)
    .toISOString()
    .slice(0, 10)}.json`;
  const jsonText = JSON.stringify(payload, null, 2);

  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: jsonText,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: 'Backup Vice City Life',
      text: 'Backup dos dados locais do Vice City Life',
      url: written.uri,
      dialogTitle: 'Salvar ou compartilhar backup',
    });
    return written.uri;
  }

  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return fileName;
}
