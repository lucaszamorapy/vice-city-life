import { useState } from 'react';
import { Calendar, Clock, Plus, Trash2, X, Zap } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import { CircularProgress } from '../../shared/components/CircularProgress';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { TemplatesSection } from '../../shared/components/TemplatesSection';
import type { CardioModality, CardioSession, PerceivedIntensity } from '../../shared/types/domain';
import { formatDateTimeBr, formatDurationMinutes } from '../../shared/utils/date';

const MODALITIES: CardioModality[] = ['Caminhada', 'Corrida', 'Bicicleta', 'Esteira', 'Outra'];
const INTENSITIES: PerceivedIntensity[] = ['Leve', 'Moderada', 'Intensa', 'Máxima'];

export function CardioScreen({ onBack }: { onBack: () => void }) {
  const { progress, cardioSessions, saveCardio, deleteCardio, saveTemplate } = useApp();
  const meta = ATTRIBUTE_META.cardio;
  const prog = progress.cardio;

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CardioSession | null>(null);

  const [modality, setModality] = useState<CardioModality>('Corrida');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [distanceKm, setDistanceKm] = useState('');
  const [intensity, setIntensity] = useState<PerceivedIntensity>('Moderada');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const totalMinutes = cardioSessions.reduce((acc, c) => acc + c.durationMinutes, 0);
  const totalKm = cardioSessions.reduce((acc, c) => acc + (c.distanceKm ?? 0), 0);

  const openCreate = () => {
    setEditingId(null);
    setModality('Corrida');
    setDurationMinutes('30');
    setDistanceKm('');
    setIntensity('Moderada');
    setNotes('');
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (c: CardioSession) => {
    setEditingId(c.id);
    setModality(c.modality);
    setDurationMinutes(String(c.durationMinutes));
    setDistanceKm(c.distanceKm !== null ? String(c.distanceKm) : '');
    setIntensity(c.intensity);
    setNotes(c.notes);
    setFormError(null);
    setShowForm(true);
  };

  const handleSave = async () => {
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida em minutos.');
      return;
    }
    const dist = distanceKm.trim() ? Number(distanceKm) : null;
    if (dist !== null && (!Number.isFinite(dist) || dist < 0)) {
      setFormError('Distância inválida.');
      return;
    }

    await saveCardio({
      id: editingId ?? undefined,
      modality,
      durationMinutes: Math.round(dur),
      distanceKm: dist,
      intensity,
      notes: notes.trim(),
      performedAt: editingId
        ? cardioSessions.find((c) => c.id === editingId)?.performedAt ?? Date.now()
        : Date.now(),
    });
    setShowForm(false);
  };

  const handleSaveAsTemplate = async () => {
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur <= 0) {
      setFormError('Informe uma duração válida em minutos.');
      return;
    }
    const dist = distanceKm.trim() ? Number(distanceKm) : null;
    await saveTemplate({
      attributeKey: 'cardio',
      title: modality,
      subtitle: `${Math.round(dur)} min${dist !== null ? ` • ${dist} km` : ''} • ${intensity}`,
      payload: {
        modality,
        durationMinutes: Math.round(dur),
        distanceKm: dist,
        intensity,
        notes: notes.trim(),
      },
    });
    setShowForm(false);
  };

  const percent = prog ? getLevelProgressPercent(prog.points, prog.currentLevel) : 0;

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Treino Cardiovascular"
        subtitle={prog ? `Nível ${prog.currentLevel}/4 • ${getLevelName(prog.currentLevel)}` : undefined}
        accentColor={meta.color}
        onBack={onBack}
        helpKey="cardio"
        rightAction={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0A0A0D]"
            style={{ backgroundColor: meta.color }}
          >
            <Plus size={15} />
            Registrar Cardio
          </button>
        }
      />

      {prog && (
        <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div className="grid flex-1 grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#1B1B22] p-2.5">
              <p className="text-[11px] text-zinc-400">Sessões</p>
              <p className="mt-0.5 text-base font-bold text-white">{cardioSessions.length}</p>
            </div>
            <div className="rounded-xl bg-[#1B1B22] p-2.5">
              <p className="text-[11px] text-zinc-400">Tempo</p>
              <p className="mt-0.5 text-base font-bold text-white">{formatDurationMinutes(totalMinutes)}</p>
            </div>
            <div className="rounded-xl bg-[#1B1B22] p-2.5">
              <p className="text-[11px] text-zinc-400">Distância</p>
              <p className="mt-0.5 text-base font-bold text-white">{totalKm.toFixed(1)} km</p>
            </div>
          </div>
          <CircularProgress percent={percent} color={meta.color} trackColor={meta.trackColor} size={54}>
            <Zap size={18} color={meta.color} fill={meta.color} />
          </CircularProgress>
        </div>
      )}

      <TemplatesSection attributeKey="cardio" accentColor={meta.color} />

      <h2 className="mb-2.5 text-sm font-medium text-zinc-400">Histórico Cardiovascular</h2>
      {cardioSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
          <p className="text-sm font-medium text-zinc-300">Nenhuma atividade registrada</p>
          <p className="mt-1 text-xs text-zinc-500">
            Registre caminhadas, corridas, bicicleta ou esteira.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {cardioSessions.map((c) => (
            <div
              key={c.id}
              onClick={() => openEdit(c)}
              className="cursor-pointer rounded-2xl border border-[#24242D] bg-[#131318] p-3.5 active:bg-[#191920]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-white">{c.modality}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Intensidade {c.intensity}
                    {c.distanceKm !== null ? ` • ${c.distanceKm} km` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {c.pointsAwarded > 0 && (
                    <span className="rounded-lg bg-teal-500/15 px-2 py-0.5 text-xs font-semibold text-teal-300">
                      +{c.pointsAwarded} pts
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(c);
                    }}
                    aria-label="Excluir cardio"
                    className="rounded-lg p-1.5 text-zinc-500 active:text-rose-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} />
                  {formatDateTimeBr(c.performedAt)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} />
                  {formatDurationMinutes(c.durationMinutes)}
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
              <h3 className="text-lg font-bold text-white">
                {editingId ? 'Editar Cardio' : 'Registrar Cardio'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Fechar"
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
                <label className="block text-xs font-medium text-zinc-400">Modalidade</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {MODALITIES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModality(m)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                        modality === m
                          ? 'bg-teal-400 text-[#0A0A0D]'
                          : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400">Duração (min)</label>
                  <input
                    type="number"
                    min={1}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400">Distância (km, opcional)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    placeholder="Ex: 5.0"
                    className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Intensidade percebida</label>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {INTENSITIES.map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIntensity(i)}
                      className={`rounded-xl py-2 text-xs font-medium ${
                        intensity === i
                          ? 'bg-teal-400 text-[#0A0A0D]'
                          : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                      }`}
                    >
                      {i}
                    </button>
                  ))}
                </div>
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
                  className="w-full rounded-xl bg-teal-400 py-3.5 text-sm font-bold text-[#0A0A0D]"
                >
                  {editingId ? 'Salvar Alterações' : 'Finalizar Sessão'}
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
        title="Excluir sessão de cardio?"
        description="Esta ação remove o registro do histórico permanentemente."
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteCardio(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
