import { useState } from 'react';
import { Calendar, Clock, Gamepad2, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import { CircularProgress } from '../../shared/components/CircularProgress';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { TemplatesSection } from '../../shared/components/TemplatesSection';
import type { LeisureActivity, LeisureCategory } from '../../shared/types/domain';
import { formatDateTimeBr, formatDurationMinutes } from '../../shared/utils/date';

const LEISURE_CATEGORIES: LeisureCategory[] = [
  'Jogos',
  'Filmes',
  'Séries',
  'Leitura',
  'Passeios',
  'Social',
  'Hobbies',
  'Descanso',
];

export function LeisureScreen({ onBack }: { onBack: () => void }) {
  const { progress, leisureActivities, saveLeisure, deleteLeisure, saveTemplate } = useApp();
  const meta = ATTRIBUTE_META.leisure;
  const prog = progress.leisure;

  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LeisureActivity | null>(null);

  const [category, setCategory] = useState<LeisureCategory>('Jogos');
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!title.trim()) {
      setFormError('Informe o título da atividade.');
      return;
    }
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida.');
      return;
    }
    await saveLeisure({
      category,
      title: title.trim(),
      durationMinutes: Math.round(dur),
      notes: notes.trim(),
      performedAt: Date.now(),
    });
    setShowForm(false);
  };

  const handleSaveAsTemplate = async () => {
    if (!title.trim()) {
      setFormError('Informe o título da atividade.');
      return;
    }
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida.');
      return;
    }
    await saveTemplate({
      attributeKey: 'leisure',
      title: title.trim(),
      subtitle: `${category} • ${Math.round(dur)} min`,
      payload: {
        category,
        title: title.trim(),
        durationMinutes: Math.round(dur),
        notes: notes.trim(),
      },
    });
    setShowForm(false);
  };

  const percent = prog ? getLevelProgressPercent(prog.points, prog.currentLevel) : 0;

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Lazer"
        subtitle={prog ? `Nível ${prog.currentLevel}/4 • ${getLevelName(prog.currentLevel)}` : undefined}
        accentColor={meta.color}
        onBack={onBack}
        helpKey="leisure"
        rightAction={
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
            Registrar Lazer
          </button>
        }
      />

      {prog && (
        <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div>
            <p className="text-xs text-zinc-400">Equilíbrio pessoal</p>
            <p className="mt-0.5 text-lg font-bold text-white">
              {leisureActivities.length} atividade(s) registrada(s)
            </p>
          </div>
          <CircularProgress percent={percent} color={meta.color} trackColor={meta.trackColor} size={52}>
            <Gamepad2 size={18} color={meta.color} />
          </CircularProgress>
        </div>
      )}

      <TemplatesSection attributeKey="leisure" accentColor={meta.color} />

      <h2 className="mb-2.5 text-sm font-medium text-zinc-400">Histórico de Lazer</h2>
      {leisureActivities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
          <p className="text-sm font-medium text-zinc-300">Nenhuma atividade registrada</p>
          <p className="mt-1 text-xs text-zinc-500">
            Jogos, filmes, leitura, passeios ou momentos sociais equilibram sua rotina.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {leisureActivities.map((l) => (
            <div key={l.id} className="rounded-2xl border border-[#24242D] bg-[#131318] p-3.5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">{l.title}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{l.category}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(l)}
                  aria-label="Excluir atividade de lazer"
                  className="rounded-lg p-1.5 text-zinc-500 active:text-rose-400"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDateTimeBr(l.performedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  {formatDurationMinutes(l.durationMinutes)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Registrar Lazer</h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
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
                <label className="block text-xs font-medium text-zinc-400">Categoria</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {LEISURE_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={`rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                        category === c
                          ? 'bg-fuchsia-400 text-[#0A0A0D]'
                          : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Atividade</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Jogar videogame, Cinema, Leitura..."
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Duração (min)</label>
                <input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="w-full rounded-xl bg-fuchsia-400 py-3.5 text-sm font-bold text-[#0A0A0D]"
                >
                  Salvar Lazer
                </button>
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
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir atividade de lazer?"
        description="Esta ação remove o registro do histórico."
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteLeisure(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
