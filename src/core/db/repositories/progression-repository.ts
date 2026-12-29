import type {
  ActivityWindow,
  AttributeConfig,
  AttributeKey,
  AttributeProgress,
  ProgressionTransaction,
  WindowState,
} from '../../../shared/types/domain';
import type { SqlAdapter } from '../sqlite-adapter';

interface AttributeRow {
  key: string;
  label: string;
  section: string;
  window_duration_hours: number;
  recovery_duration_hours: number;
  weekly_target: number;
  rest_days_json: string;
  daily_focus_goal_minutes: number | null;
  daily_water_goal_ml: number | null;
  daily_sleep_goal_minutes: number | null;
}

interface ProgressRow {
  attribute_key: string;
  points: number;
  highest_level: number;
  current_level: number;
  updated_at: number;
}

interface WindowRow {
  id: string;
  attribute_key: string;
  state: string;
  opened_at: number;
  expires_at: number;
  grace_ends_at: number;
  completed_at: number | null;
  recovery_ends_at: number | null;
  paused_at: number | null;
  pause_reason: string | null;
  penalty_days_applied: number;
  penalty_points_applied: number;
  bonus_count: number;
  cycle_number: number;
  updated_at: number;
}

interface TransactionRow {
  id: string;
  attribute_key: string;
  window_id: string | null;
  delta: number;
  reason: string;
  type: string;
  created_at: number;
}

export class ProgressionRepository {
  private db: SqlAdapter;

  constructor(db: SqlAdapter) {
    this.db = db;
  }

  async getAllAttributeConfigs(): Promise<AttributeConfig[]> {
    const rows = await this.db.query<AttributeRow>(`SELECT * FROM attributes`);
    return rows.map((r) => ({
      key: r.key as AttributeKey,
      label: r.label,
      section: r.section as 'fitness' | 'body_nutrition',
      windowDurationHours: Number(r.window_duration_hours),
      recoveryDurationHours: Number(r.recovery_duration_hours),
      weeklyTarget: Number(r.weekly_target),
      restDays: JSON.parse(r.rest_days_json || '[]') as number[],
      dailyFocusGoalMinutes: r.daily_focus_goal_minutes !== null ? Number(r.daily_focus_goal_minutes) : undefined,
      dailyWaterGoalMl: r.daily_water_goal_ml !== null ? Number(r.daily_water_goal_ml) : undefined,
      dailySleepGoalMinutes: r.daily_sleep_goal_minutes !== null ? Number(r.daily_sleep_goal_minutes) : undefined,
    }));
  }

  async updateAttributeConfig(config: AttributeConfig): Promise<void> {
    await this.db.run(
      `UPDATE attributes SET
        window_duration_hours = ?,
        recovery_duration_hours = ?,
        weekly_target = ?,
        rest_days_json = ?,
        daily_focus_goal_minutes = ?,
        daily_water_goal_ml = ?,
        daily_sleep_goal_minutes = ?
      WHERE key = ?`,
      [
        config.windowDurationHours,
        config.recoveryDurationHours,
        config.weeklyTarget,
        JSON.stringify(config.restDays),
        config.dailyFocusGoalMinutes ?? null,
        config.dailyWaterGoalMl ?? null,
        config.dailySleepGoalMinutes ?? null,
        config.key,
      ]
    );
  }

  async getAllProgress(): Promise<AttributeProgress[]> {
    const rows = await this.db.query<ProgressRow>(`SELECT * FROM attribute_progress`);
    return rows.map((r) => ({
      attributeKey: r.attribute_key as AttributeKey,
      points: Number(r.points),
      highestLevel: Number(r.highest_level),
      currentLevel: Number(r.current_level),
      updatedAt: Number(r.updated_at),
    }));
  }

  async saveProgress(progress: AttributeProgress): Promise<void> {
    await this.db.run(
      `INSERT INTO attribute_progress (attribute_key, points, highest_level, current_level, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(attribute_key) DO UPDATE SET
         points = excluded.points,
         highest_level = excluded.highest_level,
         current_level = excluded.current_level,
         updated_at = excluded.updated_at`,
      [
        progress.attributeKey,
        progress.points,
        progress.highestLevel,
        progress.currentLevel,
        progress.updatedAt,
      ]
    );
  }

  async getLatestWindows(): Promise<Record<AttributeKey, ActivityWindow>> {
    const rows = await this.db.query<WindowRow>(
      `SELECT * FROM activity_windows ORDER BY cycle_number DESC, updated_at DESC`
    );
    const map = {} as Record<AttributeKey, ActivityWindow>;
    for (const r of rows) {
      const key = r.attribute_key as AttributeKey;
      if (!map[key]) {
        map[key] = {
          id: r.id,
          attributeKey: key,
          state: r.state as WindowState,
          openedAt: Number(r.opened_at),
          expiresAt: Number(r.expires_at),
          graceEndsAt: Number(r.grace_ends_at),
          completedAt: r.completed_at !== null ? Number(r.completed_at) : null,
          recoveryEndsAt: r.recovery_ends_at !== null ? Number(r.recovery_ends_at) : null,
          pausedAt: r.paused_at !== null ? Number(r.paused_at) : null,
          pauseReason: r.pause_reason,
          penaltyDaysApplied: Number(r.penalty_days_applied),
          penaltyPointsApplied: Number(r.penalty_points_applied),
          bonusCount: Number(r.bonus_count),
          cycleNumber: Number(r.cycle_number),
          updatedAt: Number(r.updated_at),
        };
      }
    }
    return map;
  }

  async saveWindow(win: ActivityWindow): Promise<void> {
    await this.db.run(
      `INSERT INTO activity_windows (
        id, attribute_key, state, opened_at, expires_at, grace_ends_at,
        completed_at, recovery_ends_at, paused_at, pause_reason,
        penalty_days_applied, penalty_points_applied, bonus_count, cycle_number, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        state = excluded.state,
        opened_at = excluded.opened_at,
        expires_at = excluded.expires_at,
        grace_ends_at = excluded.grace_ends_at,
        completed_at = excluded.completed_at,
        recovery_ends_at = excluded.recovery_ends_at,
        paused_at = excluded.paused_at,
        pause_reason = excluded.pause_reason,
        penalty_days_applied = excluded.penalty_days_applied,
        penalty_points_applied = excluded.penalty_points_applied,
        bonus_count = excluded.bonus_count,
        cycle_number = excluded.cycle_number,
        updated_at = excluded.updated_at`,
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

  async insertTransactions(txs: ProgressionTransaction[]): Promise<void> {
    for (const tx of txs) {
      await this.db.run(
        `INSERT OR IGNORE INTO progression_transactions (
          id, attribute_key, window_id, delta, reason, type, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [tx.id, tx.attributeKey, tx.windowId, tx.delta, tx.reason, tx.type, tx.createdAt]
      );
    }
  }

  async getTransactions(attributeKey?: AttributeKey, limit = 100): Promise<ProgressionTransaction[]> {
    const rows = attributeKey
      ? await this.db.query<TransactionRow>(
          `SELECT * FROM progression_transactions WHERE attribute_key = ? ORDER BY created_at DESC LIMIT ?`,
          [attributeKey, limit]
        )
      : await this.db.query<TransactionRow>(
          `SELECT * FROM progression_transactions ORDER BY created_at DESC LIMIT ?`,
          [limit]
        );
    return rows.map((r) => ({
      id: r.id,
      attributeKey: r.attribute_key as AttributeKey,
      windowId: r.window_id,
      delta: Number(r.delta),
      reason: r.reason,
      type: r.type as ProgressionTransaction['type'],
      createdAt: Number(r.created_at),
    }));
  }
}
