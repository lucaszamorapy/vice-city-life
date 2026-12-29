import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { getDatabase } from '../core/db/database';
import type { SqlAdapter } from '../core/db/sqlite-adapter';
import { ActivitiesRepository } from '../core/db/repositories/activities-repository';
import { ProgressionRepository } from '../core/db/repositories/progression-repository';
import { TemplatesRepository } from '../core/db/repositories/templates-repository';
import { UserRepository } from '../core/db/repositories/user-repository';
import {
  GRACE_PERIOD_MS,
  HOUR_MS,
  detectClockTampering,
} from '../core/engines/clock';
import {
  evaluateWindowState,
  pauseAttributeWindow,
  registerValidActivity,
  resumeAttributeWindow,
  revertWindowOnActivityDelete,
} from '../core/engines/window-engine';
import { rescheduleWindowNotifications } from '../core/notifications/notification-service';
import {
  exportDatabaseToJson,
  restoreDatabaseFromBackup,
  saveAndShareBackupFile,
  validateBackupJson,
} from '../core/backup/backup-service';
import { ATTRIBUTE_ORDER } from '../shared/constants/attributes';
import type {
  ActivityTemplate,
  ActivityWindow,
  AttributeConfig,
  AttributeKey,
  AttributeProgress,
  CardioSession,
  FocusSession,
  LeisureActivity,
  Meal,
  ProgressionTransaction,
  SleepRecord,
  UnifiedActivityItem,
  UserProfile,
  UserSettings,
  WaterRecord,
  WeightRecord,
  Workout,
} from '../shared/types/domain';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

interface AppContextValue {
  loading: boolean;
  error: string | null;
  profile: UserProfile | null;
  settings: UserSettings | null;
  configs: Record<AttributeKey, AttributeConfig>;
  progress: Record<AttributeKey, AttributeProgress>;
  windows: Record<AttributeKey, ActivityWindow>;
  transactions: ProgressionTransaction[];
  workouts: Workout[];
  cardioSessions: CardioSession[];
  focusSessions: FocusSession[];
  meals: Meal[];
  waterRecords: WaterRecord[];
  weightRecords: WeightRecord[];
  sleepRecords: SleepRecord[];
  leisureActivities: LeisureActivity[];
  unifiedActivities: UnifiedActivityItem[];
  templates: ActivityTemplate[];
  clockTamperWarning: boolean;
  dismissClockWarning: () => void;
  refreshAll: () => Promise<void>;
  updateProfile: (data: { name: string; avatarColor: string; avatarImage?: string | null }) => Promise<void>;
  updateAttributeConfig: (config: AttributeConfig) => Promise<void>;
  updateSettings: (settings: UserSettings) => Promise<void>;
  togglePauseAttribute: (key: AttributeKey, reason?: string) => Promise<void>;
  saveWorkout: (workout: Omit<Workout, 'id' | 'pointsAwarded'> & { id?: string }) => Promise<number>;
  deleteWorkout: (id: string) => Promise<void>;
  saveCardio: (session: Omit<CardioSession, 'id' | 'pointsAwarded'> & { id?: string }) => Promise<number>;
  deleteCardio: (id: string) => Promise<void>;
  saveFocus: (session: Omit<FocusSession, 'id' | 'pointsAwarded'> & { id?: string }) => Promise<number>;
  deleteFocus: (id: string) => Promise<void>;
  saveMeal: (meal: Omit<Meal, 'id' | 'pointsAwarded'> & { id?: string }) => Promise<number>;
  deleteMeal: (id: string) => Promise<void>;
  addWater: (amountMl: number, recordedAt?: number) => Promise<number>;
  deleteWater: (id: string) => Promise<void>;
  addWeight: (weightKg: number, recordedAt?: number) => Promise<void>;
  deleteWeight: (id: string) => Promise<void>;
  saveSleep: (record: Omit<SleepRecord, 'id' | 'pointsAwarded'> & { id?: string }) => Promise<number>;
  deleteSleep: (id: string) => Promise<void>;
  saveLeisure: (activity: Omit<LeisureActivity, 'id' | 'pointsAwarded'> & { id?: string }) => Promise<number>;
  deleteLeisure: (id: string) => Promise<void>;
  saveTemplate: (input: Omit<ActivityTemplate, 'id' | 'usageCount' | 'lastCompletedAt' | 'createdAt'>) => Promise<ActivityTemplate>;
  completeTemplate: (templateId: string) => Promise<number>;
  deleteTemplate: (templateId: string) => Promise<void>;
  exportBackup: () => Promise<string>;
  restoreBackup: (rawJson: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [configs, setConfigs] = useState<Record<AttributeKey, AttributeConfig>>(
    {} as Record<AttributeKey, AttributeConfig>
  );
  const [progress, setProgress] = useState<Record<AttributeKey, AttributeProgress>>(
    {} as Record<AttributeKey, AttributeProgress>
  );
  const [windows, setWindows] = useState<Record<AttributeKey, ActivityWindow>>(
    {} as Record<AttributeKey, ActivityWindow>
  );
  const [transactions, setTransactions] = useState<ProgressionTransaction[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [cardioSessions, setCardioSessions] = useState<CardioSession[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [waterRecords, setWaterRecords] = useState<WaterRecord[]>([]);
  const [weightRecords, setWeightRecords] = useState<WeightRecord[]>([]);
  const [sleepRecords, setSleepRecords] = useState<SleepRecord[]>([]);
  const [leisureActivities, setLeisureActivities] = useState<LeisureActivity[]>([]);
  const [unifiedActivities, setUnifiedActivities] = useState<UnifiedActivityItem[]>([]);
  const [templates, setTemplates] = useState<ActivityTemplate[]>([]);
  const [clockTamperWarning, setClockTamperWarning] = useState(false);

  const dbRef = useRef<SqlAdapter | null>(null);

  const syncAndLoad = useCallback(async () => {
    try {
      const db = dbRef.current ?? (await getDatabase());
      dbRef.current = db;

      const userRepo = new UserRepository(db);
      const progRepo = new ProgressionRepository(db);
      const actRepo = new ActivitiesRepository(db);
      const tplRepo = new TemplatesRepository(db);

      const now = Date.now();
      const [
        loadedProfile,
        loadedSettings,
        loadedConfigs,
        loadedProgress,
        loadedWindows,
      ] = await Promise.all([
        userRepo.getProfile(),
        userRepo.getSettings(),
        progRepo.getAllAttributeConfigs(),
        progRepo.getAllProgress(),
        progRepo.getLatestWindows(),
      ]);

      const cfgMap = {} as Record<AttributeKey, AttributeConfig>;
      for (const c of loadedConfigs) cfgMap[c.key] = c;

      const progMap = {} as Record<AttributeKey, AttributeProgress>;
      for (const p of loadedProgress) progMap[p.attributeKey] = p;

      const tampered = detectClockTampering(now, loadedSettings.lastSeenTimestamp);
      if (tampered) {
        setClockTamperWarning(true);
      }

      // Recalcula estado das janelas com timestamps reais (se não houve regressão de relógio)
      const effectiveNow = tampered ? loadedSettings.lastSeenTimestamp : now;
      const updatedWindows = { ...loadedWindows };
      const updatedProgress = { ...progMap };
      const newTxs: ProgressionTransaction[] = [];

      await db.transaction(async () => {
        for (const key of ATTRIBUTE_ORDER) {
          const w = updatedWindows[key];
          const p = updatedProgress[key];
          const c = cfgMap[key];
          if (!w || !p || !c) continue;

          const res = evaluateWindowState({
            window: w,
            progress: p,
            config: c,
            now: effectiveNow,
          });
          if (res.stateChanged || res.transactions.length > 0) {
            updatedWindows[key] = res.window;
            updatedProgress[key] = res.progress;
            await progRepo.saveWindow(res.window);
            await progRepo.saveProgress(res.progress);
            if (res.transactions.length > 0) {
              newTxs.push(...res.transactions);
              await progRepo.insertTransactions(res.transactions);
            }
          }
        }

        const nextSettings: UserSettings = {
          ...loadedSettings,
          lastSeenTimestamp: Math.max(loadedSettings.lastSeenTimestamp, now),
          clockTamperDetected: tampered || loadedSettings.clockTamperDetected,
        };
        await userRepo.saveSettings(nextSettings, now);
        setSettings(nextSettings);
      });

      const [
        loadedTxs,
        loadedWorkouts,
        loadedCardios,
        loadedFocuses,
        loadedMeals,
        loadedWaters,
        loadedWeights,
        loadedSleeps,
        loadedLeisures,
        loadedUnified,
        loadedTemplates,
      ] = await Promise.all([
        progRepo.getTransactions(undefined, 150),
        actRepo.listWorkouts(),
        actRepo.listCardioSessions(),
        actRepo.listFocusSessions(),
        actRepo.listMeals(),
        actRepo.listWaterRecords(),
        actRepo.listWeightRecords(),
        actRepo.listSleepRecords(),
        actRepo.listLeisureActivities(),
        actRepo.listUnifiedActivities(),
        tplRepo.listAll(),
      ]);

      setProfile(loadedProfile);
      setConfigs(cfgMap);
      setProgress(updatedProgress);
      setWindows(updatedWindows);
      setTransactions(loadedTxs);
      setWorkouts(loadedWorkouts);
      setCardioSessions(loadedCardios);
      setFocusSessions(loadedFocuses);
      setMeals(loadedMeals);
      setWaterRecords(loadedWaters);
      setWeightRecords(loadedWeights);
      setSleepRecords(loadedSleeps);
      setLeisureActivities(loadedLeisures);
      setUnifiedActivities(loadedUnified);
      setTemplates(loadedTemplates);
      setError(null);

      void rescheduleWindowNotifications(updatedWindows, loadedSettings.notifications, effectiveNow);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados locais.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void syncAndLoad();

    let removeListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      const handle = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void syncAndLoad();
        }
      });
      removeListener = () => {
        void handle.then((h) => h.remove());
      };
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncAndLoad();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      removeListener?.();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [syncAndLoad]);

  const applyActivityProgression = useCallback(
    async (key: AttributeKey, now: number, allowBonus = true): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const progRepo = new ProgressionRepository(db);
      const [latestWindows, allProgress, allConfigs] = await Promise.all([
        progRepo.getLatestWindows(),
        progRepo.getAllProgress(),
        progRepo.getAllAttributeConfigs(),
      ]);

      const w = latestWindows[key];
      const p = allProgress.find((item) => item.attributeKey === key);
      const c = allConfigs.find((item) => item.key === key);
      if (!w || !p || !c) return 0;

      const result = registerValidActivity({
        window: w,
        progress: p,
        config: c,
        now,
        allowBonus,
      });

      await progRepo.saveWindow(result.window);
      await progRepo.saveProgress(result.progress);
      if (result.transactions.length > 0) {
        await progRepo.insertTransactions(result.transactions);
      }

      return result.pointsAwarded;
    },
    []
  );

  const revertActivityProgression = useCallback(
    async (
      key: AttributeKey,
      deletedPointsAwarded: number,
      deletedTimestamp: number,
      hasOtherValidActivitiesInWindow: boolean
    ) => {
      const db = dbRef.current ?? (await getDatabase());
      const progRepo = new ProgressionRepository(db);
      const [latestWindows, allProgress] = await Promise.all([
        progRepo.getLatestWindows(),
        progRepo.getAllProgress(),
      ]);

      const w = latestWindows[key];
      const p = allProgress.find((item) => item.attributeKey === key);
      if (!w || !p) return;

      const res = revertWindowOnActivityDelete({
        window: w,
        progress: p,
        now: Date.now(),
        deletedPointsAwarded,
        deletedTimestamp,
        hasOtherValidActivitiesInWindow,
      });

      await progRepo.saveWindow(res.window);
      await progRepo.saveProgress(res.progress);
      if (res.transaction) {
        await progRepo.insertTransactions([res.transaction]);
      }
    },
    []
  );

  const updateProfile = useCallback(
    async (data: { name: string; avatarColor: string; avatarImage?: string | null }) => {
      const db = dbRef.current ?? (await getDatabase());
      const userRepo = new UserRepository(db);
      const updated = await userRepo.updateProfile(data);
      setProfile(updated);
    },
    []
  );

  const updateAttributeConfig = useCallback(
    async (config: AttributeConfig) => {
      const normalizedConfig: AttributeConfig = {
        ...config,
        windowDurationHours: Math.max(1, Math.min(168, Math.round(config.windowDurationHours))),
        recoveryDurationHours: Math.max(0, Math.min(72, Math.round(config.recoveryDurationHours))),
      };

      const db = dbRef.current ?? (await getDatabase());
      const progRepo = new ProgressionRepository(db);
      const now = Date.now();

      await db.transaction(async () => {
        await progRepo.updateAttributeConfig(normalizedConfig);

        const latestWindows = await progRepo.getLatestWindows();
        const currentWin = latestWindows[normalizedConfig.key];
        if (!currentWin || currentWin.state === 'PAUSED') return;

        const nextDurationMs = normalizedConfig.windowDurationHours * HOUR_MS;
        const nextRecoveryMs = normalizedConfig.recoveryDurationHours * HOUR_MS;

        let updatedWin: ActivityWindow = {
          ...currentWin,
          updatedAt: now,
        };

        if (currentWin.state === 'ACTIVE' || currentWin.state === 'COMPLETED') {
          const nextExpiresAt = currentWin.openedAt + nextDurationMs;
          updatedWin = {
            ...updatedWin,
            expiresAt: nextExpiresAt,
            graceEndsAt: nextExpiresAt + GRACE_PERIOD_MS,
          };
        } else if (currentWin.state === 'RECOVERY') {
          const baseTime = currentWin.completedAt ?? currentWin.openedAt;
          const nextExpiresAt = currentWin.openedAt + nextDurationMs;
          if (nextRecoveryMs > 0) {
            updatedWin = {
              ...updatedWin,
              expiresAt: nextExpiresAt,
              graceEndsAt: nextExpiresAt + GRACE_PERIOD_MS,
              recoveryEndsAt: baseTime + nextRecoveryMs,
            };
          } else {
            updatedWin = {
              ...updatedWin,
              state: 'COMPLETED',
              expiresAt: nextExpiresAt,
              graceEndsAt: nextExpiresAt + GRACE_PERIOD_MS,
              recoveryEndsAt: null,
            };
          }
        }

        await progRepo.saveWindow(updatedWin);
      });

      await syncAndLoad();
    },
    [syncAndLoad]
  );

  const updateSettings = useCallback(
    async (next: UserSettings) => {
      const db = dbRef.current ?? (await getDatabase());
      const userRepo = new UserRepository(db);
      await userRepo.saveSettings(next);
      setSettings(next);
      void rescheduleWindowNotifications(windows, next.notifications);
    },
    [windows]
  );

  const togglePauseAttribute = useCallback(
    async (key: AttributeKey, reason = 'Pausa programada') => {
      const db = dbRef.current ?? (await getDatabase());
      const progRepo = new ProgressionRepository(db);
      const w = windows[key];
      const c = configs[key];
      if (!w || !c) return;
      const now = Date.now();
      const nextWin =
        w.state === 'PAUSED'
          ? resumeAttributeWindow(w, c, now)
          : pauseAttributeWindow(w, reason, now);
      await progRepo.saveWindow(nextWin);
      await syncAndLoad();
    },
    [configs, syncAndLoad, windows]
  );

  const saveWorkout = useCallback(
    async (input: Omit<Workout, 'id' | 'pointsAwarded'> & { id?: string }): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const isEdit = Boolean(input.id);
      const id = input.id ?? makeId('wk');

      let pointsAwarded = 0;
      await db.transaction(async () => {
        if (!isEdit) {
          pointsAwarded = await applyActivityProgression('strength', input.performedAt);
        } else {
          const existing = workouts.find((w) => w.id === id);
          pointsAwarded = existing?.pointsAwarded ?? 0;
        }
        await actRepo.saveWorkout({
          ...input,
          id,
          pointsAwarded,
          exercises: input.exercises.map((ex) => ({
            ...ex,
            workoutId: id,
          })),
        });
      });

      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, syncAndLoad, workouts]
  );

  const deleteWorkout = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allWorkouts, latestWindows] = await Promise.all([
          actRepo.listWorkouts(),
          progRepo.getLatestWindows(),
        ]);
        const target = allWorkouts.find((w) => w.id === id);
        const winStart = latestWindows.strength?.openedAt ?? 0;
        const hasOthers = allWorkouts.some((w) => w.id !== id && w.performedAt >= winStart);

        await actRepo.deleteWorkout(id);
        if (target) {
          await revertActivityProgression('strength', target.pointsAwarded, target.performedAt, hasOthers);
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const saveCardio = useCallback(
    async (input: Omit<CardioSession, 'id' | 'pointsAwarded'> & { id?: string }): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const isEdit = Boolean(input.id);
      const id = input.id ?? makeId('car');
      let pointsAwarded = 0;

      await db.transaction(async () => {
        if (!isEdit) {
          pointsAwarded = await applyActivityProgression('cardio', input.performedAt);
        } else {
          pointsAwarded = cardioSessions.find((c) => c.id === id)?.pointsAwarded ?? 0;
        }
        await actRepo.saveCardioSession({ ...input, id, pointsAwarded });
      });

      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, cardioSessions, syncAndLoad]
  );

  const deleteCardio = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allCardios, latestWindows] = await Promise.all([
          actRepo.listCardioSessions(),
          progRepo.getLatestWindows(),
        ]);
        const target = allCardios.find((c) => c.id === id);
        const winStart = latestWindows.cardio?.openedAt ?? 0;
        const hasOthers = allCardios.some((c) => c.id !== id && c.performedAt >= winStart);

        await actRepo.deleteCardioSession(id);
        if (target) {
          await revertActivityProgression('cardio', target.pointsAwarded, target.performedAt, hasOthers);
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const saveFocus = useCallback(
    async (input: Omit<FocusSession, 'id' | 'pointsAwarded'> & { id?: string }): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const isEdit = Boolean(input.id);
      const id = input.id ?? makeId('foc');
      let pointsAwarded = 0;

      await db.transaction(async () => {
        if (!isEdit && input.completed) {
          pointsAwarded = await applyActivityProgression('focus', input.endedAt);
        } else if (isEdit) {
          pointsAwarded = focusSessions.find((f) => f.id === id)?.pointsAwarded ?? 0;
        }
        await actRepo.saveFocusSession({ ...input, id, pointsAwarded });
      });

      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, focusSessions, syncAndLoad]
  );

  const deleteFocus = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allFocuses, latestWindows] = await Promise.all([
          actRepo.listFocusSessions(),
          progRepo.getLatestWindows(),
        ]);
        const target = allFocuses.find((f) => f.id === id);
        const winStart = latestWindows.focus?.openedAt ?? 0;
        const hasOthers = allFocuses.some(
          (f) => f.id !== id && f.completed && f.endedAt >= winStart
        );

        await actRepo.deleteFocusSession(id);
        if (target) {
          await revertActivityProgression('focus', target.pointsAwarded, target.endedAt, hasOthers);
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const saveMeal = useCallback(
    async (input: Omit<Meal, 'id' | 'pointsAwarded'> & { id?: string }): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const isEdit = Boolean(input.id);
      const id = input.id ?? makeId('meal');
      let pointsAwarded = 0;

      await db.transaction(async () => {
        if (!isEdit) {
          pointsAwarded = await applyActivityProgression('nutrition', input.recordedAt);
        } else {
          pointsAwarded = meals.find((m) => m.id === id)?.pointsAwarded ?? 0;
        }
        await actRepo.saveMeal({
          ...input,
          id,
          pointsAwarded,
          items: input.items.map((item) => ({ ...item, mealId: id })),
        });
      });

      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, meals, syncAndLoad]
  );

  const deleteMeal = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allMeals, allWaters, latestWindows] = await Promise.all([
          actRepo.listMeals(),
          actRepo.listWaterRecords(),
          progRepo.getLatestWindows(),
        ]);
        const target = allMeals.find((m) => m.id === id);
        const winStart = latestWindows.nutrition?.openedAt ?? 0;
        const hasOtherMeals = allMeals.some((m) => m.id !== id && m.recordedAt >= winStart);
        const hasOtherWater = allWaters.some((w) => w.recordedAt >= winStart);

        await actRepo.deleteMeal(id);
        if (target) {
          await revertActivityProgression(
            'nutrition',
            target.pointsAwarded,
            target.recordedAt,
            hasOtherMeals || hasOtherWater
          );
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const addWater = useCallback(
    async (amountMl: number, recordedAt = Date.now()): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);
      let pointsAwarded = 0;

      await db.transaction(async () => {
        const latestWindows = await progRepo.getLatestWindows();
        const state = latestWindows.nutrition?.state;
        // Água também conta como atividade válida se a janela ainda estiver aberta ou encerrada
        if (state === 'ACTIVE' || state === 'CLOSED') {
          pointsAwarded = await applyActivityProgression('nutrition', recordedAt, false);
        }
        await actRepo.saveWaterRecord({
          id: makeId('wat'),
          amountMl,
          pointsAwarded,
          recordedAt,
        });
      });
      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, syncAndLoad]
  );

  const deleteWater = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allWaters, allMeals, latestWindows] = await Promise.all([
          actRepo.listWaterRecords(),
          actRepo.listMeals(),
          progRepo.getLatestWindows(),
        ]);
        const target = allWaters.find((w) => w.id === id);
        const winStart = latestWindows.nutrition?.openedAt ?? 0;
        const hasOtherWaters = allWaters.some((w) => w.id !== id && w.recordedAt >= winStart);
        const hasOtherMeals = allMeals.some((m) => m.recordedAt >= winStart);

        await actRepo.deleteWaterRecord(id);
        if (target) {
          await revertActivityProgression(
            'nutrition',
            target.pointsAwarded ?? 0,
            target.recordedAt,
            hasOtherMeals || hasOtherWaters
          );
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const addWeight = useCallback(
    async (weightKg: number, recordedAt = Date.now()) => {
      const db = dbRef.current ?? (await getDatabase());
      await new ActivitiesRepository(db).saveWeightRecord({
        id: makeId('wgt'),
        weightKg,
        recordedAt,
      });
      await syncAndLoad();
    },
    [syncAndLoad]
  );

  const deleteWeight = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      await new ActivitiesRepository(db).deleteWeightRecord(id);
      await syncAndLoad();
    },
    [syncAndLoad]
  );

  const saveSleep = useCallback(
    async (input: Omit<SleepRecord, 'id' | 'pointsAwarded'> & { id?: string }): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const isEdit = Boolean(input.id);
      const id = input.id ?? makeId('slp');
      let pointsAwarded = 0;

      await db.transaction(async () => {
        if (!isEdit) {
          pointsAwarded = await applyActivityProgression('sleep', input.recordedAt);
        } else {
          pointsAwarded = sleepRecords.find((s) => s.id === id)?.pointsAwarded ?? 0;
        }
        await actRepo.saveSleepRecord({ ...input, id, pointsAwarded });
      });

      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, sleepRecords, syncAndLoad]
  );

  const deleteSleep = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allSleeps, latestWindows] = await Promise.all([
          actRepo.listSleepRecords(),
          progRepo.getLatestWindows(),
        ]);
        const target = allSleeps.find((s) => s.id === id);
        const winStart = latestWindows.sleep?.openedAt ?? 0;
        const hasOthers = allSleeps.some((s) => s.id !== id && s.recordedAt >= winStart);

        await actRepo.deleteSleepRecord(id);
        if (target) {
          await revertActivityProgression('sleep', target.pointsAwarded, target.recordedAt, hasOthers);
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const saveLeisure = useCallback(
    async (input: Omit<LeisureActivity, 'id' | 'pointsAwarded'> & { id?: string }): Promise<number> => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const isEdit = Boolean(input.id);
      const id = input.id ?? makeId('lei');
      let pointsAwarded = 0;

      await db.transaction(async () => {
        if (!isEdit) {
          pointsAwarded = await applyActivityProgression('leisure', input.performedAt);
        } else {
          pointsAwarded = leisureActivities.find((l) => l.id === id)?.pointsAwarded ?? 0;
        }
        await actRepo.saveLeisureActivity({ ...input, id, pointsAwarded });
      });

      await syncAndLoad();
      return pointsAwarded;
    },
    [applyActivityProgression, leisureActivities, syncAndLoad]
  );

  const deleteLeisure = useCallback(
    async (id: string) => {
      const db = dbRef.current ?? (await getDatabase());
      const actRepo = new ActivitiesRepository(db);
      const progRepo = new ProgressionRepository(db);

      await db.transaction(async () => {
        const [allLeisures, latestWindows] = await Promise.all([
          actRepo.listLeisureActivities(),
          progRepo.getLatestWindows(),
        ]);
        const target = allLeisures.find((l) => l.id === id);
        const winStart = latestWindows.leisure?.openedAt ?? 0;
        const hasOthers = allLeisures.some((l) => l.id !== id && l.performedAt >= winStart);

        await actRepo.deleteLeisureActivity(id);
        if (target) {
          await revertActivityProgression('leisure', target.pointsAwarded, target.performedAt, hasOthers);
        }
      });
      await syncAndLoad();
    },
    [revertActivityProgression, syncAndLoad]
  );

  const saveTemplate = useCallback(
    async (
      input: Omit<ActivityTemplate, 'id' | 'usageCount' | 'lastCompletedAt' | 'createdAt'>
    ): Promise<ActivityTemplate> => {
      const db = dbRef.current ?? (await getDatabase());
      const tpl: ActivityTemplate = {
        ...input,
        id: makeId('tpl'),
        usageCount: 0,
        lastCompletedAt: null,
        createdAt: Date.now(),
      };
      await new TemplatesRepository(db).save(tpl);
      await syncAndLoad();
      return tpl;
    },
    [syncAndLoad]
  );

  const deleteTemplate = useCallback(
    async (templateId: string) => {
      const db = dbRef.current ?? (await getDatabase());
      await new TemplatesRepository(db).delete(templateId);
      await syncAndLoad();
    },
    [syncAndLoad]
  );

  const completeTemplate = useCallback(
    async (templateId: string): Promise<number> => {
      const tpl = templates.find((t) => t.id === templateId);
      if (!tpl) return 0;

      const now = Date.now();
      const db = dbRef.current ?? (await getDatabase());
      const tplRepo = new TemplatesRepository(db);
      let points = 0;

      switch (tpl.attributeKey) {
        case 'strength': {
          const p = tpl.payload as unknown as Omit<Workout, 'id' | 'pointsAwarded' | 'performedAt'>;
          points = await saveWorkout({
            ...p,
            performedAt: now,
            exercises: (p.exercises ?? []).map((ex) => {
              const exId = makeId('ex');
              return {
                ...ex,
                id: exId,
                workoutId: '',
                sets: (ex.sets ?? []).map((s) => ({
                  ...s,
                  id: makeId('set'),
                  exerciseId: exId,
                })),
              };
            }),
          });
          break;
        }
        case 'cardio': {
          const p = tpl.payload as unknown as Omit<CardioSession, 'id' | 'pointsAwarded' | 'performedAt'>;
          points = await saveCardio({ ...p, performedAt: now });
          break;
        }
        case 'focus': {
          const p = tpl.payload as unknown as Omit<FocusSession, 'id' | 'pointsAwarded' | 'startedAt' | 'endedAt'>;
          const dur = p.durationMinutes || p.targetMinutes || 30;
          points = await saveFocus({
            ...p,
            durationMinutes: dur,
            completed: true,
            startedAt: now - dur * 60000,
            endedAt: now,
          });
          break;
        }
        case 'nutrition': {
          const p = tpl.payload as { kind?: 'water'; amountMl?: number } & Omit<Meal, 'id' | 'pointsAwarded' | 'recordedAt'>;
          if (p.kind === 'water' && p.amountMl) {
            points = await addWater(p.amountMl, now);
          } else {
            points = await saveMeal({
              type: p.type ?? 'Almoço',
              notes: p.notes ?? '',
              recordedAt: now,
              items: (p.items ?? []).map((it) => ({
                ...it,
                id: makeId('mi'),
                mealId: '',
              })),
            });
          }
          break;
        }
        case 'sleep': {
          const p = tpl.payload as {
            bedHour: number;
            bedMinute: number;
            wakeHour: number;
            wakeMinute: number;
            quality: SleepRecord['quality'];
            notes: string;
          };
          const d = new Date(now);
          const wakeDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), p.wakeHour, p.wakeMinute, 0, 0);
          const bedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), p.bedHour, p.bedMinute, 0, 0);
          if (bedDate.getTime() >= wakeDate.getTime()) bedDate.setDate(bedDate.getDate() - 1);
          const durationMinutes = Math.max(1, Math.round((wakeDate.getTime() - bedDate.getTime()) / 60000));
          points = await saveSleep({
            bedtimeAt: bedDate.getTime(),
            wakeAt: wakeDate.getTime(),
            durationMinutes,
            quality: p.quality ?? 4,
            notes: p.notes ?? '',
            recordedAt: now,
          });
          break;
        }
        case 'leisure': {
          const p = tpl.payload as unknown as Omit<LeisureActivity, 'id' | 'pointsAwarded' | 'performedAt'>;
          points = await saveLeisure({ ...p, performedAt: now });
          break;
        }
      }

      await tplRepo.markCompleted(tpl.id, now);
      await syncAndLoad();
      return points;
    },
    [addWater, saveCardio, saveFocus, saveLeisure, saveMeal, saveSleep, saveWorkout, syncAndLoad, templates]
  );

  const exportBackup = useCallback(async (): Promise<string> => {
    const db = dbRef.current ?? (await getDatabase());
    const payload = await exportDatabaseToJson(db);
    return saveAndShareBackupFile(payload);
  }, []);

  const restoreBackup = useCallback(
    async (rawJson: string): Promise<void> => {
      const db = dbRef.current ?? (await getDatabase());
      const validated = validateBackupJson(rawJson);
      await restoreDatabaseFromBackup(db, validated);
      await syncAndLoad();
    },
    [syncAndLoad]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      loading,
      error,
      profile,
      settings,
      configs,
      progress,
      windows,
      transactions,
      workouts,
      cardioSessions,
      focusSessions,
      meals,
      waterRecords,
      weightRecords,
      sleepRecords,
      leisureActivities,
      unifiedActivities,
      templates,
      clockTamperWarning,
      dismissClockWarning: () => setClockTamperWarning(false),
      refreshAll: syncAndLoad,
      updateProfile,
      updateAttributeConfig,
      updateSettings,
      togglePauseAttribute,
      saveWorkout,
      deleteWorkout,
      saveCardio,
      deleteCardio,
      saveFocus,
      deleteFocus,
      saveMeal,
      deleteMeal,
      addWater,
      deleteWater,
      addWeight,
      deleteWeight,
      saveSleep,
      deleteSleep,
      saveLeisure,
      deleteLeisure,
      saveTemplate,
      completeTemplate,
      deleteTemplate,
      exportBackup,
      restoreBackup,
    }),
    [
      loading,
      error,
      profile,
      settings,
      configs,
      progress,
      windows,
      transactions,
      workouts,
      cardioSessions,
      focusSessions,
      meals,
      waterRecords,
      weightRecords,
      sleepRecords,
      leisureActivities,
      unifiedActivities,
      templates,
      clockTamperWarning,
      syncAndLoad,
      updateProfile,
      updateAttributeConfig,
      updateSettings,
      togglePauseAttribute,
      saveWorkout,
      deleteWorkout,
      saveCardio,
      deleteCardio,
      saveFocus,
      deleteFocus,
      saveMeal,
      deleteMeal,
      addWater,
      deleteWater,
      addWeight,
      deleteWeight,
      saveSleep,
      deleteSleep,
      saveLeisure,
      deleteLeisure,
      saveTemplate,
      completeTemplate,
      deleteTemplate,
      exportBackup,
      restoreBackup,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
