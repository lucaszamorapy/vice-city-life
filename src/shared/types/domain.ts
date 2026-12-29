export type AttributeKey =
  | 'strength'
  | 'cardio'
  | 'focus'
  | 'nutrition'
  | 'sleep'
  | 'leisure';

export type WindowState =
  | 'ACTIVE'
  | 'RECOVERY'
  | 'COMPLETED'
  | 'CLOSED'
  | 'PAUSED';

export type MainTab = 'home' | 'activities' | 'account';

export type ActiveRoute =
  | { tab: 'home'; screen?: AttributeKey }
  | { tab: 'activities' }
  | { tab: 'account'; subscreen?: 'windows' | 'notifications' | 'backup' | 'profile' };

export interface UserProfile {
  id: string;
  name: string;
  avatarColor: string;
  avatarImage?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface AttributeConfig {
  key: AttributeKey;
  label: string;
  section: 'fitness' | 'body_nutrition';
  windowDurationHours: number;
  recoveryDurationHours: number;
  weeklyTarget: number;
  restDays: number[]; // 0 = Domingo ... 6 = Sábado
  dailyFocusGoalMinutes?: number;
  dailyWaterGoalMl?: number;
  dailySleepGoalMinutes?: number;
}

export interface AttributeProgress {
  attributeKey: AttributeKey;
  points: number;
  highestLevel: number; // 1 a 4 (permanente)
  currentLevel: number; // 1 a 4
  updatedAt: number;
}

export interface ActivityWindow {
  id: string;
  attributeKey: AttributeKey;
  state: WindowState;
  openedAt: number;
  expiresAt: number;
  graceEndsAt: number;
  completedAt: number | null;
  recoveryEndsAt: number | null;
  pausedAt: number | null;
  pauseReason: string | null;
  penaltyDaysApplied: number;
  penaltyPointsApplied: number;
  bonusCount: number;
  cycleNumber: number;
  updatedAt: number;
}

export interface ProgressionTransaction {
  id: string;
  attributeKey: AttributeKey;
  windowId: string | null;
  delta: number;
  reason: string;
  type: 'WINDOW_COMPLETE' | 'BONUS' | 'PENALTY' | 'MANUAL_ADJUST';
  createdAt: number;
}

export type MuscleGroup =
  | 'Peito'
  | 'Costas'
  | 'Ombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Pernas'
  | 'Abdômen'
  | 'Glúteos'
  | 'Corpo Todo';

export interface WorkoutSet {
  id: string;
  exerciseId: string;
  setNumber: number;
  reps: number;
  weightKg: number;
}

export interface WorkoutExercise {
  id: string;
  workoutId: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  name: string;
  muscleGroups: MuscleGroup[];
  durationMinutes: number;
  notes: string;
  pointsAwarded: number;
  performedAt: number;
  exercises: WorkoutExercise[];
}

export type CardioModality =
  | 'Caminhada'
  | 'Corrida'
  | 'Bicicleta'
  | 'Esteira'
  | 'Outra';

export type PerceivedIntensity = 'Leve' | 'Moderada' | 'Intensa' | 'Máxima';

export interface CardioSession {
  id: string;
  modality: CardioModality;
  durationMinutes: number;
  distanceKm: number | null;
  intensity: PerceivedIntensity;
  notes: string;
  pointsAwarded: number;
  performedAt: number;
}

export type FocusCategory = 'Estudos' | 'Trabalho' | 'Leitura' | 'Projeto' | 'Outro';

export interface FocusSession {
  id: string;
  title: string;
  category: FocusCategory;
  targetMinutes: number;
  durationMinutes: number;
  completed: boolean;
  notes: string;
  pointsAwarded: number;
  startedAt: number;
  endedAt: number;
}

export type MealType = 'Café da manhã' | 'Almoço' | 'Jantar' | 'Lanche';

export interface MealItem {
  id: string;
  mealId: string;
  name: string;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface Meal {
  id: string;
  type: MealType;
  notes: string;
  items: MealItem[];
  pointsAwarded: number;
  recordedAt: number;
}

export interface WaterRecord {
  id: string;
  amountMl: number;
  pointsAwarded?: number;
  recordedAt: number;
}

export interface WeightRecord {
  id: string;
  weightKg: number;
  recordedAt: number;
}

export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export interface SleepRecord {
  id: string;
  bedtimeAt: number;
  wakeAt: number;
  durationMinutes: number;
  quality: SleepQuality;
  notes: string;
  pointsAwarded: number;
  recordedAt: number;
}

export type LeisureCategory =
  | 'Jogos'
  | 'Filmes'
  | 'Séries'
  | 'Leitura'
  | 'Passeios'
  | 'Social'
  | 'Hobbies'
  | 'Descanso';

export interface LeisureActivity {
  id: string;
  category: LeisureCategory;
  title: string;
  durationMinutes: number;
  notes: string;
  pointsAwarded: number;
  performedAt: number;
}

export interface NotificationSettings {
  enabled: boolean;
  categories: Record<AttributeKey, boolean>;
}

export interface UserSettings {
  notifications: NotificationSettings;
  lastSeenTimestamp: number;
  clockTamperDetected: boolean;
  dailyFocusGoalMinutes: number;
  dailyWaterGoalMl: number;
  dailySleepGoalMinutes: number;
}

export interface UnifiedActivityItem {
  id: string;
  attributeKey: AttributeKey;
  title: string;
  subtitle: string;
  durationMinutes: number | null;
  pointsAwarded: number;
  timestamp: number;
}

export interface ActivityTemplate<T = Record<string, unknown>> {
  id: string;
  attributeKey: AttributeKey;
  title: string;
  subtitle: string;
  payload: T;
  usageCount: number;
  lastCompletedAt: number | null;
  createdAt: number;
}

