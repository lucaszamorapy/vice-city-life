import type {
  AttributeKey,
  AttributeProgress,
  ProgressionTransaction,
} from '../../shared/types/domain';
import { LEVEL_NAMES } from '../../shared/constants/attributes';

export const POINTS_WINDOW_COMPLETE = 20;
export const POINTS_BONUS_MAX = 5;
export const PENALTY_PER_DAY = 15;
export const PENALTY_CYCLE_CAP = 30;

/**
 * Calcula o nível correspondente à pontuação total.
 * Nível 1: 0–99
 * Nível 2: 100–199
 * Nível 3: 200–299
 * Nível 4: 300+
 */
export function calculateLevelFromPoints(points: number): number {
  if (points >= 300) return 4;
  if (points >= 200) return 3;
  if (points >= 100) return 2;
  return 1;
}

export function getLevelName(level: number): string {
  return LEVEL_NAMES[level] ?? 'Iniciante';
}

/**
 * Retorna o progresso percentual dentro do nível atual (0 a 100).
 * Para nível 4 (300+), retorna 100.
 */
export function getLevelProgressPercent(points: number, currentLevel: number): number {
  if (currentLevel >= 4 || points >= 300) return 100;
  const floor = (currentLevel - 1) * 100;
  const relative = Math.max(0, points - floor);
  return Math.min(100, Math.round((relative / 100) * 100));
}

export interface ApplyPointsResult {
  updatedProgress: AttributeProgress;
  transaction: ProgressionTransaction;
}

/**
 * Aplica uma variação de pontos respeitando:
 * - Pontos nunca ficam negativos (mínimo 0)
 * - Nível conquistado (highestLevel) nunca é perdido mesmo se os pontos caírem
 * - Pontos excedentes são preservados ao subir de nível
 */
export function applyPointsDelta(params: {
  progress: AttributeProgress;
  delta: number;
  reason: string;
  type: ProgressionTransaction['type'];
  windowId: string | null;
  now: number;
  transactionId: string;
}): ApplyPointsResult {
  const { progress, delta, reason, type, windowId, now, transactionId } = params;

  const nextPoints = Math.max(0, progress.points + delta);
  const levelByPoints = calculateLevelFromPoints(nextPoints);
  const nextHighestLevel = Math.max(progress.highestLevel, levelByPoints);
  // O nível exibido nunca regride abaixo do maior nível já conquistado
  const nextCurrentLevel = nextHighestLevel;

  const updatedProgress: AttributeProgress = {
    attributeKey: progress.attributeKey,
    points: nextPoints,
    highestLevel: nextHighestLevel,
    currentLevel: nextCurrentLevel,
    updatedAt: now,
  };

  const transaction: ProgressionTransaction = {
    id: transactionId,
    attributeKey: progress.attributeKey,
    windowId,
    delta,
    reason,
    type,
    createdAt: now,
  };

  return { updatedProgress, transaction };
}

export function createInitialProgress(attributeKey: AttributeKey, now: number): AttributeProgress {
  return {
    attributeKey,
    points: 0,
    highestLevel: 1,
    currentLevel: 1,
    updatedAt: now,
  };
}
