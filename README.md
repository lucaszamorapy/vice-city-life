# Vice City Life

Aplicativo mobile pessoal (Android e iOS) de acompanhamento de rotina, treinos e qualidade de vida, com sistema de gamificação baseado em **Activity Windows**, funcionamento 100% offline e persistência local em **SQLite**.

## Stack
- React + TypeScript + Vite + Tailwind CSS
- Capacitor 7 (Android e iOS)
- SQLite (`@capacitor-community/sqlite` nativo / `sql.js` + IndexedDB em ambiente web)
- Lucide Icons + Recharts
- Vitest + Playwright

## Instalação e Execução

```bash
npm install
npm run dev
```

## Testes e Build

```bash
# Testes unitários dos motores de gamificação, SQLite e backup
npm test

# Verificação de tipos e build de produção
npm run build

# Testes E2E mobile (Playwright)
npm run test:e2e
```

## Sincronização Nativa (Capacitor)

```bash
npm run build
npx cap sync
```

Para instruções completas de compilação do APK Android e projeto iOS (Xcode), consulte [docs/BUILD_MOBILE.md](docs/BUILD_MOBILE.md).
Para detalhes de arquitetura e regras das Activity Windows, consulte [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
