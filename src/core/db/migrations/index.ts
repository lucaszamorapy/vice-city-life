import { INITIAL_MIGRATION, type Migration } from './001_initial';
import { TEMPLATES_MIGRATION } from './002_templates';

export const MIGRATIONS: Migration[] = [INITIAL_MIGRATION, TEMPLATES_MIGRATION];
