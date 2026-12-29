import type { Migration } from './001_initial';

export const WATER_POINTS_MIGRATION: Migration = {
  version: 3,
  name: '003_water_points',
  statements: [
    `ALTER TABLE water_records ADD COLUMN points_awarded INTEGER NOT NULL DEFAULT 0;`,
  ],
};
