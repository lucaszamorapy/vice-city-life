# 🌴 Vice City Life

Aplicativo mobile pessoal para acompanhamento de rotina, treinos e qualidade de vida, inspirado na estética e na experiência de interface apresentada em GTA 6.

O **Vice City Life** combina organização pessoal, monitoramento de atividades e gamificação por meio do sistema **Activity Windows**, permitindo acompanhar diferentes aspectos da rotina e visualizar a evolução dos hábitos ao longo do tempo.

Desenvolvido com foco em dispositivos móveis, o aplicativo oferece funcionamento **100% offline**, armazenamento local com SQLite e uma experiência multiplataforma para Android e iOS.

## ✨ Funcionalidades

- **Treinos:** registro e acompanhamento de atividades de força.
- **Cardio:** monitoramento de atividades cardiovasculares.
- **Foco:** acompanhamento de períodos de concentração e produtividade.
- **Alimentação:** registro de hábitos alimentares.
- **Sono:** acompanhamento da rotina de descanso.
- **Lazer:** registro de atividades de entretenimento e tempo livre.
- **Activity Windows:** sistema de gamificação para acompanhar a consistência e evolução das atividades.
- **Histórico:** visualização do progresso e das atividades registradas.
- **Notificações locais:** lembretes diretamente no dispositivo.
- **Backup e restauração:** exportação e recuperação dos dados pessoais.

## 🛠️ Tecnologias

| Tecnologia         | Utilização                          |
| ------------------ | ----------------------------------- |
| React              | Construção da interface             |
| TypeScript         | Tipagem estática                    |
| Vite               | Build e ambiente de desenvolvimento |
| Tailwind CSS       | Estilização                         |
| Capacitor 7        | Integração e execução mobile        |
| SQLite             | Persistência local nativa           |
| sql.js + IndexedDB | Persistência no ambiente web        |
| Lucide Icons       | Iconografia                         |
| Recharts           | Visualização de dados e gráficos    |
| Vitest             | Testes unitários                    |
| Playwright         | Testes End-to-End                   |

## 📁 Estrutura e arquitetura

O projeto utiliza uma arquitetura multiplataforma, compartilhando a base de código entre os ambientes web e mobile.

- **Android/iOS:** integração nativa por meio do Capacitor.
- **Banco de dados mobile:** SQLite nativo.
- **Banco de dados web:** sql.js com persistência em IndexedDB.
- **Offline-first:** os dados são armazenados localmente, sem dependência de backend ou conexão com a internet para o funcionamento principal.

## 🚀 Instalação e execução

### Pré-requisitos

- Node.js
- npm
- Para desenvolvimento Android: JDK 21 e Android SDK.

### Instalar dependências

```bash
npm install
```

### Executar em desenvolvimento

```bash
npm run dev
```

## 🧪 Testes e build

### Testes unitários

Executa os testes dos motores de gamificação, SQLite e funcionalidades de backup.

```bash
npm test
```

### Verificação de tipos e build de produção

```bash
npm run build
```

### Testes End-to-End

Executa os testes de interface e fluxos da aplicação com Playwright.

```bash
npm run test:e2e
```

## 📱 Desenvolvimento mobile

O Capacitor é responsável por integrar a aplicação web aos ambientes nativos Android e iOS.

Para sincronizar as alterações com os projetos nativos:

```bash
npm run build
npx cap sync
```

Para abrir os projetos nativos:

```bash
npx cap open android
npx cap open ios
```

> A compilação e distribuição do aplicativo iOS exigem o ambiente de desenvolvimento da Apple (Xcode), normalmente em um dispositivo macOS.

Para instruções detalhadas de compilação e configuração, consulte:

- [Guia de Build Mobile](docs/BUILD_MOBILE.md)
- [Documentação de Arquitetura](docs/ARCHITECTURE.md)

## 🎨 Conceito visual

O Vice City Life utiliza uma identidade visual inspirada no universo de Vice City, com interface escura, elementos neon e foco em uma experiência mobile moderna e intuitiva.

## 📌 Status do projeto

Projeto pessoal em desenvolvimento, com foco no aprendizado, experimentação e aprimoramento de tecnologias para aplicações mobile multiplataforma.

---

**Vice City Life** — Organize sua rotina. Acompanhe sua evolução. Viva no seu ritmo. 🌴
