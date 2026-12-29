import { useState } from 'react';
import { Apple, Droplets, Plus, Scale, Trash2, X } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import { CircularProgress } from '../../shared/components/CircularProgress';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { ScreenHeader } from '../../shared/components/ScreenHeader';
import { TemplatesSection } from '../../shared/components/TemplatesSection';
import type { Meal, MealItem, MealType } from '../../shared/types/domain';
import { formatDateTimeBr, isSameDay } from '../../shared/utils/date';

const MEAL_TYPES: MealType[] = ['Café da manhã', 'Almoço', 'Jantar', 'Lanche'];

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function NutritionScreen({ onBack }: { onBack: () => void }) {
  const {
    progress,
    configs,
    meals,
    waterRecords,
    weightRecords,
    saveMeal,
    deleteMeal,
    addWater,
    addWeight,
    saveTemplate,
  } = useApp();
  const meta = ATTRIBUTE_META.nutrition;
  const prog = progress.nutrition;
  const waterGoal = configs.nutrition?.dailyWaterGoalMl ?? 2500;

  const [showMealForm, setShowMealForm] = useState(false);
  const [showWeightForm, setShowWeightForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Meal | null>(null);

  const [mealType, setMealType] = useState<MealType>('Almoço');
  const [mealNotes, setMealNotes] = useState('');
  const [items, setItems] = useState<MealItem[]>([
    { id: uid('mi'), mealId: '', name: '', calories: null, proteinG: null, carbsG: null, fatG: null },
  ]);
  const [weightInput, setWeightInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const now = Date.now();
  const todayWater = waterRecords
    .filter((w) => isSameDay(w.recordedAt, now))
    .reduce((acc, w) => acc + w.amountMl, 0);
  const latestWeight = weightRecords[0];

  const openMealForm = () => {
    setMealType('Almoço');
    setMealNotes('');
    setItems([
      { id: uid('mi'), mealId: '', name: '', calories: null, proteinG: null, carbsG: null, fatG: null },
    ]);
    setFormError(null);
    setShowMealForm(true);
  };

  const handleSaveMeal = async () => {
    const validItems = items.filter((i) => i.name.trim().length > 0);
    if (validItems.length === 0) {
      setFormError('Adicione pelo menos um alimento.');
      return;
    }
    await saveMeal({
      type: mealType,
      notes: mealNotes.trim(),
      recordedAt: Date.now(),
      items: validItems.map((i) => ({ ...i, name: i.name.trim() })),
    });
    setShowMealForm(false);
  };

  const handleSaveMealAsTemplate = async () => {
    const validItems = items.filter((i) => i.name.trim().length > 0);
    if (validItems.length === 0) {
      setFormError('Adicione pelo menos um alimento.');
      return;
    }
    await saveTemplate({
      attributeKey: 'nutrition',
      title: `${mealType} (${validItems[0].name.trim()})`,
      subtitle: validItems.map((i) => i.name.trim()).join(', '),
      payload: {
        type: mealType,
        notes: mealNotes.trim(),
        items: validItems.map((i) => ({ ...i, name: i.name.trim() })),
      },
    });
    setShowMealForm(false);
  };

  const handleSaveWeight = async () => {
    const w = Number(weightInput);
    if (!Number.isFinite(w) || w <= 0) return;
    await addWeight(w);
    setWeightInput('');
    setShowWeightForm(false);
  };

  const percent = prog ? getLevelProgressPercent(prog.points, prog.currentLevel) : 0;

  return (
    <div className="pb-6">
      <ScreenHeader
        title="Alimentação"
        subtitle={prog ? `Nível ${prog.currentLevel}/4 • ${getLevelName(prog.currentLevel)}` : undefined}
        accentColor={meta.color}
        onBack={onBack}
        helpKey="nutrition"
        rightAction={
          <button
            type="button"
            onClick={openMealForm}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#0A0A0D]"
            style={{ backgroundColor: meta.color }}
          >
            <Plus size={15} />
            Refeição
          </button>
        }
      />

      {/* Hidratação e Peso */}
      <div className="mb-4 grid grid-cols-1 gap-3">
        <div className="rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Droplets size={18} className="text-sky-400" />
              <div>
                <p className="text-sm font-semibold text-white">Água hoje</p>
                <p className="text-xs text-zinc-400">
                  {todayWater} ml / {waterGoal} ml
                </p>
              </div>
            </div>
            {prog && (
              <CircularProgress percent={percent} color={meta.color} trackColor={meta.trackColor} size={46}>
                <Apple size={16} color={meta.color} />
              </CircularProgress>
            )}
          </div>
          <div className="mt-3 flex gap-2">
            {[250, 500, 750].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => addWater(ml)}
                className="flex-1 rounded-xl border border-[#2A2A35] bg-[#1B1B22] py-2 text-xs font-semibold text-sky-300 active:bg-[#24242E]"
              >
                +{ml} ml
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#24242D] bg-[#131318] p-4">
          <div className="flex items-center gap-2.5">
            <Scale size={18} className="text-orange-400" />
            <div>
              <p className="text-sm font-semibold text-white">Peso corporal</p>
              <p className="text-xs text-zinc-400">
                {latestWeight ? `${latestWeight.weightKg.toFixed(1)} kg` : 'Nenhum registro'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowWeightForm(true)}
            className="rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2 text-xs font-semibold text-zinc-200"
          >
            Registrar peso
          </button>
        </div>
      </div>

      <TemplatesSection attributeKey="nutrition" accentColor={meta.color} />

      {/* Histórico de Refeições */}
      <h2 className="mb-2.5 text-sm font-medium text-zinc-400">Refeições Registradas</h2>
      {meals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
          <p className="text-sm font-medium text-zinc-300">Nenhuma refeição registrada</p>
          <p className="mt-1 text-xs text-zinc-500">
            Registre suas refeições e alimentos sem restrições automáticas.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {meals.map((m) => {
            const totalCal = m.items.reduce((acc, i) => acc + (i.calories ?? 0), 0);
            return (
              <div key={m.id} className="rounded-2xl border border-[#24242D] bg-[#131318] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">{m.type}</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {m.items.map((i) => i.name).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {totalCal > 0 && (
                      <span className="text-xs font-medium text-orange-300">{totalCal} kcal</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(m)}
                      aria-label="Excluir refeição"
                      className="rounded-lg p-1.5 text-zinc-500 active:text-rose-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-zinc-500">{formatDateTimeBr(m.recordedAt)}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Refeição */}
      {showMealForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Registrar Refeição</h3>
              <button
                type="button"
                onClick={() => setShowMealForm(false)}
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
                <label className="block text-xs font-medium text-zinc-400">Tipo de refeição</label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {MEAL_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setMealType(t)}
                      className={`rounded-xl py-2 text-xs font-medium ${
                        mealType === t
                          ? 'bg-orange-400 text-[#0A0A0D]'
                          : 'border border-[#2A2A35] bg-[#1B1B22] text-zinc-300'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-400">Alimentos</label>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [
                        ...prev,
                        { id: uid('mi'), mealId: '', name: '', calories: null, proteinG: null, carbsG: null, fatG: null },
                      ])
                    }
                    className="text-xs font-semibold text-orange-400"
                  >
                    + Alimento
                  </button>
                </div>

                <div className="mt-2 space-y-2.5">
                  {items.map((item, idx) => (
                    <div key={item.id} className="rounded-xl border border-[#262630] bg-[#1B1B22] p-3 space-y-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          setItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                          )
                        }
                        placeholder="Nome do alimento (ex: Ovos mexidos)"
                        className="w-full rounded-lg border border-[#2E2E3A] bg-[#131318] px-3 py-2 text-xs text-white"
                      />
                      <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                        <input
                          type="number"
                          placeholder="kcal"
                          value={item.calories ?? ''}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, calories: e.target.value ? Number(e.target.value) : null } : it
                              )
                            )
                          }
                          className="rounded-lg border border-[#2E2E3A] bg-[#131318] px-2 py-1.5 text-white"
                        />
                        <input
                          type="number"
                          placeholder="Prot (g)"
                          value={item.proteinG ?? ''}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, proteinG: e.target.value ? Number(e.target.value) : null } : it
                              )
                            )
                          }
                          className="rounded-lg border border-[#2E2E3A] bg-[#131318] px-2 py-1.5 text-white"
                        />
                        <input
                          type="number"
                          placeholder="Carb (g)"
                          value={item.carbsG ?? ''}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, carbsG: e.target.value ? Number(e.target.value) : null } : it
                              )
                            )
                          }
                          className="rounded-lg border border-[#2E2E3A] bg-[#131318] px-2 py-1.5 text-white"
                        />
                        <input
                          type="number"
                          placeholder="Gord (g)"
                          value={item.fatG ?? ''}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, fatG: e.target.value ? Number(e.target.value) : null } : it
                              )
                            )
                          }
                          className="rounded-lg border border-[#2E2E3A] bg-[#131318] px-2 py-1.5 text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400">Observações</label>
                <textarea
                  rows={2}
                  value={mealNotes}
                  onChange={(e) => setMealNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleSaveMeal}
                  className="w-full rounded-xl bg-orange-400 py-3.5 text-sm font-bold text-[#0A0A0D]"
                >
                  Salvar Refeição
                </button>
                <button
                  type="button"
                  onClick={handleSaveMealAsTemplate}
                  className="w-full rounded-xl border border-[#2C2C36] bg-[#1B1B22] py-3 text-xs font-semibold text-zinc-200"
                >
                  Salvar modelo (concluir depois)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Peso */}
      {showWeightForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-t-3xl border border-[#282833] bg-[#131318] p-5 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Registrar Peso (kg)</h3>
              <button
                type="button"
                onClick={() => setShowWeightForm(false)}
                className="rounded-xl bg-[#1D1D24] p-2 text-zinc-400"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder="Ex: 76.5"
              className="mt-4 w-full rounded-xl border border-[#2A2A35] bg-[#1B1B22] px-3.5 py-3 text-base text-white"
            />
            <button
              type="button"
              onClick={handleSaveWeight}
              className="mt-4 w-full rounded-xl bg-orange-400 py-3 text-sm font-bold text-[#0A0A0D]"
            >
              Salvar Peso
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir refeição?"
        description="Esta ação remove o registro alimentar do histórico."
        confirmLabel="Excluir"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteMeal(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
