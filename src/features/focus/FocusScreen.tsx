import { useEffect, useState } from 'react';
import { Calendar, Clock, Eye, Play, Plus, Square, Trash2, X } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import { CircularProgress } from '../../shared/components/CircularProgress';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { TemplatesSection } from '../../shared/components/TemplatesSection';
import type { FocusCategory, FocusSession } from '../../shared/types/domain';
import { formatDateTimeBr, formatDurationMinutes, isSameDay } from '../../shared/utils/date';

const FOCUS_CATEGORIES: FocusCategory[] = ['Estudos', 'Trabalho', 'Leitura', 'Projeto', 'Outro'];
const ACTIVE_TIMER_KEY = 'vcl_active_focus_timer';

interface ActiveTimerState {
  title: string;
  category: FocusCategory;
  targetMinutes: number;
  startedAt: number;
}

export function FocusScreen({ onBack }: { onBack: () => void }) {
  const { progress, configs, focusSessions, saveFocus, deleteFocus, saveTemplate } = useApp();
  const meta = ATTRIBUTE_META.focus;
  const prog = progress.focus;
  const dailyGoal = configs.focus?.dailyFocusGoalMinutes ?? 60;

  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_TIMER_KEY);
      return raw ? (JSON.parse(raw) as ActiveTimerState) : null;
    } catch {
      return null;
    }
  });
  const [elapsedSec, setElapsedSec] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FocusSession | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FocusCategory>('Estudos');
  const [targetMinutes, setTargetMinutes] = useState('30');
  const [manualDuration, setManualDuration] = useState('30');
  const [notes, setNotes] = useState('');
  const [mode, setMode] = useState<'timer' | 'manual'>('timer');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeTimer) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - activeTimer.startedAt) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const now = Date.now();
  const todayMinutes = focusSessions
    .filter((f) => isSameDay(f.endedAt, now))
    .reduce((acc, f) => acc + f.durationMinutes, 0);
  const goalPercent = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoal)) * 100));

  const startTimer = () => {
    if (!title.trim()) {
      setFormError('Informe o assunto ou tarefa da sessão.');
      return;
    }
    const target = Math.max(1, Number(targetMinutes) || 25);
    const next: ActiveTimerState = {
      title: title.trim(),
      category,
      targetMinutes: target,
      startedAt: Date.now(),
    };
    localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify(next));
    setActiveTimer(next);
    setShowForm(false);
  };

  const finishTimer = async () => {
    if (!activeTimer) return;
    const endedAt = Date.now();
    const elapsedSeconds = Math.max(0, Math.floor((endedAt - activeTimer.startedAt) / 1000));
    const durationMin = Math.floor(elapsedSeconds / 60);
    const isValidCompleted = durationMin >= 1;

    await saveFocus({
      title: activeTimer.title,
      category: activeTimer.category,
      targetMinutes: activeTimer.targetMinutes,
      durationMinutes: durationMin,
      completed: isValidCompleted,
      notes: isValidCompleted ? '' : `Sessão encerrada com ${elapsedSeconds}s (mínimo 1 min para concluir)`,
      startedAt: activeTimer.startedAt,
      endedAt,
    });
    localStorage.removeItem(ACTIVE_TIMER_KEY);
    setActiveTimer(null);
  };

  const saveManual = async () => {
    if (!title.trim()) {
      setFormError('Informe o título da sessão.');
      return;
    }
    const dur = Number(manualDuration);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida.');
      return;
    }
    const endedAt = Date.now();
    await saveFocus({
      title: title.trim(),
      category,
      targetMinutes: Math.max(1, Number(targetMinutes) || Math.round(dur)),
      durationMinutes: Math.round(dur),
      completed: true,
      notes: notes.trim(),
      startedAt: endedAt - Math.round(dur) * 60000,
      endedAt,
    });
    setShowForm(false);
  };

  const handleSaveAsTemplate = async () => {
    if (!title.trim()) {
      setFormError('Informe o título da sessão.');
      return;
    }
    const dur = Math.max(1, Number(mode === 'manual' ? manualDuration : targetMinutes) || 30);
    await saveTemplate({
      attributeKey: 'focus',
      title: title.trim(),
      subtitle: `${category} • ${dur} min`,
      payload: {
        title: title.trim(),
        category,
        targetMinutes: dur,
        durationMinutes: dur,
        notes: notes.trim(),
      },
    });
    setShowForm(false);
  };

  const percent = prog ? getLevelProgressPercent(prog.points, prog.currentLevel) : 0;
  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Foco"
        subtitle={prog ? `Nível ${prog.currentLevel}/4 • ${getLevelName(prog.currentLevel)}` : undefined}
        accentColor={meta.color}
        onBack={onBack}
        helpKey="focus"
        rightAction={
          !activeTimer && (
            <button
              type="button"
              onClick={() => {
                setTitle('');
                setNotes('');
                setFormError(null);
                setShowForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0A0A0D]"
              style={{ backgroundColor: meta.color }}
            >
              <Plus size={15} />
              Nova Sessão
            </button>
          )
        }
      />

      {/* Timer em andamento */}
      {activeTimer && (
        <div className="mb-4 rounded-2xl border border-purple-500/35 bg-purple-950/25 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-purple-300">Sessão em andamento • {activeTimer.category}</p>
              <h3 className="mt-0.5 text-base font-bold text-white">{activeTimer.title}</h3>
              <p className="text-xs text-zinc-400">Meta: {activeTimer.targetMinutes} min</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-bold text-white">
                {mm}:{ss}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={finishTimer}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-500 py-3 text-sm font-bold text-[#0A0A0D]"
          >
            <Square size={15} fill="currentColor" />
            Finalizar Sessão
          </button>
        </div>
      )}

      {/* Meta diária e progresso */}
      {prog && (
        <div className="mb-4 rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <p className="text-xs text-zinc-400">Meta diária de concentração</p>
              <p className="mt-0.5 text-lg font-bold text-white">
                {todayMinutes} / {dailyGoal} min
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#24242E]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${goalPercent}%`, backgroundColor: meta.color }}
                />
              </div>
            </div>
            <CircularProgress percent={percent} color={meta.color} trackColor={meta.trackColor} size={54}>
              <Eye size={18} color={meta.color} />
            </CircularProgress>
          </div>
        </div>
      )}

      <TemplatesSection attributeKey="focus" accentColor={meta.color} />

      <h2 className="mb-2.5 text-sm font-medium text-zinc-400">Histórico de Foco</h2>
      {focusSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
          <p className="text-sm font-medium text-zinc-300">Nenhuma sessão registrada</p>
          <p className="mt-1 text-xs text-zinc-500">
            Inicie um cronômetro de foco ou registre estudos e tarefas concluídas.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {focusSessions.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl border border-[#24242D] bg-[#131318] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-white">{f.title}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{f.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  {f.pointsAwarded > 0 && (
                    <span className="rounded-lg bg-purple-500/15 px-2 py-0.5 text-xs font-semibold text-purple-300">
                      +{f.pointsAwarded} pts
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(f)}
                    aria-label="Excluir sessão de foco"
                    className="rounded-lg p-1.5 text-zinc-500 active:text-rose-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDateTimeBr(f.endedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  {f.durationMinutes === 0 ? '< 1 min' : formatDurationMinutes(f.durationMinutes)}
                </span>
              </div>
              {f.notes && <p className="mt-1.5 text-xs text-zinc-400">{f.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Sessão de Foco</h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Fechar"
                className="rounded-xl bg-[#1D1D24] p-2 text-zinc-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#1B1B22] p-1">
              <button
                type="button"
                onClick={() => setMode('timer')}
                className={`rounded-lg py-2 text-xs font-semibold ${
                  mode === 'timer' ? 'bg-purple-500 text-[#0A0A0D]' : 'text-zinc-400'
                }`}
              >
                Iniciar Cronômetro
              </button>
              <button
                type="button"
                onClick={() => setMode('manual')}
                className={`rounded-lg py-2 text-xs font-semibold ${
                  mode === 'manual' ? 'bg-purple-500 text-[#0A0A0D]' : 'text-zinc-400'
                }`}
              >
                Registro Manual
              </button>
            </div>

            {formError && (
              <p className="mt-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {formError}
              </p>
            )}

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400">O que você vai focar?</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Estudar TypeScript, Ler capítulo 3..."
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Categoria</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {FOCUS_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                        category === c
                          ? 'bg-purple-400 text-[#0A0A0D]'
                          : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400">Meta (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={targetMinutes}
                    onChange={(e) => setTargetMinutes(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
                {mode === 'manual' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-400">Duração real (min)</label>
                    <input
                      type="number"
                      min={1}
                      value={manualDuration}
                      onChange={(e) => setManualDuration(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                )}
              </div>

              {mode === 'manual' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-400">Observações</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2 text-sm text-white"
                  />
                </div>
              )}

              {mode === 'timer' ? (
                <button
                  type="button"
                  onClick={startTimer}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-400 py-3.5 text-sm font-bold text-[#0A0A0D]"
                >
                  <Play size={16} fill="currentColor" />
                  Iniciar Sessão
                </button>
              ) : (
                <button
                  type="button"
                  onClick={saveManual}
                  className="w-full rounded-xl bg-purple-400 py-3.5 text-sm font-bold text-[#0A0A0D]"
                >
                  Salvar Sessão
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveAsTemplate}
                className="w-full rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-3 text-xs font-semibold text-zinc-200"
              >
                Salvar modelo (concluir depois)
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir sessão de foco?"
        description="Esta ação remove o registro do histórico permanentemente."
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteFocus(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
