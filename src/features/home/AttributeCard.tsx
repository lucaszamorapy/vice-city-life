import { Clock, Hourglass, PauseCircle } from 'lucide-react';
import { formatRemainingTime } from '../../core/engines/clock';
import { getLevelName, getLevelProgressPercent } from '../../core/engines/progression-engine';
import { ATTRIBUTE_META, WINDOW_STATE_LABELS } from '../../shared/constants/attributes';
import { AttributeIcon } from '../../shared/components/AttributeIcon';
import { CircularProgress } from '../../shared/components/CircularProgress';
import type { ActivityWindow, AttributeProgress } from '../../shared/types/domain';

interface AttributeCardProps {
  progress: AttributeProgress;
  window: ActivityWindow;
  summaryText?: string;
  onClick: () => void;
}

export function AttributeCard({
  progress,
  window,
  summaryText,
  onClick,
}: AttributeCardProps) {
  const meta = ATTRIBUTE_META[progress.attributeKey];
  const percent = getLevelProgressPercent(progress.points, progress.currentLevel);
  const now = Date.now();

  const totalWindowMs = Math.max(1, window.expiresAt - window.openedAt);
  const remainingWindowMs = Math.max(0, window.expiresAt - now);
  const windowBarPercent = Math.max(
    4,
    Math.min(100, Math.round((remainingWindowMs / totalWindowMs) * 100))
  );

  const recoveryRemainingMs =
    window.recoveryEndsAt !== null ? Math.max(0, window.recoveryEndsAt - now) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={`attribute-card-${progress.attributeKey}`}
      className="w-full rounded-2xl border border-[#24242D] bg-[#131318] p-4 text-left transition-colors active:bg-[#191920]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3
              className="truncate text-[17px] font-semibold tracking-tight"
              style={{ color: meta.color }}
            >
              {meta.label}
            </h3>
          </div>
          <p className="mt-0.5 text-sm font-medium text-zinc-300">
            Nível {progress.currentLevel}/4{' '}
            <span className="text-xs font-normal text-zinc-500">
              • {getLevelName(progress.currentLevel)} ({progress.points} pts)
            </span>
          </p>
          {summaryText && (
            <p className="mt-1 truncate text-xs text-zinc-400">{summaryText}</p>
          )}
        </div>

        <CircularProgress
          percent={percent}
          color={meta.color}
          trackColor={meta.trackColor}
          size={52}
          strokeWidth={5}
        >
          <AttributeIcon attributeKey={progress.attributeKey} size={18} color={meta.color} />
        </CircularProgress>
      </div>

      {/* Sub-box de estado da janela */}
      {window.state === 'ACTIVE' && (
        <div className="mt-3.5 rounded-xl bg-[#1B1B22] px-3 py-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-200">
              Janela {WINDOW_STATE_LABELS.ACTIVE.toLowerCase()}
            </span>
            <span className="inline-flex items-center gap-1 text-zinc-400">
              <Hourglass size={12} className="text-amber-400" />
              {formatRemainingTime(remainingWindowMs)} restantes
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2A2A35]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${windowBarPercent}%`, backgroundColor: meta.color }}
            />
          </div>
        </div>
      )}

      {window.state === 'RECOVERY' && (
        <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#1B1B22] px-3 py-2.5 text-xs">
          <div>
            <p className="font-medium text-zinc-200">Atividade concluída.</p>
            <p className="text-zinc-400">Descanse e recupere.</p>
          </div>
          <span className="inline-flex items-center gap-1 text-zinc-300">
            <Clock size={12} className="text-zinc-400" />
            {formatRemainingTime(recoveryRemainingMs)}
          </span>
        </div>
      )}

      {window.state === 'COMPLETED' && (
        <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#1B1B22] px-3 py-2.5 text-xs">
          <span className="font-medium text-emerald-400">
            Janela {WINDOW_STATE_LABELS.COMPLETED.toLowerCase()}
          </span>
          <span className="text-zinc-400">
            Próximo ciclo em {formatRemainingTime(remainingWindowMs)}
          </span>
        </div>
      )}

      {window.state === 'CLOSED' && (() => {
        const graceRemainingMs = Math.max(0, window.graceEndsAt - now);
        const inGrace = now <= window.graceEndsAt;
        return inGrace ? (
          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-950/25 px-3 py-2.5 text-xs">
            <div>
              <p className="font-medium text-amber-200">Janela encerrada. Em tolerância.</p>
              <p className="text-[11px] text-zinc-400">Sem perda de pontos ainda.</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-300">
              <Clock size={12} />
              {formatRemainingTime(graceRemainingMs)}
            </span>
          </div>
        ) : (
          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 py-2.5 text-xs">
            <span className="font-medium text-rose-300">
              Janela encerrada. Perdendo progresso.
            </span>
            <span className="shrink-0 font-semibold text-rose-400">-15 pts/dia</span>
          </div>
        );
      })()}

      {window.state === 'PAUSED' && (
        <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#1B1B22] px-3 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-300">
            <PauseCircle size={14} className="text-zinc-400" />
            Pausada {window.pauseReason ? `(${window.pauseReason})` : ''}
          </span>
          <span className="text-zinc-500">Sem penalidade</span>
        </div>
      )}
    </button>
  );
}
