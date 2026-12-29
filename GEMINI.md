# GEMINI.md — Regras Fundamentais do Projeto Vice City Life

Este arquivo define as regras permanentes que devem ser respeitadas por qualquer agente de IA que trabalhe neste repositório.

## 1. Objetivo do projeto

Desenvolver o **Vice City Life**, um aplicativo pessoal de acompanhamento de hábitos e atividades, inspirado na apresentação visual do aplicativo Fitness visto em GTA 6, mas com identidade visual própria.

O aplicativo deve ajudar o usuário a acompanhar:
- Treinos de força;
- Atividades cardiovasculares;
- Foco e estudos;
- Alimentação e hidratação;
- Sono;
- Lazer e atividades pessoais;
- Evolução dos atributos por meio de janelas de atividade (*Activity Windows*).

Não reproduza logotipos, marcas, telas ou elementos protegidos da Rockstar. A referência é apenas estética e conceitual.

## 2. Regras inegociáveis

1. **Toda a interface deve estar em português brasileiro (PT-BR).** Isso inclui telas, menus, botões, campos, validações, mensagens de erro, notificações, configurações, estados e textos auxiliares.
2. O produto é um **aplicativo mobile para Android e iOS**, não um dashboard administrativo e não um site desktop adaptado.
3. Priorize uma experiência mobile-first, fluida, acessível e consistente.
4. O aplicativo deve funcionar offline e não pode depender de uma API própria, backend, hospedagem ou serviço externo pago para suas funções principais.
5. Os dados do usuário devem ser armazenados localmente em SQLite.
6. Preserve os dados e o histórico do usuário. Nunca apague registros antigos apenas porque uma janela de atividade expirou.
7. Não invente funcionalidades, regras de negócio ou dados. Quando houver ambiguidade que altere o comportamento do produto, apresente a dúvida e aguarde uma decisão antes de implementar.
8. Não remova, substitua ou simplifique funcionalidades existentes sem explicar o motivo e obter autorização.
9. Não declare testes como aprovados se eles não foram executados.
10. Não considere a tarefa concluída apenas porque a aplicação abre no navegador.

## 3. Stack e arquitetura

Utilize como padrão:
- React;
- TypeScript;
- Vite;
- Tailwind CSS;
- Capacitor para empacotamento nativo Android e iOS;
- SQLite para persistência local;
- Lucide para ícones;
- Recharts somente quando gráficos forem realmente necessários.

### Diretrizes técnicas

- Mantenha a maior parte da lógica e da interface compartilhada entre Android e iOS.
- Use plugins nativos do Capacitor quando houver necessidade de integração com o sistema operacional.
- Não migre para Expo, React Native ou outra stack sem apresentar uma justificativa técnica e obter aprovação.
- Não introduza backend, autenticação externa, analytics, telemetria ou serviços pagos sem autorização.
- Separe componentes visuais, regras de negócio, persistência e integrações nativas.
- Mantenha a lógica de gamificação independente dos componentes de interface.
- Prefira componentes reutilizáveis, tipagem explícita e funções pequenas com responsabilidade única.
- Evite abstrações desnecessárias, dependências redundantes e refatorações fora do escopo.
- Valide entradas e trate erros de forma clara, sem esconder falhas.
- Não armazene dados importantes somente em estado de memória ou `localStorage`; use o banco SQLite como fonte persistente.
- Utilize migrations versionadas para alterações no banco de dados.
- Preserve integridade referencial, transações e índices adequados.

## 4. Compatibilidade mobile

Toda funcionalidade deve ser pensada para Android e iOS.

- Respeite as safe areas, notch, barra de status e indicador de início do iPhone.
- Garanta uso adequado em diferentes tamanhos e densidades de tela.
- Não dependa de hover.
- Utilize áreas de toque confortáveis.
- Evite textos cortados, elementos sobrepostos e rolagem horizontal acidental.
- Teclado virtual não deve encobrir campos ou ações importantes.
- Formulários, modais, listas e navegação devem funcionar por toque.
- Trate corretamente o ciclo de vida do aplicativo, incluindo retorno do background.
- Não dependa de timers em memória para calcular prazos ou progresso.
- Solicite somente permissões realmente necessárias e explique sua finalidade ao usuário.

## 5. Interface e identidade visual

A interface deve seguir uma estética escura, moderna e compacta, inspirada em aplicativos de acompanhamento físico.

Diretrizes:
- Tema escuro como padrão;
- Fundo preto ou grafite;
- Cards compactos com cantos arredondados;
- Hierarquia visual clara;
- Indicadores circulares de progresso;
- Uso equilibrado de rosa, roxo, azul-petróleo e verde-água como cores de destaque;
- Tipografia legível e consistente;
- Ícones simples e coerentes;
- Animações discretas e funcionais.

Evite:
- Aparência de painel administrativo;
- Cards excessivamente grandes;
- Gradientes e efeitos em excesso;
- Poluição visual;
- Elementos decorativos que prejudiquem a leitura;
- Componentes que pareçam controles de desktop.

A navegação principal deve ser adequada ao celular, com acesso rápido a **Início**, **Atividades** e **Conta**.

## 6. Funcionalidades e integridade dos dados

O aplicativo contempla, entre outras funcionalidades:

- **Início:** resumo dos atributos, níveis, progresso e situação das janelas.
- **Treino de força:** histórico, grupos musculares, exercícios, séries, repetições, cargas, duração e observações.
- **Cardio:** modalidade, duração, distância, intensidade percebida e observações.
- **Foco:** sessões cronometradas, estudos, tarefas e metas.
- **Alimentação:** refeições, alimentos, calorias e macronutrientes opcionais, água e peso corporal.
- **Sono:** horários, duração, qualidade subjetiva e histórico.
- **Lazer:** jogos, filmes, séries, leitura, passeios, socialização, hobbies e descanso.
- **Atividades:** histórico geral, filtros e estatísticas.
- **Conta:** perfil, preferências, janelas, notificações, backup e restauração.

Regras:
- Registros devem permitir criação, consulta, edição e exclusão quando aplicável.
- Confirme antes de ações destrutivas.
- Não estabeleça metas nutricionais ou restrições alimentares automaticamente.
- Não invente informações nutricionais nem dependa de APIs externas para registrar refeições.
- Mantenha histórico consultável e ordenado por data.
- Use datas e horários reais, armazenados de maneira consistente.

## 7. Activity Windows e progressão

A gamificação utiliza **Activity Windows**, e não um sistema genérico de XP.

Cada atributo possui progresso independente, nível, pontos, janela de atividade, período de recuperação e estado.

Estados internos previstos:
- `ACTIVE`;
- `RECOVERY`;
- `COMPLETED`;
- `CLOSED`;
- `PAUSED`.

Na interface, apresente esses estados em português:
- Ativa;
- Recuperação;
- Concluída;
- Encerrada;
- Pausada.

### Níveis

- Nível 1 — Iniciante: 0 a 99 pontos;
- Nível 2 — Ativo: 100 a 199 pontos;
- Nível 3 — Avançado: 200 a 299 pontos;
- Nível 4 — Elite: 300 pontos ou mais.

### Regras gerais já definidas

- Cada atributo tem uma janela configurável.
- A atividade válida atualiza o progresso do atributo correspondente.
- O período de recuperação deve ser respeitado quando aplicável.
- Grupos musculares devem ser considerados separadamente no treino de força, evitando bloquear indevidamente outros grupos.
- A expiração de uma janela não apaga o histórico da atividade.
- Após a janela expirar, existe uma tolerância de 12 horas.
- Após a tolerância, a perda prevista é de 15 pontos por dia, limitada a 30 pontos por ciclo perdido.
- Uma nova atividade válida interrompe a perda e inicia um novo ciclo, conforme as regras aprovadas.
- Níveis conquistados são permanentes: a perda de pontos não rebaixa o nível já alcançado.
- O usuário pode pausar temporariamente um atributo. Durante a pausa, janelas e penalidades ficam suspensas.
- Descansos programados não devem gerar penalidades.
- Registre transações de pontos para permitir auditoria e histórico.
- Evite aplicar a mesma pontuação ou penalidade mais de uma vez.

### Parâmetros iniciais sugeridos

| Atributo | Frequência inicial | Janela inicial |
|---|---:|---:|
| Força | 3–4 vezes por semana | 72 horas |
| Cardio | 2–3 vezes por semana | 72 horas |
| Foco | Diário | 24 horas |
| Alimentação | Diário | 24 horas |
| Sono | Diário | 24 horas |
| Lazer | 3–4 vezes por semana | 72 horas |

Esses parâmetros devem ser configuráveis.

### Atenção: não presumir regras ainda ambíguas

As regras acima não resolvem sozinhas todos os cenários. Antes de implementar ou alterar o motor de progressão, identifique e esclareça, por exemplo:
- Como uma frequência semanal interage com uma janela contínua de 72 horas;
- O que caracteriza uma atividade válida para cada atributo;
- Quando uma atividade adicional pode gerar pontos;
- Como a recuperação se relaciona com a abertura da próxima janela;
- Como descansos programados são cadastrados e respeitados;
- Como tratar mudança manual do relógio do dispositivo.

Não tome decisões silenciosas sobre essas regras. Documente as decisões aprovadas e implemente testes para elas.

### Implementação do motor

- Separe `window-engine` e `progression-engine`.
- Persista início, término, recuperação, pausa e estado das janelas.
- Recalcule o estado ao abrir o app e ao retornar do background.
- Não dependa de `setInterval` ou timers em memória para determinar o estado real.
- Use timestamps consistentes.
- Evite duplicidade por meio de operações idempotentes e transações.
- Considere alterações no relógio do dispositivo e documente os limites de proteção possíveis em um app totalmente offline.

## 8. Persistência, backup e privacidade

- SQLite local é a fonte de verdade dos dados.
- O app deve funcionar sem conexão com a internet.
- Implemente backup e restauração em JSON.
- O backup deve incluir perfil, configurações, atividades, histórico, atributos, pontos e transações.
- Valide o arquivo antes de restaurar.
- Informe claramente o que será substituído durante uma restauração.
- Evite perda de dados em migrações e atualizações.
- Não envie dados pessoais para serviços externos.
- Não inclua chaves, tokens, senhas ou segredos no repositório.

## 9. Notificações

- Utilize notificações locais do dispositivo.
- Permita configurar quais categorias podem notificar.
- Evite notificações excessivas ou repetitivas.
- Respeite permissões e particularidades de Android e iOS.
- Recalcule e reprograme notificações quando janelas, horários ou preferências mudarem.
- A ausência de permissão não pode impedir o uso do restante do aplicativo.

## 10. Processo obrigatório de trabalho

Antes de implementar uma tarefa:

1. Leia este arquivo e os arquivos relevantes do projeto.
2. Entenda a arquitetura e o comportamento existente.
3. Identifique o escopo e os possíveis impactos.
4. Apresente um plano curto para tarefas de médio ou grande porte.
5. Aponte ambiguidades que possam alterar regras de negócio.
6. Não reescreva partes não relacionadas ao pedido.

Durante a implementação:

- Trabalhe em etapas pequenas e verificáveis.
- Preserve padrões existentes quando forem adequados.
- Não faça alterações em massa sem necessidade.
- Não desative testes, lint ou validações para fazer a tarefa passar.
- Não esconda erros com `any`, casts indiscriminados, `@ts-ignore` ou tratamento vazio.
- Atualize tipos, migrations e documentação quando necessário.
- Execute verificações após cada etapa relevante.

Ao finalizar:

1. Execute os testes pertinentes.
2. Execute lint, verificação de tipos e build, quando disponíveis.
3. Valide a interface em tamanhos de tela mobile.
4. Informe exatamente o que foi alterado.
5. Liste testes executados e seus resultados.
6. Informe limitações, pendências e testes que não puderam ser realizados.
7. Nunca afirme que Android ou iOS foi validado em dispositivo físico se isso não ocorreu.
8. Não faça commit automaticamente. Apresente uma sugestão de mensagem de commit e aguarde autorização.

## 11. Testes obrigatórios

Crie e mantenha testes para:

### Funcionalidades
- Navegação e perfil;
- CRUD de treinos, exercícios e séries;
- Registro de cardio;
- Foco e sessões;
- Alimentação, água e peso;
- Sono;
- Lazer;
- Histórico geral e filtros;
- Configurações dos atributos;
- Backup e restauração.

### Activity Windows
- Abertura e conclusão de janela;
- Atividade válida e atualização de pontos;
- Recuperação;
- Expiração;
- Tolerância de 12 horas;
- Penalidade diária;
- Limite de perda por ciclo;
- Interrupção da penalidade;
- Permanência do nível conquistado;
- Pausa e retomada;
- Descanso programado;
- Ausência de pontuação ou penalidade duplicada;
- Persistência após fechar e reabrir o app.

Use relógio controlado ou fake timers para testar a passagem do tempo. Não aguarde dias reais para validar regras temporais.

### Mobile e persistência
- Funcionamento offline;
- Persistência após reinicialização;
- SQLite e migrations;
- Notificações;
- Safe areas;
- Teclado virtual;
- Diferentes resoluções;
- Ausência de cortes e rolagem horizontal indevida.

Testes de navegador não substituem validação nativa.

## 12. Android e iOS: ambiente de desenvolvimento

O desenvolvimento principal ocorre em Windows e utiliza Capacitor.

### Android
- Gere e valide o projeto Android.
- Teste em emulador e, quando disponível, em dispositivo físico.
- Gere APK instalável quando solicitado.
- Configure nome, ícone, splash screen e permissões.
- Documente o processo para gerar novas versões.

### iOS
- Mantenha o projeto iOS do Capacitor atualizado.
- Não alegue que é possível compilar o projeto iOS nativamente no Windows.
- A compilação iOS exige macOS e Xcode, localmente ou por serviço de build em nuvem.
- Documente os passos de build, assinatura e instalação.
- Diferencie claramente build de simulador e build instalável em iPhone físico.
- Explique requisitos de certificados, provisionamento e conta Apple quando forem relevantes.
- Não prometa instalação permanente gratuita em iPhone. Métodos de assinatura gratuita podem exigir renovação periódica e possuem limitações.
- Não altere a arquitetura do projeto apenas porque o computador principal usa Windows.

## 13. Organização e documentação

- Mantenha nomes de arquivos, funções e variáveis consistentes.
- Prefira nomes técnicos em inglês no código e textos em PT-BR na interface.
- Documente decisões importantes de arquitetura e regras de negócio.
- Não deixe código morto, telas fictícias ou botões sem ação.
- Não use dados mockados em funcionalidades que aparentem estar concluídas, salvo em ambientes de desenvolvimento claramente identificados.
- Atualize o README quando mudar comandos, configuração ou processo de build.

## 14. Critério de conclusão

Uma tarefa só pode ser considerada concluída quando:
- O comportamento solicitado estiver implementado;
- A interface estiver em PT-BR;
- A persistência estiver correta, quando aplicável;
- Os testes pertinentes tiverem sido executados;
- O build e as verificações disponíveis tiverem sido executados;
- As limitações reais estiverem documentadas;
- Nenhuma funcionalidade existente tiver sido quebrada silenciosamente.

**Regra final:** priorize confiabilidade, clareza, preservação dos dados e experiência mobile. Não sacrifique essas qualidades para entregar uma implementação rápida ou apenas visualmente convincente.
