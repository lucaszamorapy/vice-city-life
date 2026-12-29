import { DEFAULT_ATTRIBUTE_CONFIGS } from '../../shared/constants/attributes';
import { openNewWindow } from '../engines/window-engine';
import { createInitialProgress } from '../engines/progression-engine';
import { MIGRATIONS } from './migrations';
import { createSqliteAdapter, type SqlAdapter } from './sqlite-adapter';
import type { UserSettings } from '../../shared/types/domain';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  notifications: {
    enabled: true,
    categories: {
      strength: true,
      cardio: true,
      focus: true,
      nutrition: true,
      sleep: true,
      leisure: true,
    },
  },
  lastSeenTimestamp: 0,
  clockTamperDetected: false,
  dailyFocusGoalMinutes: 60,
  dailyWaterGoalMl: 2500,
  dailySleepGoalMinutes: 480,
};

let dbPromise: Promise<SqlAdapter> | null = null;

export async function runMigrations(db: SqlAdapter, now: number): Promise<void> {
  try {
    // PRAGMA deve ser executado fora de transações no SQLite
    await db.execute('PRAGMA foreign_keys = ON;');
    await db.execute(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );`
    );

    const applied = await db.query<{ version: number }>(
      `SELECT version FROM schema_migrations ORDER BY version ASC`
    );
    const appliedVersions = new Set(applied.map((r) => Number(r.version)));

    for (const migration of MIGRATIONS) {
      if (appliedVersions.has(migration.version)) continue;
      console.info(`[SQLite] Aplicando migration ${migration.version} (${migration.name})...`);
      try {
        await db.transaction(async () => {
          for (const stmt of migration.statements) {
            // PRAGMA não tem efeito dentro de transações no SQLite
            if (/^\s*PRAGMA\b/i.test(stmt)) continue;
            await db.execute(stmt);
          }
          await db.run(
            `INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)`,
            [migration.version, migration.name, now]
          );
        });
        console.info(`[SQLite] Migration ${migration.version} (${migration.name}) concluída.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[SQLite] Erro na migration ${migration.version} (${migration.name}):`, err);
        throw new Error(`Migration ${migration.version} (${migration.name}) falhou: ${msg}`);
      }
    }
  } catch (err) {
    console.error('[SQLite] Falha ao executar migrations:', err);
    throw err;
  }
}

export async function seedInitialData(db: SqlAdapter, now: number): Promise<void> {
  const existingUsers = await db.query<{ id: string }>(`SELECT id FROM users LIMIT 1`);
  if (existingUsers.length === 0) {
    await db.run(
      `INSERT INTO users (id, name, avatar_color, avatar_image, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['local_user', 'Jason', '#A78BFA', null, now, now]
    );
  }

  for (const cfg of DEFAULT_ATTRIBUTE_CONFIGS) {
    const existingAttr = await db.query<{ key: string }>(
      `SELECT key FROM attributes WHERE key = ?`,
      [cfg.key]
    );
    if (existingAttr.length === 0) {
      await db.run(
        `INSERT INTO attributes (
          key, label, section, window_duration_hours, recovery_duration_hours,
          weekly_target, rest_days_json, daily_focus_goal_minutes,
          daily_water_goal_ml, daily_sleep_goal_minutes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cfg.key,
          cfg.label,
          cfg.section,
          cfg.windowDurationHours,
          cfg.recoveryDurationHours,
          cfg.weeklyTarget,
          JSON.stringify(cfg.restDays),
          cfg.dailyFocusGoalMinutes ?? null,
          cfg.dailyWaterGoalMl ?? null,
          cfg.dailySleepGoalMinutes ?? null,
        ]
      );
    }

    const existingProg = await db.query<{ attribute_key: string }>(
      `SELECT attribute_key FROM attribute_progress WHERE attribute_key = ?`,
      [cfg.key]
    );
    if (existingProg.length === 0) {
      const initProg = createInitialProgress(cfg.key, now);
      await db.run(
        `INSERT INTO attribute_progress (attribute_key, points, highest_level, current_level, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        [initProg.attributeKey, initProg.points, initProg.highestLevel, initProg.currentLevel, initProg.updatedAt]
      );
    }

    const existingWin = await db.query<{ id: string }>(
      `SELECT id FROM activity_windows WHERE attribute_key = ? LIMIT 1`,
      [cfg.key]
    );
    if (existingWin.length === 0) {
      const win = openNewWindow(cfg.key, cfg, now, 1);
      await db.run(
        `INSERT INTO activity_windows (
          id, attribute_key, state, opened_at, expires_at, grace_ends_at,
          completed_at, recovery_ends_at, paused_at, pause_reason,
          penalty_days_applied, penalty_points_applied, bonus_count, cycle_number, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          win.id,
          win.attributeKey,
          win.state,
          win.openedAt,
          win.expiresAt,
          win.graceEndsAt,
          win.completedAt,
          win.recoveryEndsAt,
          win.pausedAt,
          win.pauseReason,
          win.penaltyDaysApplied,
          win.penaltyPointsApplied,
          win.bonusCount,
          win.cycleNumber,
          win.updatedAt,
        ]
      );
    }
  }

  const existingSettings = await db.query<{ key: string }>(
    `SELECT key FROM user_settings WHERE key = ?`,
    ['app_settings']
  );
  if (existingSettings.length === 0) {
    const initialSettings: UserSettings = {
      ...DEFAULT_USER_SETTINGS,
      lastSeenTimestamp: now,
    };
    await db.run(
      `INSERT INTO user_settings (key, value_json, updated_at) VALUES (?, ?, ?)`,
      ['app_settings', JSON.stringify(initialSettings), now]
    );
  }
}

export async function initializeDatabase(options?: {
  inMemory?: boolean;
  now?: number;
}): Promise<SqlAdapter> {
  const now = options?.now ?? Date.now();
  try {
    console.info('[SQLite] Iniciando banco de dados...');
    const db = await createSqliteAdapter({ inMemory: options?.inMemory });
    await runMigrations(db, now);
    await seedInitialData(db, now);
    console.info('[SQLite] Banco de dados pronto.');
    return db;
  } catch (err) {
    console.error('[SQLite] Falha na inicialização do banco:', err);
    throw err;
  }
}

export function getDatabase(): Promise<SqlAdapter> {
  if (!dbPromise) {
    dbPromise = initializeDatabase().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export function resetDatabaseSingleton(): void {
  dbPromise = null;
}
