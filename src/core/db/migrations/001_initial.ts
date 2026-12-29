export interface Migration {
  version: number;
  name: string;
  statements: string[];
}

export const INITIAL_MIGRATION: Migration = {
  version: 1,
  name: '001_initial_schema',
  statements: [
    `PRAGMA foreign_keys = ON;`,
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    );`,
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT '#A78BFA',
      avatar_image TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );`,
    `CREATE TABLE IF NOT EXISTS attributes (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      section TEXT NOT NULL,
      window_duration_hours INTEGER NOT NULL,
      recovery_duration_hours INTEGER NOT NULL,
      weekly_target INTEGER NOT NULL,
      rest_days_json TEXT NOT NULL DEFAULT '[]',
      daily_focus_goal_minutes INTEGER,
      daily_water_goal_ml INTEGER,
      daily_sleep_goal_minutes INTEGER
    );`,
    `CREATE TABLE IF NOT EXISTS attribute_progress (
      attribute_key TEXT PRIMARY KEY,
      points INTEGER NOT NULL DEFAULT 0,
      highest_level INTEGER NOT NULL DEFAULT 1,
      current_level INTEGER NOT NULL DEFAULT 1,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (attribute_key) REFERENCES attributes(key) ON DELETE CASCADE
    );`,
    `CREATE TABLE IF NOT EXISTS activity_windows (
      id TEXT PRIMARY KEY,
      attribute_key TEXT NOT NULL,
      state TEXT NOT NULL,
      opened_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      grace_ends_at INTEGER NOT NULL,
      completed_at INTEGER,
      recovery_ends_at INTEGER,
      paused_at INTEGER,
      pause_reason TEXT,
      penalty_days_applied INTEGER NOT NULL DEFAULT 0,
      penalty_points_applied INTEGER NOT NULL DEFAULT 0,
      bonus_count INTEGER NOT NULL DEFAULT 0,
      cycle_number INTEGER NOT NULL DEFAULT 1,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (attribute_key) REFERENCES attributes(key) ON DELETE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS idx_activity_windows_attr ON activity_windows(attribute_key, updated_at DESC);`,
    `CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      muscle_groups_json TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      points_awarded INTEGER NOT NULL DEFAULT 0,
      performed_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_workouts_performed_at ON workouts(performed_at DESC);`,
    `CREATE TABLE IF NOT EXISTS workout_exercises (
      id TEXT PRIMARY KEY,
      workout_id TEXT NOT NULL,
      name TEXT NOT NULL,
      muscle_group TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS idx_workout_exercises_workout ON workout_exercises(workout_id);`,
    `CREATE TABLE IF NOT EXISTS workout_sets (
      id TEXT PRIMARY KEY,
      exercise_id TEXT NOT NULL,
      set_number INTEGER NOT NULL,
      reps INTEGER NOT NULL,
      weight_kg REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (exercise_id) REFERENCES workout_exercises(id) ON DELETE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise ON workout_sets(exercise_id);`,
    `CREATE TABLE IF NOT EXISTS cardio_sessions (
      id TEXT PRIMARY KEY,
      modality TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      distance_km REAL,
      intensity TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      points_awarded INTEGER NOT NULL DEFAULT 0,
      performed_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_cardio_performed_at ON cardio_sessions(performed_at DESC);`,
    `CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      target_minutes INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      completed INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      points_awarded INTEGER NOT NULL DEFAULT 0,
      started_at INTEGER NOT NULL,
      ended_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_focus_ended_at ON focus_sessions(ended_at DESC);`,
    `CREATE TABLE IF NOT EXISTS meals (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      points_awarded INTEGER NOT NULL DEFAULT 0,
      recorded_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_meals_recorded_at ON meals(recorded_at DESC);`,
    `CREATE TABLE IF NOT EXISTS meal_items (
      id TEXT PRIMARY KEY,
      meal_id TEXT NOT NULL,
      name TEXT NOT NULL,
      calories REAL,
      protein_g REAL,
      carbs_g REAL,
      fat_g REAL,
      FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS idx_meal_items_meal ON meal_items(meal_id);`,
    `CREATE TABLE IF NOT EXISTS water_records (
      id TEXT PRIMARY KEY,
      amount_ml INTEGER NOT NULL,
      recorded_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_water_recorded_at ON water_records(recorded_at DESC);`,
    `CREATE TABLE IF NOT EXISTS weight_records (
      id TEXT PRIMARY KEY,
      weight_kg REAL NOT NULL,
      recorded_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_weight_recorded_at ON weight_records(recorded_at DESC);`,
    `CREATE TABLE IF NOT EXISTS sleep_records (
      id TEXT PRIMARY KEY,
      bedtime_at INTEGER NOT NULL,
      wake_at INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      quality INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      points_awarded INTEGER NOT NULL DEFAULT 0,
      recorded_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_sleep_recorded_at ON sleep_records(recorded_at DESC);`,
    `CREATE TABLE IF NOT EXISTS leisure_activities (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      points_awarded INTEGER NOT NULL DEFAULT 0,
      performed_at INTEGER NOT NULL
    );`,
    `CREATE INDEX IF NOT EXISTS idx_leisure_performed_at ON leisure_activities(performed_at DESC);`,
    `CREATE TABLE IF NOT EXISTS progression_transactions (
      id TEXT PRIMARY KEY,
      attribute_key TEXT NOT NULL,
      window_id TEXT,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (attribute_key) REFERENCES attributes(key) ON DELETE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS idx_tx_attr_date ON progression_transactions(attribute_key, created_at DESC);`,
    `CREATE TABLE IF NOT EXISTS user_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );`,
  ],
};

export const MIGRATIONS: Migration[] = [INITIAL_MIGRATION];
