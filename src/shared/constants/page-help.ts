export type PageHelpKey =
  | 'home'
  | 'strength'
  | 'cardio'
  | 'focus'
  | 'nutrition'
  | 'sleep'
  | 'leisure'
  | 'activities'
  | 'account';

export interface HelpSectionItem {
  title: string;
  description: string;
}

export interface PageHelpContent {
  title: string;
  accentColor: string;
  summary: string;
  items: HelpSectionItem[];
  tip?: string;
}

export const PAGE_HELP: Record<PageHelpKey, PageHelpContent> = {
  home: {
    title: 'Ajuda — Início',
    accentColor: '#A78BFA',
    summary:
      'Esta é a sua visão geral diária. Cada card mostra o nível, o progresso e o prazo da janela de atividade daquele atributo.',
    items: [
      {
        title: 'Status geral',
        description:
          'Logo abaixo do seu nome aparece sua situação: "Saudável" (tudo em dia), "Em queda" (alguma janela encerrou sem registro) ou "Em pausa" (todos os atributos pausados).',
      },
      {
        title: 'Indicador circular e Nível',
        description:
          'O anel colorido mostra seu progresso até o próximo nível (0–99 Nível 1, 100–199 Nível 2, 200–299 Nível 3, 300+ Nível 4). Níveis conquistados nunca são perdidos.',
      },
      {
        title: 'Estados da janela',
        description:
          'Ativa: prazo aberto para registrar (+20 pts). Concluída: meta do ciclo já cumprida. Recuperação: descanso antes do próximo ciclo. Encerrada: passou do prazo (12h de tolerância; depois -15 pts/dia até -30). Pausada: congelada sem penalidade.',
      },
      {
        title: 'Seções Fitness e Corpo e Nutrição',
        description:
          'Toque em qualquer card (Força, Cardio, Foco, Alimentação, Sono ou Lazer) para abrir os registros, rotinas salvas e a Ajuda específica daquela tela.',
      },
    ],
    tip: 'Cada atributo ganha no máximo +25 pontos por ciclo (+20 ao concluir e +5 de bônus por atividade extra).',
  },

  strength: {
    title: 'Ajuda — Treino de Força',
    accentColor: '#F472B6',
    summary:
      'Acompanhe seus treinos de musculação com grupos musculares, exercícios, séries, repetições, cargas e tempo de recuperação.',
    items: [
      {
        title: 'Registrar Treino',
        description:
          'Toque em "Registrar Treino", escolha os grupos musculares, adicione os exercícios e informe séries, repetições e carga (kg). Ao finalizar, a janela de Força é atualizada.',
      },
      {
        title: 'Grupos em recuperação',
        description:
          'Os grupos treinados recentemente aparecem destacados durante o período de recuperação (padrão 24h). Isso serve apenas de guia e não bloqueia treinar outros grupos musculares.',
      },
      {
        title: 'Rotinas Salvas (Modelos)',
        description:
          'Use "Salvar modelo (concluir depois)" para guardar seu treino fixo (ex: Treino A, B, C) sem pontuar ainda. Quando fizer o treino, toque em "Concluir" para registrar e ganhar os pontos.',
      },
      {
        title: 'Detalhes, edição e exclusão',
        description:
          'Toque em qualquer treino do histórico para ver exercícios e observações, editar ou excluir. Ao excluir o único treino do ciclo atual, os pontos são revertidos e a janela volta para Ativa.',
      },
    ],
  },

  cardio: {
    title: 'Ajuda — Treino Cardiovascular',
    accentColor: '#2DD4BF',
    summary:
      'Registre caminhadas, corridas, bicicleta, esteira ou outras atividades aeróbicas e acompanhe seu tempo e distância acumulados.',
    items: [
      {
        title: 'Resumo no topo',
        description:
          'Mostra o total de sessões registradas, o tempo somado e a distância total em quilômetros.',
      },
      {
        title: 'Registrar Cardio',
        description:
          'Escolha a modalidade, informe a duração em minutos, a distância (opcional) e a intensidade percebida (Leve, Moderada, Intensa ou Máxima).',
      },
      {
        title: 'Rotinas Salvas',
        description:
          'Salve seus cardios mais frequentes como modelo (ex: Corrida 5 km) e conclua com um toque quando realizar a atividade.',
      },
      {
        title: 'Editar ou excluir',
        description:
          'Toque em um card do histórico para editar os dados. Use o ícone de lixeira para excluir (revertendo os pontos caso seja o único registro do ciclo atual).',
      },
    ],
  },

  focus: {
    title: 'Ajuda — Foco',
    accentColor: '#A78BFA',
    summary:
      'Controle suas sessões de concentração, estudos, trabalho, leitura ou projetos e acompanhe sua meta diária em minutos.',
    items: [
      {
        title: 'Cronômetro vs Registro Manual',
        description:
          'Em "Nova Sessão", você pode iniciar o cronômetro em tempo real ou lançar manualmente uma sessão já concluída.',
      },
      {
        title: 'Sessões menores que 1 minuto',
        description:
          'Se o cronômetro for encerrado com menos de 60 segundos, ele é salvo como "< 1 min", não conclui a janela de Foco e não soma pontos.',
      },
      {
        title: 'Meta diária',
        description:
          'A barra de progresso soma todos os minutos focados no dia de hoje em relação à meta diária configurada (padrão: 60 min).',
      },
      {
        title: 'Rotinas Salvas',
        description:
          'Salve sessões recorrentes (ex: Estudar 30 min) como modelo para concluir rapidamente sem preencher o formulário toda vez.',
      },
    ],
    tip: 'Como o ciclo padrão de Foco é 24h, uma janela concluída já garante +20 pts (e +5 pts de bônus se houver segunda sessão no mesmo ciclo).',
  },

  nutrition: {
    title: 'Ajuda — Alimentação',
    accentColor: '#FB923C',
    summary:
      'Registre refeições, alimentos, calorias/macronutrientes opcionais, consumo de água e evolução do peso corporal, sem metas impostas automaticamente.',
    items: [
      {
        title: 'Água hoje',
        description:
          'Use os atalhos +250 ml, +500 ml e +750 ml para somar sua hidratação diária. Se a janela de Alimentação estiver aberta, registrar água também conclui o ciclo.',
      },
      {
        title: 'Peso corporal',
        description:
          'Toque em "Registrar peso" para salvar seu peso atual em kg e manter o histórico local no aparelho.',
      },
      {
        title: 'Refeições e alimentos',
        description:
          'Em "+ Refeição", escolha o tipo (Café, Almoço, Jantar ou Lanche) e adicione os alimentos. Calorias, proteínas, carboidratos e gorduras são totalmente opcionais.',
      },
      {
        title: 'Rotinas Salvas',
        description:
          'Salve refeições que você repete sempre (ex: Café da manhã padrão) como modelo e toque em "Concluir" quando fizer a refeição.',
      },
    ],
  },

  sleep: {
    title: 'Ajuda — Sono',
    accentColor: '#38BDF8',
    summary:
      'Acompanhe seus horários de dormir e acordar, a duração calculada automaticamente e a qualidade subjetiva do descanso.',
    items: [
      {
        title: 'Meta e média semanal',
        description:
          'O resumo mostra sua meta diária de sono (padrão: 8h) e a média dos últimos 7 registros.',
      },
      {
        title: 'Registrar Sono',
        description:
          'Informe a hora em que dormiu e em que acordou; o aplicativo calcula a duração automaticamente (mesmo atravessando a meia-noite) e pede uma nota de qualidade de 1 a 5.',
      },
      {
        title: 'Rotinas Salvas',
        description:
          'Se você costuma dormir no mesmo horário, salve uma rotina de sono como modelo e clique em "Concluir" ao acordar.',
      },
      {
        title: 'Exclusão de registro',
        description:
          'Toque na lixeira para remover um registro. Se era o único registro da janela atual, os pontos são revertidos e a janela volta para Ativa.',
      },
    ],
  },

  leisure: {
    title: 'Ajuda — Lazer',
    accentColor: '#E879F9',
    summary:
      'Equilibre produtividade e saúde acompanhando seus momentos de descanso, jogos, filmes, séries, leitura, passeios e vida social.',
    items: [
      {
        title: 'Registrar Lazer',
        description:
          'Escolha uma categoria (Jogos, Filmes, Séries, Leitura, Passeios, Social, Hobbies ou Descanso), informe o título, a duração em minutos e observações opcionais.',
      },
      {
        title: 'Rotinas Salvas',
        description:
          'Salve atividades frequentes como modelo (ex: Ler 30 min) para concluir com apenas um toque nos próximos dias.',
      },
      {
        title: 'Histórico e exclusão',
        description:
          'Todas as atividades ficam salvas permanentemente em ordem de data. Excluir o único registro do ciclo atual reverte os pontos e reabre a janela.',
      },
    ],
  },

  activities: {
    title: 'Ajuda — Atividades',
    accentColor: '#2DD4BF',
    summary:
      'Aqui fica o histórico unificado de tudo o que você registrou em todas as categorias, com filtros rápidos e gráfico de resumo.',
    items: [
      {
        title: 'Filtros por período',
        description:
          'Alterne entre "Hoje", "7 dias", "30 dias" e "Tudo" para analisar apenas o intervalo desejado.',
      },
      {
        title: 'Filtros por categoria',
        description:
          'Toque nos chips coloridos (Todas, Força, Cardio, Foco, Alimentação, Sono ou Lazer) para focar em um atributo específico.',
      },
      {
        title: 'Resumo e gráfico',
        description:
          'Os cards mostram o total de registros, tempo somado e transações de pontos. O gráfico exibe a distribuição das atividades filtradas por categoria.',
      },
      {
        title: 'Lista cronológica',
        description:
          'Cada linha traz a categoria, o título, a duração, a data/hora e os pontos contabilizados naquele registro.',
      },
    ],
  },

  account: {
    title: 'Ajuda — Conta',
    accentColor: '#A78BFA',
    summary:
      'Personalize seu perfil, ajuste os prazos das janelas de atividade, controle notificações e faça backup completo dos seus dados locais.',
    items: [
      {
        title: 'Perfil do Usuário',
        description:
          'Altere o nome exibido na saudação inicial e a cor do seu avatar. Toque em "Salvar Perfil" para gravar no banco local SQLite.',
      },
      {
        title: 'Atributos e Janelas',
        description:
          'Toque em qualquer atributo para editar a duração da janela (em horas), o tempo de recuperação e os dias de descanso programado (sem penalidade). Use "Pausar" durante viagens ou imprevistos.',
      },
      {
        title: 'Notificações Locais',
        description:
          'Ative ou desative alertas globalmente ou por categoria. Use "Enviar notificação de teste" para verificar o ícone monocromático na barra de status e o ícone colorido no painel.',
      },
      {
        title: 'Backup e Restauração (JSON)',
        description:
          'Exporte um arquivo JSON com todo o histórico, configurações, janelas e pontos. Ao restaurar, o app valida o arquivo e avisa antes de substituir os dados atuais.',
      },
    ],
    tip: 'Todos os dados ficam salvos offline no SQLite do seu aparelho. Faça backups periódicos para não perder seu histórico ao trocar de celular.',
  },
};
