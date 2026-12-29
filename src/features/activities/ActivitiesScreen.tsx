import { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Calendar, Clock } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { ATTRIBUTE_META, ATTRIBUTE_ORDER } from '../../shared/constants/attributes';
import { AttributeIcon } from '../../shared/components/AttributeIcon';
import { HelpButton } from '../../shared/components/HelpButton';
import type { AttributeKey } from '../../shared/types/domain';
import { formatDateTimeBr, formatDurationMinutes, isSameDay } from '../../shared/utils/date';

type PeriodFilter = 'today' | '7d' | '30d' | 'all';

export function ActivitiesScreen() {
  const { unifiedActivities, transactions } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<'all' | AttributeKey>('all');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');

  const now = Date.now();

  const filtered = useMemo(() => {
    return unifiedActivities.filter((item) => {
      if (categoryFilter !== 'all' && item.attributeKey !== categoryFilter) {
        return false;
      }
      if (periodFilter === 'today') return isSameDay(item.timestamp, now);
      if (periodFilter === '7d') return item.timestamp >= now - 7 * 24 * 60 * 60 * 1000;
      if (periodFilter === '30d') return item.timestamp >= now - 30 * 24 * 60 * 60 * 1000;
      return true;
    });
  }, [unifiedActivities, categoryFilter, periodFilter, now]);

  const totalMinutes = filtered.reduce((acc, i) => acc + (i.durationMinutes ?? 0), 0);

  const chartData = useMemo(() => {
    return ATTRIBUTE_ORDER.map((key) => ({
      key,
      name: ATTRIBUTE_META[key].shortLabel,
      count: filtered.filter((i) => i.attributeKey === key).length,
      color: ATTRIBUTE_META[key].color,
    }));
  }, [filtered]);

  return (
    <div className="space-y-5 pb-6 pt-2">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Atividades</h1>
          <p className="text-xs text-zinc-400">Histórico geral, filtros e estatísticas</p>
        </div>
        <HelpButton pageKey="activities" />
      </header>

      {/* Filtros de Período */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[#24242D] bg-[#131318] p-1.5">
        {(
          [
            ['today', 'Hoje'],
            ['7d', '7 dias'],
            ['30d', '30 dias'],
            ['all', 'Tudo'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPeriodFilter(id)}
            className={`rounded-xl py-2 text-xs font-semibold transition-colors ${
              periodFilter === id ? 'bg-white text-[#0A0A0D]' : 'text-zinc-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Filtros por Categoria */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium ${
            categoryFilter === 'all'
              ? 'bg-zinc-200 text-[#0A0A0D]'
              : 'border border-[#24242D] bg-[#131318] text-zinc-400'
          }`}
        >
          Todas
        </button>
        {ATTRIBUTE_ORDER.map((key) => {
          const meta = ATTRIBUTE_META[key];
          const active = categoryFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCategoryFilter(key)}
              className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                backgroundColor: active ? meta.color : '#131318',
                color: active ? '#0A0A0D' : '#A1A1AA',
                border: active ? '1px solid transparent' : '1px solid #24242D',
              }}
            >
              {meta.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Estatísticas + Gráfico */}
      <div className="rounded-2xl border border-[#24242D] bg-[#131318] p-4">
        <div className="mb-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="text-[11px] text-zinc-400">Registros</p>
            <p className="mt-0.5 text-base font-bold text-white">{filtered.length}</p>
          </div>
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="text-[11px] text-zinc-400">Tempo total</p>
            <p className="mt-0.5 text-base font-bold text-white">
              {formatDurationMinutes(totalMinutes)}
            </p>
          </div>
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="text-[11px] text-zinc-400">Transações</p>
            <p className="mt-0.5 text-base font-bold text-white">{transactions.length}</p>
          </div>
        </div>

        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
              <XAxis
                dataKey="name"
                tick={{ fill: '#71717A', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  backgroundColor: '#18181F',
                  border: '1px solid #2A2A35',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {chartData.map((entry) => (
                  <Cell key={entry.key} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Lista cronológica */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A2A35] bg-[#131318] p-6 text-center">
            <p className="text-sm font-medium text-zinc-300">Nenhuma atividade encontrada</p>
            <p className="mt-1 text-xs text-zinc-500">
              Ajuste os filtros ou registre atividades na aba Início.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const meta = ATTRIBUTE_META[item.attributeKey];
            return (
              <div
                key={`${item.attributeKey}_${item.id}`}
                className="flex items-center gap-3 rounded-2xl border border-[#24242D] bg-[#131318] p-3.5"
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: meta.bgTint }}
                >
                  <AttributeIcon attributeKey={item.attributeKey} size={18} color={meta.color} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                    {item.pointsAwarded > 0 && (
                      <span
                        className="shrink-0 text-xs font-semibold"
                        style={{ color: meta.color }}
                      >
                        +{item.pointsAwarded} pts
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-zinc-400">{item.subtitle}</p>
                  <div className="mt-1 flex items-center gap-3 text-[11px] text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={11} />
                      {formatDateTimeBr(item.timestamp)}
                    </span>
                    {item.durationMinutes !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {formatDurationMinutes(item.durationMinutes)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
