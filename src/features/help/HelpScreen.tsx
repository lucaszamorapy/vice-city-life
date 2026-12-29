import {
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  Hourglass,
  PauseCircle,
  Repeat,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { ScreenHeader } from '../../shared/components/ScreenHeader';

interface HelpScreenProps {
  onBack: () => void;
}

export function HelpScreen({ onBack }: HelpScreenProps) {
  return (
    <div className="space-y-5 pb-8">
      <ScreenHeader
        title="Ajuda e Regras"
        subtitle="Entenda as janelas de atividade e a pontuação"
        accentColor="#A78BFA"
        onBack={onBack}
      />

      {/* Resumo rápido */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <HelpCircle size={16} className="text-purple-400" />
          Como funciona no dia a dia
        </div>
        <p className="text-xs leading-relaxed text-zinc-300">
          Cada atributo (Força, Cardio, Foco, Alimentação, Sono e Lazer) funciona por{' '}
          <strong className="text-white">Janelas de Atividade</strong> com prazo próprio. Quando você
          registra uma atividade válida dentro do prazo, a janela é concluída e você ganha pontos.
        </p>
      </section>

      {/* Estados da Janela */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-3">
        <h2 className="text-sm font-semibold text-white">Estados da Janela</h2>

        <div className="space-y-2.5 text-xs">
          <div className="rounded-xl bg-[#1B1B22] p-3">
            <p className="flex items-center gap-1.5 font-semibold text-pink-400">
              <Hourglass size={14} />
              1. Janela Ativa (Aberta)
            </p>
            <p className="mt-1 leading-relaxed text-zinc-300">
              O prazo está contando. Registre uma atividade (ou toque em <strong>Concluir</strong> em
              uma rotina salva) antes de o tempo acabar para ganhar <strong>+20 pontos</strong>.
            </p>
          </div>

          <div className="rounded-xl bg-[#1B1B22] p-3">
            <p className="flex items-center gap-1.5 font-semibold text-emerald-400">
              <CheckCircle2 size={14} />
              2. Janela Concluída
            </p>
            <p className="mt-1 leading-relaxed text-zinc-300">
              Você já cumpriu o objetivo deste ciclo (ex: Foco, Alimentação ou Sono nas últimas 24h).
              A janela permanece concluída até o próximo ciclo abrir automaticamente.
            </p>
          </div>

          <div className="rounded-xl bg-[#1B1B22] p-3">
            <p className="flex items-center gap-1.5 font-semibold text-teal-400">
              <Clock size={14} />
              3. Em Recuperação (Força e Cardio)
            </p>
            <p className="mt-1 leading-relaxed text-zinc-300">
              Após concluir Força ou Cardio, inicia-se o descanso padrão de 24h antes de abrir a
              próxima janela. Em Força, outros grupos musculares continuam liberados para treinar.
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-950/25 p-3">
            <p className="flex items-center gap-1.5 font-semibold text-amber-300">
              <ShieldAlert size={14} />
              4. Janela Encerrada (Fechada)
            </p>
            <p className="mt-1 leading-relaxed text-zinc-300">
              O prazo expirou sem atividade. Há <strong>12 horas de tolerância</strong> sem perda.
              Depois disso, você perde <strong>15 pts/dia</strong> (máximo de{' '}
              <strong>30 pts por ciclo</strong>). Ao registrar uma nova atividade, a perda para na
              hora e um novo ciclo começa.
            </p>
          </div>

          <div className="rounded-xl bg-[#1B1B22] p-3">
            <p className="flex items-center gap-1.5 font-semibold text-zinc-300">
              <PauseCircle size={14} />
              5. Pausada
            </p>
            <p className="mt-1 leading-relaxed text-zinc-400">
              Você pode pausar qualquer atributo na aba <strong>Conta</strong> (viagem, doença,
              descanso). Enquanto pausado, o prazo congela e não há penalidades.
            </p>
          </div>
        </div>
      </section>

      {/* Pontos e Limites */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <TrendingUp size={16} className="text-teal-400" />
          Pontuação e Limite por Ciclo
        </div>

        <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
          <li>
            • <strong className="text-white">+20 pontos</strong> ao concluir uma janela aberta (ou
            recuperar uma janela encerrada).
          </li>
          <li>
            • <strong className="text-white">+5 pontos de bônus</strong> ao registrar uma atividade
            extra no mesmo ciclo (limitado a <strong>1 bônus por ciclo</strong>).
          </li>
          <li>
            • <strong className="text-white">Limite de 25 pontos por ciclo</strong> (20 + 5) em cada
            atributo. Em Foco, Alimentação e Sono (ciclo de 24h), o teto é de{' '}
            <strong>25 pts por dia</strong>. Em Força, Cardio e Lazer (ciclo padrão de 72h), o teto
            é de <strong>25 pts por ciclo</strong> — você pode ajustar os prazos na aba Conta.
          </li>
          <li>
            • <strong className="text-white">Exclusão de registro</strong>: se você excluir um
            registro do ciclo atual, os pontos dele são revertidos e a janela volta para Ativa caso
            não exista outra atividade no ciclo.
          </li>
        </ul>
      </section>

      {/* Níveis e Rotinas Salvas */}
      <section className="rounded-2xl border border-[#24242D] bg-[#131318] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Award size={16} className="text-pink-400" />
          Níveis Permanentes
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="font-semibold text-white">Nível 1 — Iniciante</p>
            <p className="text-zinc-400">0 a 99 pontos</p>
          </div>
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="font-semibold text-white">Nível 2 — Ativo</p>
            <p className="text-zinc-400">100 a 199 pontos</p>
          </div>
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="font-semibold text-white">Nível 3 — Avançado</p>
            <p className="text-zinc-400">200 a 299 pontos</p>
          </div>
          <div className="rounded-xl bg-[#1B1B22] p-2.5">
            <p className="font-semibold text-white">Nível 4 — Elite</p>
            <p className="text-zinc-400">300+ pontos</p>
          </div>
        </div>
        <p className="text-xs text-zinc-400">
          Níveis já conquistados nunca são perdidos, mesmo se houver perda de pontos por janela
          encerrada.
        </p>

        <div className="border-t border-[#24242D] pt-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Repeat size={14} className="text-purple-400" />
            Rotinas Salvas (Modelos)
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Ao salvar um treino, refeição ou rotina como modelo, ela fica aguardando sem pontuar.
            Quando você realizar a atividade, basta tocar em <strong>Concluir</strong> para registrar
            no histórico e contabilizar os pontos.
          </p>
        </div>
      </section>
    </div>
  );
}
