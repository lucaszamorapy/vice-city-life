import type { Migration } from './001_initial';

export const TEMPLATES_MIGRATION: Migration = {
  version: 2,
  name: '002_activity_templates',
  statements: [
    `CREATE TABLE IF NOT EXISTS activity_templates (
      id TEXT PRIMARY KEY,
      attribute_key TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      payload_json TEXT NOT NULL,
      usage_count INTEGER NOT NULL DEFAULT 0,
      last_completed_at INTEGER,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (attribute_key) REFERENCES attributes(key) ON DELETE CASCADE
    );`,
    `CREATE INDEX IF NOT EXISTS idx_templates_attr ON activity_templates(attribute_key, usage_count DESC, created_at DESC);`,
  ],
};
