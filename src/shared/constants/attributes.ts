import type { AttributeConfig, AttributeKey, WindowState } from '../types/domain';

export interface AttributeVisualMeta {
  key: AttributeKey;
  label: string;
  shortLabel: string;
  section: 'fitness' | 'body_nutrition';
  color: string;
  bgTint: string;
  borderTint: string;
  trackColor: string;
}

export const ATTRIBUTE_META: Record<AttributeKey, AttributeVisualMeta> = {
  strength: {
    key: 'strength',
    label: 'Treino de Força',
    shortLabel: 'Força',
    section: 'fitness',
    color: '#F472B6',
    bgTint: 'rgba(244, 114, 182, 0.12)',
    borderTint: 'rgba(244, 114, 182, 0.25)',
    trackColor: 'rgba(244, 114, 182, 0.18)',
  },
  cardio: {
    key: 'cardio',
    label: 'Treino Cardiovascular',
    shortLabel: 'Cardio',
    section: 'fitness',
    color: '#2DD4BF',
    bgTint: 'rgba(45, 212, 191, 0.12)',
    borderTint: 'rgba(45, 212, 191, 0.25)',
    trackColor: 'rgba(45, 212, 191, 0.18)',
  },
  focus: {
    key: 'focus',
    label: 'Foco',
    shortLabel: 'Foco',
    section: 'fitness',
    color: '#A78BFA',
    bgTint: 'rgba(167, 139, 250, 0.12)',
    borderTint: 'rgba(167, 139, 250, 0.25)',
    trackColor: 'rgba(167, 139, 250, 0.18)',
  },
  nutrition: {
    key: 'nutrition',
    label: 'Alimentação',
    shortLabel: 'Alimentação',
    section: 'body_nutrition',
    color: '#FB923C',
    bgTint: 'rgba(251, 146, 60, 0.12)',
    borderTint: 'rgba(251, 146, 60, 0.25)',
    trackColor: 'rgba(251, 146, 60, 0.18)',
  },
  sleep: {
    key: 'sleep',
    label: 'Sono',
    shortLabel: 'Sono',
    section: 'body_nutrition',
    color: '#38BDF8',
    bgTint: 'rgba(56, 189, 248, 0.12)',
    borderTint: 'rgba(56, 189, 248, 0.25)',
    trackColor: 'rgba(56, 189, 248, 0.18)',
  },
  leisure: {
    key: 'leisure',
    label: 'Lazer',
    shortLabel: 'Lazer',
    section: 'body_nutrition',
    color: '#E879F9',
    bgTint: 'rgba(232, 121, 249, 0.12)',
    borderTint: 'rgba(232, 121, 249, 0.25)',
    trackColor: 'rgba(232, 121, 249, 0.18)',
  },
};

export const DEFAULT_ATTRIBUTE_CONFIGS: AttributeConfig[] = [
  {
    key: 'strength',
    label: 'Treino de Força',
    section: 'fitness',
    windowDurationHours: 72,
    recoveryDurationHours: 24,
    weeklyTarget: 3,
    restDays: [],
  },
  {
    key: 'cardio',
    label: 'Treino Cardiovascular',
    section: 'fitness',
    windowDurationHours: 72,
    recoveryDurationHours: 24,
    weeklyTarget: 3,
    restDays: [],
  },
  {
    key: 'focus',
    label: 'Foco',
    section: 'fitness',
    windowDurationHours: 24,
    recoveryDurationHours: 0,
    weeklyTarget: 7,
    restDays: [],
    dailyFocusGoalMinutes: 60,
  },
  {
    key: 'nutrition',
    label: 'Alimentação',
    section: 'body_nutrition',
    windowDurationHours: 24,
    recoveryDurationHours: 0,
    weeklyTarget: 7,
    restDays: [],
    dailyWaterGoalMl: 2500,
  },
  {
    key: 'sleep',
    label: 'Sono',
    section: 'body_nutrition',
    windowDurationHours: 24,
    recoveryDurationHours: 0,
    weeklyTarget: 7,
    restDays: [],
    dailySleepGoalMinutes: 480,
  },
  {
    key: 'leisure',
    label: 'Lazer',
    section: 'body_nutrition',
    windowDurationHours: 72,
    recoveryDurationHours: 0,
    weeklyTarget: 3,
    restDays: [],
  },
];

export const WINDOW_STATE_LABELS: Record<WindowState, string> = {
  ACTIVE: 'Ativa',
  RECOVERY: 'Recuperação',
  COMPLETED: 'Concluída',
  CLOSED: 'Encerrada',
  PAUSED: 'Pausada',
};

export const LEVEL_NAMES: Record<number, string> = {
  1: 'Iniciante',
  2: 'Ativo',
  3: 'Avançado',
  4: 'Elite',
};

export const ATTRIBUTE_ORDER: AttributeKey[] = [
  'strength',
  'cardio',
  'focus',
  'nutrition',
  'sleep',
  'leisure',
];
