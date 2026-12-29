import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  accentColor?: string;
  onBack: () => void;
  rightAction?: ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  accentColor = '#FFFFFF',
  onBack,
  rightAction,
}: ScreenHeaderProps) {
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-[#1E1E26] bg-[#0A0A0D]/95 px-4 py-3 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#24242D] bg-[#131318] text-zinc-200 active:bg-[#1D1D24]"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <h1
            className="truncate text-lg font-bold tracking-tight"
            style={{ color: accentColor }}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-xs text-zinc-400">{subtitle}</p>
          )}
        </div>
      </div>
      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </header>
  );
}
