import { INITIAL_MIGRATION, type Migration } from './001_initial';
import { TEMPLATES_MIGRATION } from './002_templates';
import { WATER_POINTS_MIGRATION } from './003_water_points';

export const MIGRATIONS: Migration[] = [
  INITIAL_MIGRATION,
  TEMPLATES_MIGRATION,
  WATER_POINTS_MIGRATION,
];
