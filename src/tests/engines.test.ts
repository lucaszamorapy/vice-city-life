import { describe, expect, it } from 'vitest';
import { DEFAULT_ATTRIBUTE_CONFIGS } from '../shared/constants/attributes';
import { DAY_MS, GRACE_PERIOD_MS, HOUR_MS, createControlledClock, detectClockTampering } from '../core/engines/clock';
import {
  applyPointsDelta,
  calculateLevelFromPoints,
  createInitialProgress,
  getLevelProgressPercent,
} from '../core/engines/progression-engine';
import {
  evaluateWindowState,
  getRecoveringMuscleGroups,
  openNewWindow,
  pauseAttributeWindow,
  registerValidActivity,
  resumeAttributeWindow,
  revertWindowOnActivityDelete,
} from '../core/engines/window-engine';
import { initializeDatabase } from '../core/db/database';
import { ActivitiesRepository } from '../core/db/repositories/activities-repository';
import { ProgressionRepository } from '../core/db/repositories/progression-repository';
import { TemplatesRepository } from '../core/db/repositories/templates-repository';
import { exportDatabaseToJson, restoreDatabaseFromBackup, validateBackupJson } from '../core/backup/backup-service';

const strengthConfig = DEFAULT_ATTRIBUTE_CONFIGS.find((c) => c.key === 'strength')!;
const focusConfig = DEFAULT_ATTRIBUTE_CONFIGS.find((c) => c.key === 'focus')!;

describe('Progression Engine', () => {
  it('calcula níveis corretamente e preserva nível conquistado ao perder pontos', () => {
    expect(calculateLevelFromPoints(0)).toBe(1);
    expect(calculateLevelFromPoints(99)).toBe(1);
    expect(calculateLevelFromPoints(100)).toBe(2);
    expect(calculateLevelFromPoints(250)).toBe(3);
    expect(calculateLevelFromPoints(300)).toBe(4);

    let prog = createInitialProgress('strength', 1000);
    // Sobe para nível 2 com 110 pontos (excedente preservado)
    prog = applyPointsDelta({
      progress: prog,
      delta: 110,
      reason: 'Subida',
      type: 'WINDOW_COMPLETE',
      windowId: 'w1',
      now: 2000,
      transactionId: 'tx1',
    }).updatedProgress;

    expect(prog.points).toBe(110);
    expect(prog.currentLevel).toBe(2);
    expect(prog.highestLevel).toBe(2);
    expect(getLevelProgressPercent(prog.points, prog.currentLevel)).toBe(10);

    // Perde 30 pontos -> cai para 80 pontos, mas nível 2 permanece!
    prog = applyPointsDelta({
      progress: prog,
      delta: -30,
      reason: 'Penalidade',
      type: 'PENALTY',
      windowId: 'w1',
      now: 3000,
      transactionId: 'tx2',
    }).updatedProgress;

    expect(prog.points).toBe(80);
    expect(prog.highestLevel).toBe(2);
    expect(prog.currentLevel).toBe(2);
  });
});

describe('Window Engine (Activity Windows com relógio controlado)', () => {
  it('executa ciclo completo: abertura -> conclusão -> +20 pts -> recuperação -> nova janela', () => {
    const clock = createControlledClock(Date.UTC(2026, 5, 1, 10, 0, 0));
    const win = openNewWindow('strength', strengthConfig, clock.now());
    const prog = createInitialProgress('strength', clock.now());

    expect(win.state).toBe('ACTIVE');
    expect(win.expiresAt - win.openedAt).toBe(72 * HOUR_MS);

    // Realiza treino válido
    clock.advanceBy(2 * HOUR_MS);
    const res1 = registerValidActivity({
      window: win,
      progress: prog,
      config: strengthConfig,
      now: clock.now(),
    });
    expect(res1.pointsAwarded).toBe(20);
    expect(res1.progress.points).toBe(20);
    expect(res1.window.state).toBe('RECOVERY');
    expect(res1.window.recoveryEndsAt).toBe(clock.now() + 24 * HOUR_MS);

    // Bônus adicional durante recuperação (+5 pts máx 1x por ciclo)
    clock.advanceBy(1 * HOUR_MS);
    const resBonus1 = registerValidActivity({
      window: res1.window,
      progress: res1.progress,
      config: strengthConfig,
      now: clock.now(),
    });
    expect(resBonus1.pointsAwarded).toBe(5);
    expect(resBonus1.progress.points).toBe(25);

    // Terceira atividade no mesmo ciclo não duplica bônus
    const resBonus2 = registerValidActivity({
      window: resBonus1.window,
      progress: resBonus1.progress,
      config: strengthConfig,
      now: clock.now(),
    });
    expect(resBonus2.pointsAwarded).toBe(0);
    expect(resBonus2.progress.points).toBe(25);

    // Avança até fim da recuperação -> abre nova janela ACTIVE
    clock.advanceBy(23 * HOUR_MS);
    const synced = evaluateWindowState({
      window: resBonus2.window,
      progress: resBonus2.progress,
      config: strengthConfig,
      now: clock.now(),
    });
    expect(synced.window.state).toBe('ACTIVE');
    expect(synced.window.cycleNumber).toBe(2);
  });

  it('aplica expiração, tolerância de 12h, penalidade de 15 pts/dia até teto de 30 pts e interrupção', () => {
    const clock = createControlledClock(Date.UTC(2026, 5, 1, 8, 0, 0));
    let win = openNewWindow('focus', focusConfig, clock.now());
    let prog = applyPointsDelta({
      progress: createInitialProgress('focus', clock.now()),
      delta: 60,
      reason: 'Base',
      type: 'WINDOW_COMPLETE',
      windowId: null,
      now: clock.now(),
      transactionId: 't0',
    }).updatedProgress;

    // Expira em 24h -> entra em CLOSED, mas dentro da tolerância de 12h não perde pontos
    clock.advanceBy(24 * HOUR_MS + 1000);
    let sync = evaluateWindowState({ window: win, progress: prog, config: focusConfig, now: clock.now() });
    win = sync.window;
    prog = sync.progress;
    expect(win.state).toBe('CLOSED');
    expect(prog.points).toBe(60);

    // Ainda dentro das 12h de tolerância
    clock.advanceBy(10 * HOUR_MS);
    sync = evaluateWindowState({ window: win, progress: prog, config: focusConfig, now: clock.now() });
    expect(sync.progress.points).toBe(60);

    // Passa a tolerância de 12h -> perde 15 pontos (dia 1)
    clock.advanceBy(3 * HOUR_MS);
    sync = evaluateWindowState({ window: win, progress: prog, config: focusConfig, now: clock.now() });
    win = sync.window;
    prog = sync.progress;
    expect(prog.points).toBe(45);
    expect(win.penaltyPointsApplied).toBe(15);

    // Reavaliar no mesmo dia não duplica penalidade
    sync = evaluateWindowState({ window: win, progress: prog, config: focusConfig, now: clock.now() });
    expect(sync.progress.points).toBe(45);

    // Passa mais 5 dias -> teto de 30 pontos por ciclo (não perde mais que 30)
    clock.advanceBy(5 * DAY_MS);
    sync = evaluateWindowState({ window: win, progress: prog, config: focusConfig, now: clock.now() });
    win = sync.window;
    prog = sync.progress;
    expect(prog.points).toBe(30);
    expect(win.penaltyPointsApplied).toBe(30);

    // Nova atividade válida interrompe perda e inicia novo ciclo (+20 pts)
    const recovered = registerValidActivity({
      window: win,
      progress: prog,
      config: focusConfig,
      now: clock.now(),
    });
    expect(recovered.pointsAwarded).toBe(20);
    expect(recovered.progress.points).toBe(50);
    expect(recovered.window.state).toBe('COMPLETED');
    expect(recovered.window.penaltyPointsApplied).toBe(0);
  });

  it('suspende contagem e penalidades durante pausa e retoma corretamente', () => {
    const clock = createControlledClock(Date.UTC(2026, 5, 1, 10, 0, 0));
    let win = openNewWindow('focus', focusConfig, clock.now());
    const prog = createInitialProgress('focus', clock.now());

    win = pauseAttributeWindow(win, 'Viagem', clock.now());
    expect(win.state).toBe('PAUSED');

    // Avança 10 dias pausado -> não expira e não perde pontos
    clock.advanceBy(10 * DAY_MS);
    const syncPaused = evaluateWindowState({ window: win, progress: prog, config: focusConfig, now: clock.now() });
    expect(syncPaused.window.state).toBe('PAUSED');
    expect(syncPaused.progress.points).toBe(0);

    // Retoma -> prazo deslocado pelos 10 dias de pausa
    const resumed = resumeAttributeWindow(win, focusConfig, clock.now());
    expect(resumed.state).toBe('ACTIVE');
    expect(resumed.expiresAt).toBe(clock.now() + 24 * HOUR_MS);
  });

  it('rastreia recuperação por grupo muscular no treino de força sem bloquear outros grupos', () => {
    const clock = createControlledClock(Date.UTC(2026, 5, 1, 18, 0, 0));
    const workouts = [
      {
        id: 'w1',
        name: 'Treino A',
        muscleGroups: ['Peito', 'Tríceps'] as const,
        durationMinutes: 50,
        notes: '',
        pointsAwarded: 20,
        performedAt: clock.now(),
        exercises: [],
      },
    ];
    clock.advanceBy(6 * HOUR_MS);
    const recovering = getRecoveringMuscleGroups(
      workouts.map((w) => ({ ...w, muscleGroups: [...w.muscleGroups] })),
      24,
      clock.now()
    );
    expect(recovering.map((r) => r.group)).toEqual(['Peito', 'Tríceps']);
  });

  it('detecta regressão manual do relógio do dispositivo', () => {
    expect(detectClockTampering(1_000_000, 1_500_000)).toBe(true);
    expect(detectClockTampering(1_500_000, 1_500_000)).toBe(false);
    expect(GRACE_PERIOD_MS).toBe(12 * HOUR_MS);
  });

  it('reverte pontos e reabre janela para ACTIVE ao excluir único registro do ciclo', () => {
    const clock = createControlledClock(Date.UTC(2026, 5, 1, 10, 0, 0));
    const win = openNewWindow('strength', strengthConfig, clock.now());
    const prog = createInitialProgress('strength', clock.now());

    clock.advanceBy(1 * HOUR_MS);
    const done = registerValidActivity({
      window: win,
      progress: prog,
      config: strengthConfig,
      now: clock.now(),
    });
    expect(done.window.state).toBe('RECOVERY');
    expect(done.progress.points).toBe(20);

    clock.advanceBy(10 * 60 * 1000);
    const reverted = revertWindowOnActivityDelete({
      window: done.window,
      progress: done.progress,
      now: clock.now(),
      deletedPointsAwarded: 20,
      deletedTimestamp: done.window.completedAt!,
      hasOtherValidActivitiesInWindow: false,
    });
    expect(reverted.window.state).toBe('ACTIVE');
    expect(reverted.window.completedAt).toBeNull();
    expect(reverted.progress.points).toBe(0);
  });
});

describe('SQLite Persistence & Backup/Restore', () => {
  it('inicializa migrations, persiste atividades e restaura backup JSON validado', async () => {
    const db = await initializeDatabase({ inMemory: true, now: 1_700_000_000_000 });
    const activitiesRepo = new ActivitiesRepository(db);
    const progRepo = new ProgressionRepository(db);

    await activitiesRepo.saveWorkout({
      id: 'wk_1',
      name: 'Push Day',
      muscleGroups: ['Peito', 'Ombros'],
      durationMinutes: 65,
      notes: 'Ótima carga',
      pointsAwarded: 20,
      performedAt: 1_700_000_100_000,
      exercises: [
        {
          id: 'ex_1',
          workoutId: 'wk_1',
          name: 'Supino Reto',
          muscleGroup: 'Peito',
          sets: [{ id: 's_1', exerciseId: 'ex_1', setNumber: 1, reps: 10, weightKg: 80 }],
        },
      ],
    });

    const workouts = await activitiesRepo.listWorkouts();
    expect(workouts).toHaveLength(1);
    expect(workouts[0].exercises[0].sets[0].weightKg).toBe(80);

    const backup = await exportDatabaseToJson(db, 1_700_000_200_000);
    const validated = validateBackupJson(JSON.stringify(backup));

    // Apaga treino e restaura do backup
    await activitiesRepo.deleteWorkout('wk_1');
    expect(await activitiesRepo.listWorkouts()).toHaveLength(0);

    await restoreDatabaseFromBackup(db, validated);
    const restoredWorkouts = await activitiesRepo.listWorkouts();
    expect(restoredWorkouts).toHaveLength(1);
    expect(restoredWorkouts[0].name).toBe('Push Day');

    const configs = await progRepo.getAllAttributeConfigs();
    expect(configs).toHaveLength(6);

    const tplRepo = new TemplatesRepository(db);
    await tplRepo.save({
      id: 'tpl_1',
      attributeKey: 'cardio',
      title: 'Corrida 5km',
      subtitle: '30 min • Moderada',
      payload: { modality: 'Corrida', durationMinutes: 30, distanceKm: 5, intensity: 'Moderada', notes: '' },
      usageCount: 0,
      lastCompletedAt: null,
      createdAt: 1_700_000_300_000,
    });
    await tplRepo.markCompleted('tpl_1', 1_700_000_400_000);
    const tpls = await tplRepo.listAll();
    expect(tpls).toHaveLength(1);
    expect(tpls[0].usageCount).toBe(1);

    await db.close();
  });
});
