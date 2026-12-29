import { AlertCircle } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { ATTRIBUTE_ORDER } from '../../shared/constants/attributes';
import type { AttributeKey } from '../../shared/types/domain';
import { isSameDay } from '../../shared/utils/date';
import { HelpButton } from '../../shared/components/HelpButton';
import { AttributeCard } from './AttributeCard';

interface HomeScreenProps {
  onOpenAttribute: (key: AttributeKey) => void;
}

export function HomeScreen({ onOpenAttribute }: HomeScreenProps) {
  const {
    profile,
    progress,
    windows,
    workouts,
    cardioSessions,
    focusSessions,
    waterRecords,
    sleepRecords,
    leisureActivities,
    clockTamperWarning,
    dismissClockWarning,
  } = useApp();

  const now = Date.now();
  const hasClosed = ATTRIBUTE_ORDER.some((k) => windows[k]?.state === 'CLOSED');
  const allPaused = ATTRIBUTE_ORDER.every((k) => windows[k]?.state === 'PAUSED');

  const statusLabel = allPaused
    ? 'Em pausa'
    : hasClosed
      ? 'Em queda'
      : 'Saudável';
  const statusColor = allPaused
    ? 'text-zinc-400'
    : hasClosed
      ? 'text-amber-400'
      : 'text-teal-400';

  const todayFocusMin = focusSessions
    .filter((f) => isSameDay(f.endedAt, now))
    .reduce((acc, f) => acc + f.durationMinutes, 0);
  const todayWaterMl = waterRecords
    .filter((w) => isSameDay(w.recordedAt, now))
    .reduce((acc, w) => acc + w.amountMl, 0);
  const lastSleep = sleepRecords[0];

  const getSummary = (key: AttributeKey): string => {
    switch (key) {
      case 'strength':
        return `${workouts.length} treino(s) registrado(s)`;
      case 'cardio':
        return `${cardioSessions.length} sessão(ões) registrada(s)`;
      case 'focus':
        return `${todayFocusMin} min focados hoje`;
      case 'nutrition':
        return `${todayWaterMl} ml de água hoje`;
      case 'sleep':
        return lastSleep
          ? `Último sono: ${Math.floor(lastSleep.durationMinutes / 60)}h ${lastSleep.durationMinutes % 60}m`
          : 'Nenhum registro de sono';
      case 'leisure':
        return `${leisureActivities.length} atividade(s) de lazer`;
    }
  };

  const fitnessKeys: AttributeKey[] = ['strength', 'cardio', 'focus'];
  const bodyKeys: AttributeKey[] = ['nutrition', 'sleep', 'leisure'];

  const initial = (profile?.name?.trim()[0] ?? 'J').toUpperCase();

  return (
    <div className="space-y-6 pb-4">
      {/* Cabeçalho */}
      <header className="flex items-center justify-between pt-2">
        <div>
          <p className="text-xs font-medium text-zinc-400">
            Bem-vindo, {profile?.name ?? 'Jason'}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {profile?.name ?? 'Jason'}
          </h1>
          <p className={`text-sm font-medium ${statusColor}`}>{statusLabel}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <HelpButton pageKey="home" compact />
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 text-base font-bold text-[#0A0A0D]"
            style={{ backgroundColor: profile?.avatarColor ?? '#A78BFA' }}
            aria-label={`Avatar de ${profile?.name ?? 'Jason'}`}
          >
            {profile?.avatarImage ? (
              <img
                src={profile.avatarImage}
                alt={profile.name}
                className="h-full w-full object-cover"
              />
            ) : (
              initial
            )}
          </div>
        </div>
      </header>

      {clockTamperWarning && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/30 p-3.5 text-xs text-amber-200">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-400" />
            <p>
              Detectamos uma alteração para trás no relógio do dispositivo. O cálculo de janelas
              manteve o último horário válido para proteger seu histórico.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissClockWarning}
            className="shrink-0 font-semibold text-amber-400"
          >
            Entendi
          </button>
        </div>
      )}

      {/* Seção Fitness */}
      <section aria-labelledby="section-fitness" className="space-y-3">
        <h2 id="section-fitness" className="text-sm font-medium text-zinc-400">
          Fitness
        </h2>
        <div className="space-y-3">
          {fitnessKeys.map((key) => {
            const p = progress[key];
            const w = windows[key];
            if (!p || !w) return null;
            return (
              <AttributeCard
                key={key}
                progress={p}
                window={w}
                summaryText={getSummary(key)}
                onClick={() => onOpenAttribute(key)}
              />
            );
          })}
        </div>
      </section>

      {/* Seção Corpo e Nutrição */}
      <section aria-labelledby="section-body" className="space-y-3">
        <h2 id="section-body" className="text-sm font-medium text-zinc-400">
          Corpo e Nutrição
        </h2>
        <div className="space-y-3">
          {bodyKeys.map((key) => {
            const p = progress[key];
            const w = windows[key];
            if (!p || !w) return null;
            return (
              <AttributeCard
                key={key}
                progress={p}
                window={w}
                summaryText={getSummary(key)}
                onClick={() => onOpenAttribute(key)}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
