# Arquitetura e Regras de Negócio — Vice City Life

## 1. Visão Geral
O aplicativo segue uma arquitetura **local-first**, sem backend, sem autenticação externa e sem dependência de internet. Toda a lógica de gamificação é separada da interface em `src/core/engines/`.

## 2. Activity Windows e Progressão
- **Estados**: `ACTIVE` (Ativa), `RECOVERY` (Recuperação), `COMPLETED` (Concluída), `CLOSED` (Encerrada), `PAUSED` (Pausada).
- **Níveis**:
  - Nível 1 — Iniciante: 0–99 pontos
  - Nível 2 — Ativo: 100–199 pontos
  - Nível 3 — Avançado: 200–299 pontos
  - Nível 4 — Elite: 300+ pontos
- **Pontuação**:
  - Concluir janela válida: `+20 pontos`
  - Atividade adicional elegível no mesmo ciclo: bônus de `+5 pontos` (máximo 1 por ciclo)
  - Expiração: muda para `CLOSED` com `12 horas` de tolerância sem perda
  - Penalidade após tolerância: `-15 pontos/dia`, com teto de `-30 pontos` por ciclo perdido
  - Nova atividade válida em `CLOSED` interrompe a perda e inicia novo ciclo
  - Níveis conquistados (`highest_level`) são permanentes
- **Treino de Força**: a recuperação é rastreada por grupo muscular (`getRecoveringMuscleGroups`), evitando bloquear outros grupos musculares.
- **Pausa e Descanso Programado**: atributos pausados ou em dia de descanso configurado suspendem expiração e penalidades.

## 3. Proteção Contra Alteração Manual do Relógio
O aplicativo persiste `lastSeenTimestamp` no SQLite. Caso `Date.now()` seja menor que `lastSeenTimestamp - 60s`, o sistema detecta regressão de relógio, exibe aviso ao usuário e mantém o último timestamp válido para avaliação de janelas.
*Limitação inerente a apps 100% offline*: sem servidor de tempo confiável (NTP/backend), avanços manuais para o futuro não podem ser impedidos de forma criptográfica no dispositivo.
