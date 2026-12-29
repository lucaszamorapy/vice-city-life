import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PageHelpKey } from '../constants/page-help';
import { HelpButton } from './HelpButton';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  accentColor?: string;
  onBack: () => void;
  rightAction?: ReactNode;
  helpKey?: PageHelpKey;
}

export function ScreenHeader({
  title,
  subtitle,
  accentColor = '#FFFFFF',
  onBack,
  rightAction,
  helpKey,
}: ScreenHeaderProps) {
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-2 border-b border-[#1E1E26] bg-[#0A0A0D]/95 px-4 py-3 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#24242D] bg-[#131318] text-zinc-200 active:bg-[#1D1D24]"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <h1
            className="truncate text-base font-bold tracking-tight"
            style={{ color: accentColor }}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-[11px] text-zinc-400">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {helpKey && <HelpButton pageKey={helpKey} compact />}
        {rightAction}
      </div>
    </header>
  );
}
