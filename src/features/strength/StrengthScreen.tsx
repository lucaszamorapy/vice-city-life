import { useState } from 'react';
import { Calendar, Clock, Dumbbell, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { getRecoveringMuscleGroups } from '../../core/engines/window-engine';
import { formatRemainingTime } from '../../core/engines/clock';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import { CircularProgress } from '../../shared/components/CircularProgress';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { TemplatesSection } from '../../shared/components/TemplatesSection';
import type { MuscleGroup, Workout, WorkoutExercise } from '../../shared/types/domain';
import { formatDateTimeBr, formatDurationMinutes } from '../../shared/utils/date';

const MUSCLE_GROUPS: MuscleGroup[] = [
  'Peito',
  'Costas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Pernas',
  'Abdômen',
  'Glúteos',
  'Corpo Todo',
];

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function StrengthScreen({ onBack }: { onBack: () => void }) {
  const { progress, configs, workouts, saveWorkout, deleteWorkout, saveTemplate } = useApp();
  const meta = ATTRIBUTE_META.strength;
  const prog = progress.strength;
  const cfg = configs.strength;

  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Workout | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [selectedGroups, setSelectedGroups] = useState<MuscleGroup[]>(['Peito']);
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const weekCount = workouts.filter((w) => w.performedAt >= weekAgo).length;
  const recoveringGroups = getRecoveringMuscleGroups(
    workouts,
    cfg?.recoveryDurationHours ?? 24,
    now
  );

  const openCreateForm = () => {
    setEditingId(null);
    setName('');
    setSelectedGroups(['Peito']);
    setDurationMinutes('45');
    setNotes('');
    const exId = uid('ex');
    setExercises([
      {
        id: exId,
        workoutId: '',
        name: '',
        muscleGroup: 'Peito',
        sets: [{ id: uid('set'), exerciseId: exId, setNumber: 1, reps: 10, weightKg: 20 }],
      },
    ]);
    setFormError(null);
    setShowForm(true);
  };

  const openEditForm = (w: Workout) => {
    setEditingId(w.id);
    setName(w.name);
    setSelectedGroups(w.muscleGroups);
    setDurationMinutes(String(w.durationMinutes));
    setNotes(w.notes);
    setExercises(JSON.parse(JSON.stringify(w.exercises)) as WorkoutExercise[]);
    setFormError(null);
    setSelectedWorkout(null);
    setShowForm(true);
  };

  const toggleGroup = (g: MuscleGroup) => {
    setSelectedGroups((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g]
    );
  };

  const addExercise = () => {
    const exId = uid('ex');
    setExercises((prev) => [
      ...prev,
      {
        id: exId,
        workoutId: '',
        name: '',
        muscleGroup: selectedGroups[0] ?? 'Peito',
        sets: [{ id: uid('set'), exerciseId: exId, setNumber: 1, reps: 10, weightKg: 0 }],
      },
    ]);
  };

  const addSet = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: uid('set'),
              exerciseId: ex.id,
              setNumber: ex.sets.length + 1,
              reps: last?.reps ?? 10,
              weightKg: last?.weightKg ?? 0,
            },
          ],
        };
      })
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setFormError('Informe o nome do treino.');
      return;
    }
    if (selectedGroups.length === 0) {
      setFormError('Selecione pelo menos um grupo muscular.');
      return;
    }
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida em minutos.');
      return;
    }
    const validExercises = exercises.filter((e) => e.name.trim().length > 0);
    if (validExercises.length === 0) {
      setFormError('Adicione pelo menos um exercício com nome.');
      return;
    }

    await saveWorkout({
      id: editingId ?? undefined,
      name: name.trim(),
      muscleGroups: selectedGroups,
      durationMinutes: Math.round(dur),
      notes: notes.trim(),
      performedAt: editingId
        ? workouts.find((w) => w.id === editingId)?.performedAt ?? Date.now()
        : Date.now(),
      exercises: validExercises.map((ex) => ({
        ...ex,
        name: ex.name.trim(),
      })),
    });

    setShowForm(false);
  };

  const handleSaveAsTemplate = async () => {
    if (!name.trim()) {
      setFormError('Informe o nome do treino.');
      return;
    }
    if (selectedGroups.length === 0) {
      setFormError('Selecione pelo menos um grupo muscular.');
      return;
    }
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida em minutos.');
      return;
    }
    const validExercises = exercises.filter((e) => e.name.trim().length > 0);
    if (validExercises.length === 0) {
      setFormError('Adicione pelo menos um exercício com nome.');
      return;
    }

    await saveTemplate({
      attributeKey: 'strength',
      title: name.trim(),
      subtitle: `${selectedGroups.join(', ')} • ${Math.round(dur)} min`,
      payload: {
        name: name.trim(),
        muscleGroups: selectedGroups,
        durationMinutes: Math.round(dur),
        notes: notes.trim(),
        exercises: validExercises.map((ex) => ({
          ...ex,
          name: ex.name.trim(),
        })),
      },
    });
    setShowForm(false);
  };

  const percent = prog ? getLevelProgressPercent(prog.points, prog.currentLevel) : 0;

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Treino de Força"
        subtitle={prog ? `Nível ${prog.currentLevel}/4 • ${getLevelName(prog.currentLevel)}` : undefined}
        accentColor={meta.color}
        onBack={onBack}
        helpKey="strength"
        rightAction={
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0A0A0D]"
            style={{ backgroundColor: meta.color }}
          >
            <Plus size={15} />
            Registrar Treino
          </button>
        }
      />

      {/* Resumo do atributo */}
      {prog && (
        <div className="mb-4 rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="grid flex-1 grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#1B1B22] p-2.5">
                <p className="text-[11px] text-zinc-400">Pontos</p>
                <p className="mt-0.5 text-base font-bold text-white">{prog.points}</p>
              </div>
              <div className="rounded-xl bg-[#1B1B22] p-2.5">
                <p className="text-[11px] text-zinc-400">Total</p>
                <p className="mt-0.5 text-base font-bold text-white">{workouts.length}</p>
              </div>
              <div className="rounded-xl bg-[#1B1B22] p-2.5">
                <p className="text-[11px] text-zinc-400">Semana</p>
                <p className="mt-0.5 text-base font-bold text-white">{weekCount}</p>
              </div>
            </div>
            <CircularProgress
              percent={percent}
              color={meta.color}
              trackColor={meta.trackColor}
              size={54}
            >
              <Dumbbell size={18} color={meta.color} />
            </CircularProgress>
          </div>

          {recoveringGroups.length > 0 && (
            <div className="mt-3 rounded-xl bg-[#1B1B22] px-3 py-2 text-xs">
              <p className="font-medium text-zinc-300">Grupos em recuperação (outros grupos liberados):</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {recoveringGroups.map((r) => (
                  <span
                    key={r.group}
                    className="rounded-lg border border-pink-500/25 bg-pink-500/10 px-2 py-0.5 text-[11px] text-pink-300"
                  >
                    {r.group} • {formatRemainingTime(r.remainingMs)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Rotinas Salvas */}
      <TemplatesSection attributeKey="strength" accentColor={meta.color} />

      {/* Histórico */}
      <h2 className="mb-2.5 text-sm font-medium text-zinc-400">Histórico de Treinos</h2>
      {workouts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
          <p className="text-sm font-medium text-zinc-300">Nenhum treino registrado</p>
          <p className="mt-1 text-xs text-zinc-500">
            Toque em &quot;Registrar Treino&quot; para iniciar sua evolução em Força.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {workouts.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWorkout(w)}
              className="w-full rounded-2xl border border-[#24242D] bg-[#131318] p-3.5 text-left active:bg-[#191920]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-white">{w.name}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {w.muscleGroups.join(', ')} • {w.exercises.length} exercício(s)
                  </p>
                </div>
                {w.pointsAwarded > 0 && (
                  <span className="shrink-0 rounded-lg bg-pink-500/15 px-2 py-0.5 text-xs font-semibold text-pink-300">
                    +{w.pointsAwarded} pts
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex items-center gap-4 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDateTimeBr(w.performedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  {formatDurationMinutes(w.durationMinutes)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Modal de Detalhes */}
      {selectedWorkout && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedWorkout.name}</h3>
                <p className="text-xs text-zinc-400">
                  {formatDateTimeBr(selectedWorkout.performedAt)} •{' '}
                  {formatDurationMinutes(selectedWorkout.durationMinutes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWorkout(null)}
                aria-label="Fechar detalhes"
                className="rounded-xl bg-[#1D1D24] p-2 text-zinc-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {selectedWorkout.muscleGroups.map((g) => (
                <span
                  key={g}
                  className="rounded-lg bg-pink-500/15 px-2.5 py-1 text-xs font-medium text-pink-300"
                >
                  {g}
                </span>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              {selectedWorkout.exercises.map((ex) => (
                <div key={ex.id} className="rounded-xl bg-[#1B1B22] p-3">
                  <p className="text-sm font-semibold text-white">{ex.name}</p>
                  <p className="text-[11px] text-zinc-400">{ex.muscleGroup}</p>
                  <div className="mt-2 space-y-1">
                    {ex.sets.map((s) => (
                      <div key={s.id} className="flex justify-between text-xs text-zinc-300">
                        <span>Série {s.setNumber}</span>
                        <span>
                          {s.reps} reps × {s.weightKg} kg
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {selectedWorkout.notes && (
              <div className="mt-4 rounded-xl bg-[#1B1B22] p-3 text-xs text-zinc-300">
                <p className="font-semibold text-zinc-400">Observações</p>
                <p className="mt-1">{selectedWorkout.notes}</p>
              </div>
            )}

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => openEditForm(selectedWorkout)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-3 text-sm font-medium text-white"
              >
                <Edit3 size={15} />
                Editar
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedWorkout)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600/20 py-3 text-sm font-medium text-rose-400"
              >
                <Trash2 size={15} />
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Registro / Edição */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingId ? 'Editar Treino' : 'Registrar Treino'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Fechar formulário"
                className="rounded-xl bg-[#1D1D24] p-2 text-zinc-400"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <p className="mt-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {formError}
              </p>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400">Nome do treino</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Treino A — Peito e Tríceps"
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2.5 text-sm text-white outline-none focus:border-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Grupos musculares</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {MUSCLE_GROUPS.map((g) => {
                    const active = selectedGroups.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGroup(g)}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-pink-500 text-[#0A0A0D]'
                            : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Duração (minutos)</label>
                <input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2.5 text-sm text-white outline-none focus:border-pink-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-400">Exercícios</label>
                  <button
                    type="button"
                    onClick={addExercise}
                    className="text-xs font-semibold text-pink-400"
                  >
                    + Adicionar exercício
                  </button>
                </div>

                <div className="mt-2 space-y-3">
                  {exercises.map((ex, exIdx) => (
                    <div key={ex.id} className="rounded-xl border border-[#262630] bg-[#1B1B22] p-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={ex.name}
                          onChange={(e) =>
                            setExercises((prev) =>
                              prev.map((item, idx) =>
                                idx === exIdx ? { ...item, name: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Nome do exercício (ex: Supino reto)"
                          className="flex-1 rounded-lg border border-[#2E2E3A] bg-[#131318] px-3 py-2 text-xs text-white outline-none"
                        />
                        {exercises.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExercises((prev) => prev.filter((_, idx) => idx !== exIdx))
                            }
                            className="p-1.5 text-zinc-500"
                            aria-label="Remover exercício"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <div className="mt-2 space-y-1.5">
                        {ex.sets.map((s, sIdx) => (
                          <div key={s.id} className="grid grid-cols-3 items-center gap-2 text-xs">
                            <span className="text-zinc-400">Série {s.setNumber}</span>
                            <input
                              type="number"
                              min={1}
                              value={s.reps}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 0;
                                setExercises((prev) =>
                                  prev.map((item, idx) =>
                                    idx === exIdx
                                      ? {
                                          ...item,
                                          sets: item.sets.map((st, j) =>
                                            j === sIdx ? { ...st, reps: val } : st
                                          ),
                                        }
                                      : item
                                  )
                                );
                              }}
                              aria-label="Repetições"
                              placeholder="Reps"
                              className="rounded-lg border border-[#2E2E3A] bg-[#131318] px-2.5 py-1.5 text-white"
                            />
                            <input
                              type="number"
                              min={0}
                              step="0.5"
                              value={s.weightKg}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 0;
                                setExercises((prev) =>
                                  prev.map((item, idx) =>
                                    idx === exIdx
                                      ? {
                                          ...item,
                                          sets: item.sets.map((st, j) =>
                                            j === sIdx ? { ...st, weightKg: val } : st
                                          ),
                                        }
                                      : item
                                  )
                                );
                              }}
                              aria-label="Carga em kg"
                              placeholder="kg"
                              className="rounded-lg border border-[#2E2E3A] bg-[#131318] px-2.5 py-1.5 text-white"
                            />
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addSet(exIdx)}
                          className="mt-1 text-[11px] font-medium text-pink-400"
                        >
                          + Adicionar série
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Sensação, progressão de carga..."
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2 text-sm text-white outline-none focus:border-pink-400"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="w-full rounded-xl bg-pink-500 py-3.5 text-sm font-bold text-[#0A0A0D] active:bg-pink-400"
                >
                  {editingId ? 'Salvar Alterações' : 'Finalizar Treino'}
                </button>
                {!editingId && (
                  <button
                    type="button"
                    onClick={handleSaveAsTemplate}
                    className="w-full rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-3 text-xs font-semibold text-zinc-200"
                  >
                    Salvar modelo (concluir depois)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir treino?"
        description={`Deseja excluir "${deleteTarget?.name ?? ''}" do histórico? Os pontos obtidos neste treino serão removidos e, se não houver outro treino no ciclo atual, a janela voltará para Ativa.`}
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteWorkout(deleteTarget.id);
            setDeleteTarget(null);
            setSelectedWorkout(null);
          }
        }}
      />
    </div>
  );
}
