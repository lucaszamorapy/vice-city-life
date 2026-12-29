import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { PAGE_HELP, type PageHelpKey } from '../constants/page-help';

interface HelpButtonProps {
  pageKey: PageHelpKey;
  compact?: boolean;
}

export function HelpButton({ pageKey, compact = false }: HelpButtonProps) {
  const [open, setOpen] = useState(false);
  const content = PAGE_HELP[pageKey];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ajuda — ${content.title.replace('Ajuda — ', '')}`}
        data-testid={`help-button-${pageKey}`}
        className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-[#2A2A35] bg-[#131318] text-zinc-300 transition-colors active:bg-[#1D1D26] ${
          compact ? 'h-9 w-9' : 'h-9 px-2.5 text-xs font-medium'
        }`}
      >
        <HelpCircle size={16} style={{ color: content.accentColor }} />
        {!compact && <span>Ajuda</span>}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`help-title-${pageKey}`}
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#2A2A35] bg-[#131318] p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <HelpCircle size={20} style={{ color: content.accentColor }} className="shrink-0" />
                <h2
                  id={`help-title-${pageKey}`}
                  className="text-base font-bold text-white"
                >
                  {content.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar ajuda"
                className="rounded-xl bg-[#1D1D24] p-2 text-zinc-400 active:bg-[#25252F]"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-zinc-300">{content.summary}</p>

            <div className="mt-4 space-y-2.5">
              {content.items.map((item) => (
                <div key={item.title} className="rounded-xl bg-[#1B1B22] p-3">
                  <p className="text-xs font-semibold" style={{ color: content.accentColor }}>
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">{item.description}</p>
                </div>
              ))}
            </div>

            {content.tip && (
              <div className="mt-4 rounded-xl border border-white/10 bg-[#1B1B22] p-3 text-xs leading-relaxed text-zinc-300">
                <span className="font-semibold text-white">Dica: </span>
                {content.tip}
              </div>
            )}

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-5 w-full rounded-xl py-3 text-sm font-bold text-[#0A0A0D]"
              style={{ backgroundColor: content.accentColor }}
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
