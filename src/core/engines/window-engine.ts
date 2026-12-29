import type {
  ActivityWindow,
  AttributeConfig,
  AttributeKey,
  AttributeProgress,
  MuscleGroup,
  ProgressionTransaction,
  Workout,
} from '../../shared/types/domain';
import { DAY_MS, GRACE_PERIOD_MS, HOUR_MS } from './clock';
import {
  PENALTY_CYCLE_CAP,
  PENALTY_PER_DAY,
  POINTS_BONUS_MAX,
  POINTS_WINDOW_COMPLETE,
  applyPointsDelta,
} from './progression-engine';

export interface WindowSyncResult {
  window: ActivityWindow;
  progress: AttributeProgress;
  transactions: ProgressionTransaction[];
  stateChanged: boolean;
}

export interface ActivityCompletionResult {
  window: ActivityWindow;
  progress: AttributeProgress;
  transactions: ProgressionTransaction[];
  pointsAwarded: number;
  alreadyRewarded: boolean;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Verifica se a data informada cai em um dia de descanso programado para o atributo.
 */
export function isScheduledRestDay(timestampMs: number, config: AttributeConfig): boolean {
  if (!config.restDays || config.restDays.length === 0) return false;
  const day = new Date(timestampMs).getDay();
  return config.restDays.includes(day);
}

/**
 * Cria uma nova janela de atividade aberta.
 */
export function openNewWindow(
  attributeKey: AttributeKey,
  config: AttributeConfig,
  now: number,
  cycleNumber = 1
): ActivityWindow {
  const durationMs = Math.max(1, config.windowDurationHours) * HOUR_MS;
  const expiresAt = now + durationMs;
  return {
    id: generateId('win'),
    attributeKey,
    state: 'ACTIVE',
    openedAt: now,
    expiresAt,
    graceEndsAt: expiresAt + GRACE_PERIOD_MS,
    completedAt: null,
    recoveryEndsAt: null,
    pausedAt: null,
    pauseReason: null,
    penaltyDaysApplied: 0,
    penaltyPointsApplied: 0,
    bonusCount: 0,
    cycleNumber,
    updatedAt: now,
  };
}

/**
 * Recalcula o estado da janela com base no timestamp atual (sem depender de timers em memória).
 * - Se PAUSED: não expira e não aplica penalidade.
 * - Se RECOVERY: quando recoveryEndsAt <= now, abre nova janela ACTIVE.
 * - Se COMPLETED: quando expiresAt <= now (fim do ciclo), abre nova janela ACTIVE.
 * - Se ACTIVE: se now >= expiresAt e não for dia de descanso programado, muda para CLOSED.
 * - Se CLOSED: após graceEndsAt (12h), aplica -15 pts/dia até o teto de -30 pts/ciclo, sem duplicar dias.
 */
export function evaluateWindowState(params: {
  window: ActivityWindow;
  progress: AttributeProgress;
  config: AttributeConfig;
  now: number;
}): WindowSyncResult {
  let currentWindow = { ...params.window };
  let currentProgress = { ...params.progress };
  const transactions: ProgressionTransaction[] = [];
  let stateChanged = false;
  const { config, now } = params;

  if (currentWindow.state === 'PAUSED') {
    return { window: currentWindow, progress: currentProgress, transactions, stateChanged: false };
  }

  // Se está em recuperação e o tempo de recuperação terminou -> abre nova janela
  if (
    currentWindow.state === 'RECOVERY' &&
    currentWindow.recoveryEndsAt !== null &&
    now >= currentWindow.recoveryEndsAt
  ) {
    currentWindow = openNewWindow(
      currentWindow.attributeKey,
      config,
      currentWindow.recoveryEndsAt,
      currentWindow.cycleNumber + 1
    );
    stateChanged = true;
  }

  // Se está concluída (sem recuperação ou recuperação 0h) e o ciclo terminou -> abre nova janela
  if (currentWindow.state === 'COMPLETED' && now >= currentWindow.expiresAt) {
    currentWindow = openNewWindow(
      currentWindow.attributeKey,
      config,
      currentWindow.expiresAt,
      currentWindow.cycleNumber + 1
    );
    stateChanged = true;
  }

  // Se está ativa e expirou
  if (currentWindow.state === 'ACTIVE' && now >= currentWindow.expiresAt) {
    if (isScheduledRestDay(now, config)) {
      // Descanso programado estende a expiração em 24h sem penalizar
      currentWindow.expiresAt += DAY_MS;
      currentWindow.graceEndsAt = currentWindow.expiresAt + GRACE_PERIOD_MS;
      currentWindow.updatedAt = now;
      stateChanged = true;
    } else {
      currentWindow.state = 'CLOSED';
      currentWindow.updatedAt = now;
      stateChanged = true;
    }
  }

  // Se está encerrada e passou a tolerância de 12h, calcular penalidade por dia completo após tolerância
  if (currentWindow.state === 'CLOSED' && now > currentWindow.graceEndsAt) {
    if (!isScheduledRestDay(now, config)) {
      const elapsedAfterGrace = now - currentWindow.graceEndsAt;
      const totalPenaltyDaysElapsed = Math.floor(elapsedAfterGrace / DAY_MS) + 1;
      const targetDays = Math.min(2, totalPenaltyDaysElapsed); // 2 dias = 30 pts (teto)

      if (targetDays > currentWindow.penaltyDaysApplied) {
        const remainingCap = PENALTY_CYCLE_CAP - currentWindow.penaltyPointsApplied;
        if (remainingCap > 0) {
          const daysToApply = targetDays - currentWindow.penaltyDaysApplied;
          const rawPenalty = daysToApply * PENALTY_PER_DAY;
          const penaltyToApply = Math.min(remainingCap, rawPenalty);

          if (penaltyToApply > 0) {
            const applied = applyPointsDelta({
              progress: currentProgress,
              delta: -penaltyToApply,
              reason: `Penalidade por janela encerrada (${daysToApply} dia(s) após tolerância)`,
              type: 'PENALTY',
              windowId: currentWindow.id,
              now,
              transactionId: generateId('tx'),
            });
            currentProgress = applied.updatedProgress;
            transactions.push(applied.transaction);
            currentWindow.penaltyDaysApplied = targetDays;
            currentWindow.penaltyPointsApplied += penaltyToApply;
            currentWindow.updatedAt = now;
            stateChanged = true;
          }
        }
      }
    }
  }

  return {
    window: currentWindow,
    progress: currentProgress,
    transactions,
    stateChanged,
  };
}

/**
 * Registra uma atividade válida para o atributo, atualizando janela e pontos.
 * - Se ACTIVE: conclui janela (+20 pts) e inicia recuperação (se recoveryDurationHours > 0) ou COMPLETED.
 * - Se CLOSED: interrompe penalidade, inicia novo ciclo e concede +20 pts pela nova atividade válida.
 * - Se COMPLETED ou RECOVERY: permite bônus de +5 pts (máx 1 por ciclo) se elegível.
 * - Se PAUSED: não altera janela nem pontua (mantém histórico da atividade apenas).
 */
export function registerValidActivity(params: {
  window: ActivityWindow;
  progress: AttributeProgress;
  config: AttributeConfig;
  now: number;
  allowBonus?: boolean;
}): ActivityCompletionResult {
  const synced = evaluateWindowState({
    window: params.window,
    progress: params.progress,
    config: params.config,
    now: params.now,
  });

  let currentWindow = { ...synced.window };
  let currentProgress = { ...synced.progress };
  const transactions = [...synced.transactions];
  const { config, now, allowBonus = true } = params;

  if (currentWindow.state === 'PAUSED') {
    return {
      window: currentWindow,
      progress: currentProgress,
      transactions,
      pointsAwarded: 0,
      alreadyRewarded: true,
    };
  }

  // Se estava CLOSED (perdendo progresso), a nova atividade interrompe a perda e inicia novo ciclo já concluído
  if (currentWindow.state === 'CLOSED') {
    const nextWindow = openNewWindow(
      currentWindow.attributeKey,
      config,
      now,
      currentWindow.cycleNumber + 1
    );
    const applied = applyPointsDelta({
      progress: currentProgress,
      delta: POINTS_WINDOW_COMPLETE,
      reason: 'Janela recuperada e atividade concluída',
      type: 'WINDOW_COMPLETE',
      windowId: nextWindow.id,
      now,
      transactionId: generateId('tx'),
    });
    currentProgress = applied.updatedProgress;
    transactions.push(applied.transaction);

    const recoveryMs = Math.max(0, config.recoveryDurationHours) * HOUR_MS;
    nextWindow.completedAt = now;
    if (recoveryMs > 0) {
      nextWindow.state = 'RECOVERY';
      nextWindow.recoveryEndsAt = now + recoveryMs;
    } else {
      nextWindow.state = 'COMPLETED';
    }
    nextWindow.updatedAt = now;

    return {
      window: nextWindow,
      progress: currentProgress,
      transactions,
      pointsAwarded: POINTS_WINDOW_COMPLETE,
      alreadyRewarded: false,
    };
  }

  // Se estava ACTIVE -> conclui e pontua +20
  if (currentWindow.state === 'ACTIVE') {
    const applied = applyPointsDelta({
      progress: currentProgress,
      delta: POINTS_WINDOW_COMPLETE,
      reason: 'Janela de atividade concluída',
      type: 'WINDOW_COMPLETE',
      windowId: currentWindow.id,
      now,
      transactionId: generateId('tx'),
    });
    currentProgress = applied.updatedProgress;
    transactions.push(applied.transaction);

    const recoveryMs = Math.max(0, config.recoveryDurationHours) * HOUR_MS;
    currentWindow.completedAt = now;
    if (recoveryMs > 0) {
      currentWindow.state = 'RECOVERY';
      currentWindow.recoveryEndsAt = now + recoveryMs;
    } else {
      currentWindow.state = 'COMPLETED';
    }
    currentWindow.updatedAt = now;

    return {
      window: currentWindow,
      progress: currentProgress,
      transactions,
      pointsAwarded: POINTS_WINDOW_COMPLETE,
      alreadyRewarded: false,
    };
  }

  // Se já estava COMPLETED ou RECOVERY -> bônus de até +5 pts (máx 1 por ciclo)
  if (
    (currentWindow.state === 'COMPLETED' || currentWindow.state === 'RECOVERY') &&
    allowBonus &&
    currentWindow.bonusCount < 1
  ) {
    const applied = applyPointsDelta({
      progress: currentProgress,
      delta: POINTS_BONUS_MAX,
      reason: 'Bônus por atividade adicional no ciclo',
      type: 'BONUS',
      windowId: currentWindow.id,
      now,
      transactionId: generateId('tx'),
    });
    currentProgress = applied.updatedProgress;
    transactions.push(applied.transaction);
    currentWindow.bonusCount += 1;
    currentWindow.updatedAt = now;

    return {
      window: currentWindow,
      progress: currentProgress,
      transactions,
      pointsAwarded: POINTS_BONUS_MAX,
      alreadyRewarded: false,
    };
  }

  return {
    window: currentWindow,
    progress: currentProgress,
    transactions,
    pointsAwarded: 0,
    alreadyRewarded: true,
  };
}

/**
 * Reverte pontos e estado da janela quando um registro de atividade é excluído.
 * Se o registro pertencia ao ciclo atual e não restam outras atividades válidas no ciclo,
 * a janela volta para ACTIVE (não fica marcada como concluída).
 */
export function revertWindowOnActivityDelete(params: {
  window: ActivityWindow;
  progress: AttributeProgress;
  now: number;
  deletedPointsAwarded: number;
  deletedTimestamp: number;
  hasOtherValidActivitiesInWindow: boolean;
}): {
  window: ActivityWindow;
  progress: AttributeProgress;
  transaction: ProgressionTransaction | null;
} {
  const {
    window,
    progress,
    now,
    deletedPointsAwarded,
    deletedTimestamp,
    hasOtherValidActivitiesInWindow,
  } = params;

  let nextWindow = { ...window };
  let nextProgress = { ...progress };
  let transaction: ProgressionTransaction | null = null;

  const isInCurrentWindow = deletedTimestamp >= window.openedAt;

  if (deletedPointsAwarded > 0) {
    const applied = applyPointsDelta({
      progress: nextProgress,
      delta: -deletedPointsAwarded,
      reason: 'Registro excluído — pontos revertidos',
      type: 'MANUAL_ADJUST',
      windowId: nextWindow.id,
      now,
      transactionId: generateId('tx'),
    });
    nextProgress = applied.updatedProgress;
    transaction = applied.transaction;
  }

  if (isInCurrentWindow) {
    if (!hasOtherValidActivitiesInWindow) {
      if (nextWindow.state === 'COMPLETED' || nextWindow.state === 'RECOVERY') {
        nextWindow = {
          ...nextWindow,
          state: 'ACTIVE',
          completedAt: null,
          recoveryEndsAt: null,
          bonusCount: 0,
          updatedAt: now,
        };
      }
    } else if (deletedPointsAwarded > 0 && deletedPointsAwarded <= POINTS_BONUS_MAX && nextWindow.bonusCount > 0) {
      nextWindow = {
        ...nextWindow,
        bonusCount: nextWindow.bonusCount - 1,
        updatedAt: now,
      };
    }
  }

  return { window: nextWindow, progress: nextProgress, transaction };
}

/**
 * Pausa um atributo (suspende contagem da janela e penalidades).
 */
export function pauseAttributeWindow(
  window: ActivityWindow,
  reason: string,
  now: number
): ActivityWindow {
  if (window.state === 'PAUSED') return window;
  return {
    ...window,
    state: 'PAUSED',
    pausedAt: now,
    pauseReason: reason.trim() || 'Pausa programada',
    updatedAt: now,
  };
}

/**
 * Retoma um atributo pausado, deslocando os prazos pelo tempo em que ficou pausado.
 */
export function resumeAttributeWindow(
  window: ActivityWindow,
  config: AttributeConfig,
  now: number
): ActivityWindow {
  if (window.state !== 'PAUSED' || !window.pausedAt) return window;
  const pausedDuration = Math.max(0, now - window.pausedAt);

  // Se estava concluída/recuperando antes ou se expirou durante pausa, garante janela limpa
  if (window.completedAt !== null && window.recoveryEndsAt !== null) {
    const newRecoveryEnd = window.recoveryEndsAt + pausedDuration;
    if (now >= newRecoveryEnd) {
      return openNewWindow(window.attributeKey, config, now, window.cycleNumber + 1);
    }
    return {
      ...window,
      state: 'RECOVERY',
      recoveryEndsAt: newRecoveryEnd,
      expiresAt: window.expiresAt + pausedDuration,
      graceEndsAt: window.graceEndsAt + pausedDuration,
      pausedAt: null,
      pauseReason: null,
      updatedAt: now,
    };
  }

  return {
    ...window,
    state: 'ACTIVE',
    expiresAt: window.expiresAt + pausedDuration,
    graceEndsAt: window.graceEndsAt + pausedDuration,
    pausedAt: null,
    pauseReason: null,
    updatedAt: now,
  };
}

/**
 * Retorna os grupos musculares ainda em recuperação (últimas `recoveryHours` horas)
 * para evitar bloquear outros grupos no Treino de Força.
 */
export function getRecoveringMuscleGroups(
  recentWorkouts: Workout[],
  recoveryHours: number,
  now: number
): { group: MuscleGroup; remainingMs: number }[] {
  const recoveryMs = Math.max(0, recoveryHours) * HOUR_MS;
  if (recoveryMs === 0) return [];

  const latestByGroup = new Map<MuscleGroup, number>();
  for (const w of recentWorkouts) {
    for (const group of w.muscleGroups) {
      const prev = latestByGroup.get(group) ?? 0;
      if (w.performedAt > prev) {
        latestByGroup.set(group, w.performedAt);
      }
    }
  }

  const result: { group: MuscleGroup; remainingMs: number }[] = [];
  for (const [group, lastAt] of latestByGroup.entries()) {
    const endsAt = lastAt + recoveryMs;
    if (endsAt > now) {
      result.push({ group, remainingMs: endsAt - now });
    }
  }
  return result.sort((a, b) => b.remainingMs - a.remainingMs);
}
