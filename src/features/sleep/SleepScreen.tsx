import { useState } from 'react';
import { Moon, Plus, Star, Trash2, X } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import { CircularProgress } from '../../shared/components/CircularProgress';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { TemplatesSection } from '../../shared/components/TemplatesSection';
import type { SleepQuality, SleepRecord } from '../../shared/types/domain';
import { formatDateBr, formatDurationMinutes, formatTimeBr } from '../../shared/utils/date';

export function SleepScreen({ onBack }: { onBack: () => void }) {
  const { progress, configs, sleepRecords, saveSleep, deleteSleep, saveTemplate } = useApp();
  const meta = ATTRIBUTE_META.sleep;
  const prog = progress.sleep;
  const goalMin = configs.sleep?.dailySleepGoalMinutes ?? 480;

  const [showForm, setShowForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SleepRecord | null>(null);
  const [bedTime, setBedTime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState<SleepQuality>(4);
  const [notes, setNotes] = useState('');

  const avgMinutes =
    sleepRecords.length > 0
      ? Math.round(
          sleepRecords.slice(0, 7).reduce((acc, s) => acc + s.durationMinutes, 0) /
            Math.min(7, sleepRecords.length)
        )
      : 0;

  const handleSave = async () => {
    const [bh, bm] = bedTime.split(':').map(Number);
    const [wh, wm] = wakeTime.split(':').map(Number);

    const now = new Date();
    const wakeDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), wh, wm, 0, 0);
    const bedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), bh, bm, 0, 0);
    if (bedDate.getTime() >= wakeDate.getTime()) {
      bedDate.setDate(bedDate.getDate() - 1);
    }

    const durationMinutes = Math.max(
      1,
      Math.round((wakeDate.getTime() - bedDate.getTime()) / 60000)
    );

    await saveSleep({
      bedtimeAt: bedDate.getTime(),
      wakeAt: wakeDate.getTime(),
      durationMinutes,
      quality,
      notes: notes.trim(),
      recordedAt: Date.now(),
    });
    setShowForm(false);
  };

  const handleSaveAsTemplate = async () => {
    const [bh, bm] = bedTime.split(':').map(Number);
    const [wh, wm] = wakeTime.split(':').map(Number);
    await saveTemplate({
      attributeKey: 'sleep',
      title: `Rotina de Sono (${bedTime} → ${wakeTime})`,
      subtitle: `Qualidade padrão ${quality}/5`,
      payload: {
        bedHour: bh,
        bedMinute: bm,
        wakeHour: wh,
        wakeMinute: wm,
        quality,
        notes: notes.trim(),
      },
    });
    setShowForm(false);
  };

  const percent = prog ? getLevelProgressPercent(prog.points, prog.currentLevel) : 0;

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Sono"
        subtitle={prog ? `Nível ${prog.currentLevel}/4 • ${getLevelName(prog.currentLevel)}` : undefined}
        accentColor={meta.color}
        onBack={onBack}
        helpKey="sleep"
        rightAction={
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0A0A0D]"
            style={{ backgroundColor: meta.color }}
          >
            <Plus size={15} />
            Registrar Sono
          </button>
        }
      />

      {prog && (
        <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div className="grid flex-1 grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#1B1B22] p-2.5">
              <p className="text-[11px] text-zinc-400">Meta diária</p>
              <p className="mt-0.5 text-base font-bold text-white">{formatDurationMinutes(goalMin)}</p>
            </div>
            <div className="rounded-xl bg-[#1B1B22] p-2.5">
              <p className="text-[11px] text-zinc-400">Média semanal</p>
              <p className="mt-0.5 text-base font-bold text-white">
                {avgMinutes > 0 ? formatDurationMinutes(avgMinutes) : '—'}
              </p>
            </div>
          </div>
          <CircularProgress percent={percent} color={meta.color} trackColor={meta.trackColor} size={54}>
            <Moon size={18} color={meta.color} />
          </CircularProgress>
        </div>
      )}

      <TemplatesSection attributeKey="sleep" accentColor={meta.color} />

      <h2 className="mb-2.5 text-sm font-medium text-zinc-400">Histórico de Sono</h2>
      {sleepRecords.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
          <p className="text-sm font-medium text-zinc-300">Nenhum sono registrado</p>
          <p className="mt-1 text-xs text-zinc-500">
            Registre o horário em que dormiu, acordou e a qualidade do descanso.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sleepRecords.map((s) => (
            <div key={s.id} className="rounded-2xl border border-[#24242D] bg-[#131318] p-3.5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    {formatDurationMinutes(s.durationMinutes)}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {formatTimeBr(s.bedtimeAt)} → {formatTimeBr(s.wakeAt)} •{' '}
                    {formatDateBr(s.recordedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-300">
                    <Star size={12} fill="currentColor" />
                    {s.quality}/5
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    aria-label="Excluir registro de sono"
                    className="rounded-lg p-1.5 text-zinc-500 active:text-rose-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              {s.notes && <p className="mt-2 text-xs text-zinc-400">{s.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Registrar Sono</h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl bg-[#1D1D24] p-2 text-zinc-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400">Dormiu às</label>
                  <input
                    type="time"
                    value={bedTime}
                    onChange={(e) => setBedTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400">Acordou às</label>
                  <input
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Qualidade do sono (1 a 5)</label>
                <div className="mt-1.5 grid grid-cols-5 gap-2">
                  {([1, 2, 3, 4, 5] as SleepQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuality(q)}
                      className={`rounded-xl py-2.5 text-sm font-bold ${
                        quality === q
                          ? 'bg-sky-400 text-[#0A0A0D]'
                          : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                      }`}
                    >
                      {q}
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
                  className="w-full rounded-xl bg-sky-400 py-3.5 text-sm font-bold text-[#0A0A0D]"
                >
                  Salvar Sono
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
        title="Excluir registro de sono?"
        description="Esta ação remove o registro do histórico."
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteSleep(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
