import { useState } from 'react';
import { CheckCircle2, Repeat, Trash2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import type { AttributeKey } from '../types/domain';

interface TemplatesSectionProps {
  attributeKey: AttributeKey;
  accentColor: string;
}

export function TemplatesSection({ attributeKey, accentColor }: TemplatesSectionProps) {
  const { templates, completeTemplate, deleteTemplate } = useApp();
  const [feedback, setFeedback] = useState<string | null>(null);

  const items = templates.filter((t) => t.attributeKey === attributeKey);
  if (items.length === 0) return null;

  const handleComplete = async (id: string, title: string) => {
    const pts = await completeTemplate(id);
    setFeedback(
      pts > 0
        ? `"${title}" concluído! +${pts} pts contabilizados.`
        : `"${title}" registrado no histórico!`
    );
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <section className="mb-5 space-y-2.5">
      <div className="flex items-center gap-1.5 text-sm font-medium text-zinc-400">
        <Repeat size={14} style={{ color: accentColor }} />
        <span>Rotinas Salvas</span>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-xs font-medium text-emerald-300">
          {feedback}
        </div>
      )}

      <div className="space-y-2">
        {items.map((tpl) => (
          <div
            key={tpl.id}
            data-testid={`template-card-${tpl.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#24242D] bg-[#131318] p-3.5"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{tpl.title}</p>
              <p className="truncate text-xs text-zinc-400">
                {tpl.subtitle}
                {tpl.usageCount > 0 ? ` • ${tpl.usageCount}x concluído` : ' • Aguardando conclusão'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleComplete(tpl.id, tpl.title)}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-[#0A0A0D]"
                style={{ backgroundColor: accentColor }}
              >
                <CheckCircle2 size={14} />
                Concluir
              </button>
              <button
                type="button"
                onClick={() => deleteTemplate(tpl.id)}
                aria-label={`Excluir modelo ${tpl.title}`}
                className="rounded-lg p-2 text-zinc-500 active:text-rose-400"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
