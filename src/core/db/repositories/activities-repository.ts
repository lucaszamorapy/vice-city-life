import type {
  CardioModality,
  CardioSession,
  FocusCategory,
  FocusSession,
  LeisureActivity,
  LeisureCategory,
  Meal,
  MealItem,
  MealType,
  MuscleGroup,
  PerceivedIntensity,
  SleepQuality,
  SleepRecord,
  UnifiedActivityItem,
  WaterRecord,
  WeightRecord,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from '../../../shared/types/domain';
import type { SqlAdapter } from '../sqlite-adapter';

export class ActivitiesRepository {
  private db: SqlAdapter;

  constructor(db: SqlAdapter) {
    this.db = db;
  }

  // ==================== WORKOUTS ====================

  async listWorkouts(): Promise<Workout[]> {
    const wRows = await this.db.query<{
      id: string;
      name: string;
      muscle_groups_json: string;
      duration_minutes: number;
      notes: string;
      points_awarded: number;
      performed_at: number;
    }>(`SELECT * FROM workouts ORDER BY performed_at DESC`);

    const exRows = await this.db.query<{
      id: string;
      workout_id: string;
      name: string;
      muscle_group: string;
      sort_order: number;
    }>(`SELECT * FROM workout_exercises ORDER BY sort_order ASC`);

    const setRows = await this.db.query<{
      id: string;
      exercise_id: string;
      set_number: number;
      reps: number;
      weight_kg: number;
    }>(`SELECT * FROM workout_sets ORDER BY set_number ASC`);

    const setsByEx = new Map<string, WorkoutSet[]>();
    for (const s of setRows) {
      const list = setsByEx.get(s.exercise_id) ?? [];
      list.push({
        id: s.id,
        exerciseId: s.exercise_id,
        setNumber: Number(s.set_number),
        reps: Number(s.reps),
        weightKg: Number(s.weight_kg),
      });
      setsByEx.set(s.exercise_id, list);
    }

    const exByWorkout = new Map<string, WorkoutExercise[]>();
    for (const e of exRows) {
      const list = exByWorkout.get(e.workout_id) ?? [];
      list.push({
        id: e.id,
        workoutId: e.workout_id,
        name: e.name,
        muscleGroup: e.muscle_group as MuscleGroup,
        sets: setsByEx.get(e.id) ?? [],
      });
      exByWorkout.set(e.workout_id, list);
    }

    return wRows.map((w) => ({
      id: w.id,
      name: w.name,
      muscleGroups: JSON.parse(w.muscle_groups_json || '[]') as MuscleGroup[],
      durationMinutes: Number(w.duration_minutes),
      notes: w.notes,
      pointsAwarded: Number(w.points_awarded),
      performedAt: Number(w.performed_at),
      exercises: exByWorkout.get(w.id) ?? [],
    }));
  }

  async saveWorkout(workout: Workout): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO workouts (id, name, muscle_groups_json, duration_minutes, notes, points_awarded, performed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           muscle_groups_json = excluded.muscle_groups_json,
           duration_minutes = excluded.duration_minutes,
           notes = excluded.notes,
           points_awarded = excluded.points_awarded,
           performed_at = excluded.performed_at`,
        [
          workout.id,
          workout.name,
          JSON.stringify(workout.muscleGroups),
          workout.durationMinutes,
          workout.notes,
          workout.pointsAwarded,
          workout.performedAt,
        ]
      );

      // Remove exercícios antigos para regravar na edição
      await this.db.run(`DELETE FROM workout_exercises WHERE workout_id = ?`, [workout.id]);

      for (let i = 0; i < workout.exercises.length; i++) {
        const ex = workout.exercises[i];
        await this.db.run(
          `INSERT INTO workout_exercises (id, workout_id, name, muscle_group, sort_order)
           VALUES (?, ?, ?, ?, ?)`,
          [ex.id, workout.id, ex.name, ex.muscleGroup, i]
        );
        for (const s of ex.sets) {
          await this.db.run(
            `INSERT INTO workout_sets (id, exercise_id, set_number, reps, weight_kg)
             VALUES (?, ?, ?, ?, ?)`,
            [s.id, ex.id, s.setNumber, s.reps, s.weightKg]
          );
        }
      }
    });
  }

  async deleteWorkout(id: string): Promise<void> {
    await this.db.run(`DELETE FROM workouts WHERE id = ?`, [id]);
  }

  // ==================== CARDIO ====================

  async listCardioSessions(): Promise<CardioSession[]> {
    const rows = await this.db.query<{
      id: string;
      modality: string;
      duration_minutes: number;
      distance_km: number | null;
      intensity: string;
      notes: string;
      points_awarded: number;
      performed_at: number;
    }>(`SELECT * FROM cardio_sessions ORDER BY performed_at DESC`);

    return rows.map((r) => ({
      id: r.id,
      modality: r.modality as CardioModality,
      durationMinutes: Number(r.duration_minutes),
      distanceKm: r.distance_km !== null ? Number(r.distance_km) : null,
      intensity: r.intensity as PerceivedIntensity,
      notes: r.notes,
      pointsAwarded: Number(r.points_awarded),
      performedAt: Number(r.performed_at),
    }));
  }

  async saveCardioSession(session: CardioSession): Promise<void> {
    await this.db.run(
      `INSERT INTO cardio_sessions (id, modality, duration_minutes, distance_km, intensity, notes, points_awarded, performed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         modality = excluded.modality,
         duration_minutes = excluded.duration_minutes,
         distance_km = excluded.distance_km,
         intensity = excluded.intensity,
         notes = excluded.notes,
         points_awarded = excluded.points_awarded,
         performed_at = excluded.performed_at`,
      [
        session.id,
        session.modality,
        session.durationMinutes,
        session.distanceKm,
        session.intensity,
        session.notes,
        session.pointsAwarded,
        session.performedAt,
      ]
    );
  }

  async deleteCardioSession(id: string): Promise<void> {
    await this.db.run(`DELETE FROM cardio_sessions WHERE id = ?`, [id]);
  }

  // ==================== FOCUS ====================

  async listFocusSessions(): Promise<FocusSession[]> {
    const rows = await this.db.query<{
      id: string;
      title: string;
      category: string;
      target_minutes: number;
      duration_minutes: number;
      completed: number;
      notes: string;
      points_awarded: number;
      started_at: number;
      ended_at: number;
    }>(`SELECT * FROM focus_sessions ORDER BY ended_at DESC`);

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category as FocusCategory,
      targetMinutes: Number(r.target_minutes),
      durationMinutes: Number(r.duration_minutes),
      completed: Number(r.completed) === 1,
      notes: r.notes,
      pointsAwarded: Number(r.points_awarded),
      startedAt: Number(r.started_at),
      endedAt: Number(r.ended_at),
    }));
  }

  async saveFocusSession(session: FocusSession): Promise<void> {
    await this.db.run(
      `INSERT INTO focus_sessions (id, title, category, target_minutes, duration_minutes, completed, notes, points_awarded, started_at, ended_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         category = excluded.category,
         target_minutes = excluded.target_minutes,
         duration_minutes = excluded.duration_minutes,
         completed = excluded.completed,
         notes = excluded.notes,
         points_awarded = excluded.points_awarded,
         started_at = excluded.started_at,
         ended_at = excluded.ended_at`,
      [
        session.id,
        session.title,
        session.category,
        session.targetMinutes,
        session.durationMinutes,
        session.completed ? 1 : 0,
        session.notes,
        session.pointsAwarded,
        session.startedAt,
        session.endedAt,
      ]
    );
  }

  async deleteFocusSession(id: string): Promise<void> {
    await this.db.run(`DELETE FROM focus_sessions WHERE id = ?`, [id]);
  }

  // ==================== NUTRITION (MEALS, WATER, WEIGHT) ====================

  async listMeals(): Promise<Meal[]> {
    const mRows = await this.db.query<{
      id: string;
      type: string;
      notes: string;
      points_awarded: number;
      recorded_at: number;
    }>(`SELECT * FROM meals ORDER BY recorded_at DESC`);

    const iRows = await this.db.query<{
      id: string;
      meal_id: string;
      name: string;
      calories: number | null;
      protein_g: number | null;
      carbs_g: number | null;
      fat_g: number | null;
    }>(`SELECT * FROM meal_items`);

    const itemsByMeal = new Map<string, MealItem[]>();
    for (const item of iRows) {
      const list = itemsByMeal.get(item.meal_id) ?? [];
      list.push({
        id: item.id,
        mealId: item.meal_id,
        name: item.name,
        calories: item.calories !== null ? Number(item.calories) : null,
        proteinG: item.protein_g !== null ? Number(item.protein_g) : null,
        carbsG: item.carbs_g !== null ? Number(item.carbs_g) : null,
        fatG: item.fat_g !== null ? Number(item.fat_g) : null,
      });
      itemsByMeal.set(item.meal_id, list);
    }

    return mRows.map((m) => ({
      id: m.id,
      type: m.type as MealType,
      notes: m.notes,
      pointsAwarded: Number(m.points_awarded),
      recordedAt: Number(m.recorded_at),
      items: itemsByMeal.get(m.id) ?? [],
    }));
  }

  async saveMeal(meal: Meal): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO meals (id, type, notes, points_awarded, recorded_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           type = excluded.type,
           notes = excluded.notes,
           points_awarded = excluded.points_awarded,
           recorded_at = excluded.recorded_at`,
        [meal.id, meal.type, meal.notes, meal.pointsAwarded, meal.recordedAt]
      );
      await this.db.run(`DELETE FROM meal_items WHERE meal_id = ?`, [meal.id]);
      for (const item of meal.items) {
        await this.db.run(
          `INSERT INTO meal_items (id, meal_id, name, calories, protein_g, carbs_g, fat_g)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [item.id, meal.id, item.name, item.calories, item.proteinG, item.carbsG, item.fatG]
        );
      }
    });
  }

  async deleteMeal(id: string): Promise<void> {
    await this.db.run(`DELETE FROM meals WHERE id = ?`, [id]);
  }

  async listWaterRecords(): Promise<WaterRecord[]> {
    const rows = await this.db.query<{
      id: string;
      amount_ml: number;
      points_awarded?: number | null;
      recorded_at: number;
    }>(`SELECT * FROM water_records ORDER BY recorded_at DESC`);
    return rows.map((r) => ({
      id: r.id,
      amountMl: Number(r.amount_ml),
      pointsAwarded: r.points_awarded !== undefined && r.points_awarded !== null ? Number(r.points_awarded) : 0,
      recordedAt: Number(r.recorded_at),
    }));
  }

  async saveWaterRecord(record: WaterRecord): Promise<void> {
    await this.db.run(
      `INSERT INTO water_records (id, amount_ml, points_awarded, recorded_at) VALUES (?, ?, ?, ?)`,
      [record.id, record.amountMl, record.pointsAwarded ?? 0, record.recordedAt]
    );
  }

  async deleteWaterRecord(id: string): Promise<void> {
    await this.db.run(`DELETE FROM water_records WHERE id = ?`, [id]);
  }

  async listWeightRecords(): Promise<WeightRecord[]> {
    const rows = await this.db.query<{
      id: string;
      weight_kg: number;
      recorded_at: number;
    }>(`SELECT * FROM weight_records ORDER BY recorded_at DESC`);
    return rows.map((r) => ({
      id: r.id,
      weightKg: Number(r.weight_kg),
      recordedAt: Number(r.recorded_at),
    }));
  }

  async saveWeightRecord(record: WeightRecord): Promise<void> {
    await this.db.run(
      `INSERT INTO weight_records (id, weight_kg, recorded_at) VALUES (?, ?, ?)`,
      [record.id, record.weightKg, record.recordedAt]
    );
  }

  async deleteWeightRecord(id: string): Promise<void> {
    await this.db.run(`DELETE FROM weight_records WHERE id = ?`, [id]);
  }

  // ==================== SLEEP ====================

  async listSleepRecords(): Promise<SleepRecord[]> {
    const rows = await this.db.query<{
      id: string;
      bedtime_at: number;
      wake_at: number;
      duration_minutes: number;
      quality: number;
      notes: string;
      points_awarded: number;
      recorded_at: number;
    }>(`SELECT * FROM sleep_records ORDER BY recorded_at DESC`);
    return rows.map((r) => ({
      id: r.id,
      bedtimeAt: Number(r.bedtime_at),
      wakeAt: Number(r.wake_at),
      durationMinutes: Number(r.duration_minutes),
      quality: Number(r.quality) as SleepQuality,
      notes: r.notes,
      pointsAwarded: Number(r.points_awarded),
      recordedAt: Number(r.recorded_at),
    }));
  }

  async saveSleepRecord(record: SleepRecord): Promise<void> {
    await this.db.run(
      `INSERT INTO sleep_records (id, bedtime_at, wake_at, duration_minutes, quality, notes, points_awarded, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         bedtime_at = excluded.bedtime_at,
         wake_at = excluded.wake_at,
         duration_minutes = excluded.duration_minutes,
         quality = excluded.quality,
         notes = excluded.notes,
         points_awarded = excluded.points_awarded,
         recorded_at = excluded.recorded_at`,
      [
        record.id,
        record.bedtimeAt,
        record.wakeAt,
        record.durationMinutes,
        record.quality,
        record.notes,
        record.pointsAwarded,
        record.recordedAt,
      ]
    );
  }

  async deleteSleepRecord(id: string): Promise<void> {
    await this.db.run(`DELETE FROM sleep_records WHERE id = ?`, [id]);
  }

  // ==================== LEISURE ====================

  async listLeisureActivities(): Promise<LeisureActivity[]> {
    const rows = await this.db.query<{
      id: string;
      category: string;
      title: string;
      duration_minutes: number;
      notes: string;
      points_awarded: number;
      performed_at: number;
    }>(`SELECT * FROM leisure_activities ORDER BY performed_at DESC`);
    return rows.map((r) => ({
      id: r.id,
      category: r.category as LeisureCategory,
      title: r.title,
      durationMinutes: Number(r.duration_minutes),
      notes: r.notes,
      pointsAwarded: Number(r.points_awarded),
      performedAt: Number(r.performed_at),
    }));
  }

  async saveLeisureActivity(activity: LeisureActivity): Promise<void> {
    await this.db.run(
      `INSERT INTO leisure_activities (id, category, title, duration_minutes, notes, points_awarded, performed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         category = excluded.category,
         title = excluded.title,
         duration_minutes = excluded.duration_minutes,
         notes = excluded.notes,
         points_awarded = excluded.points_awarded,
         performed_at = excluded.performed_at`,
      [
        activity.id,
        activity.category,
        activity.title,
        activity.durationMinutes,
        activity.notes,
        activity.pointsAwarded,
        activity.performedAt,
      ]
    );
  }

  async deleteLeisureActivity(id: string): Promise<void> {
    await this.db.run(`DELETE FROM leisure_activities WHERE id = ?`, [id]);
  }

  // ==================== UNIFIED HISTORY ====================

  async listUnifiedActivities(): Promise<UnifiedActivityItem[]> {
    const [workouts, cardios, focuses, meals, waters, sleeps, leisures] = await Promise.all([
      this.listWorkouts(),
      this.listCardioSessions(),
      this.listFocusSessions(),
      this.listMeals(),
      this.listWaterRecords(),
      this.listSleepRecords(),
      this.listLeisureActivities(),
    ]);

    const items: UnifiedActivityItem[] = [
      ...workouts.map((w) => ({
        id: w.id,
        attributeKey: 'strength' as const,
        title: w.name,
        subtitle: `${w.muscleGroups.join(', ')} • ${w.exercises.length} exercício(s)`,
        durationMinutes: w.durationMinutes,
        pointsAwarded: w.pointsAwarded,
        timestamp: w.performedAt,
      })),
      ...cardios.map((c) => ({
        id: c.id,
        attributeKey: 'cardio' as const,
        title: c.modality,
        subtitle: `${c.intensity}${c.distanceKm ? ` • ${c.distanceKm} km` : ''}`,
        durationMinutes: c.durationMinutes,
        pointsAwarded: c.pointsAwarded,
        timestamp: c.performedAt,
      })),
      ...focuses.map((f) => ({
        id: f.id,
        attributeKey: 'focus' as const,
        title: f.title,
        subtitle: f.category,
        durationMinutes: f.durationMinutes,
        pointsAwarded: f.pointsAwarded,
        timestamp: f.endedAt,
      })),
      ...meals.map((m) => ({
        id: m.id,
        attributeKey: 'nutrition' as const,
        title: m.type,
        subtitle: m.items.map((i) => i.name).join(', ') || 'Refeição registrada',
        durationMinutes: null,
        pointsAwarded: m.pointsAwarded,
        timestamp: m.recordedAt,
      })),
      ...waters.map((w) => ({
        id: w.id,
        attributeKey: 'nutrition' as const,
        title: `Água (${w.amountMl} ml)`,
        subtitle: 'Hidratação',
        durationMinutes: null,
        pointsAwarded: w.pointsAwarded ?? 0,
        timestamp: w.recordedAt,
      })),
      ...sleeps.map((s) => ({
        id: s.id,
        attributeKey: 'sleep' as const,
        title: `Sono (${Math.floor(s.durationMinutes / 60)}h ${s.durationMinutes % 60}m)`,
        subtitle: `Qualidade ${s.quality}/5`,
        durationMinutes: s.durationMinutes,
        pointsAwarded: s.pointsAwarded,
        timestamp: s.recordedAt,
      })),
      ...leisures.map((l) => ({
        id: l.id,
        attributeKey: 'leisure' as const,
        title: l.title,
        subtitle: l.category,
        durationMinutes: l.durationMinutes,
        pointsAwarded: l.pointsAwarded,
        timestamp: l.performedAt,
      })),
    ];

    return items.sort((a, b) => b.timestamp - a.timestamp);
  }
}
