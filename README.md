# Bayom — Plataforma de Apresentações e Competições Educativas ao Vivo

O **Bayom** (`bayom.site`) é uma plataforma SaaS educacional em português brasileiro (`pt-BR`) projetada para apresentações interativas, quizzes ao vivo, votações, nuvens de palavras, atividades colaborativas e competições escolares em tempo real — com operação completa mesmo quando todos os participantes e o aplicador utilizam exclusivamente celulares.

## Visão geral técnica

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide React, Recharts, React Router DOM e suporte PWA (`vite-plugin-pwa`).
- **Backend & Tempo Real**: Node.js 22+, Express, WebSocket (`ws`) com estado autoritativo no servidor e persistência transacional em SQLite nativo (`node:sqlite` em `data/bayom.db` com modo WAL e chaves estrangeiras).
- **Validação & Segurança**: Zod na validação de entrada, hashes de senha via `scryptSync` com `timingSafeEqual`, cookies `HttpOnly`, controle de acesso baseado em papéis (`aplicador`, `gestor`, `admin`), isolamento por proprietário/instituição e filtro de moderação escolar.
- **IA Educacional (Opcional)**: Geração estruturada de questões via `@google/genai` exclusivamente no servidor (`server/ai.ts`) quando `GEMINI_API_KEY` está configurada, com cota mensal por plano.
- **Pagamentos (Opcional)**: Integração Stripe via API oficial (`server/billing.ts`) com verificação HMAC de webhook quando variáveis `STRIPE_*` são configuradas.

> **Nota de persistência**: Nesta instalação, o armazenamento e o controle em tempo real utilizam o servidor Node.js com banco local SQLite (`data/bayom.db`) e WebSockets autoritativos (`/ws`), conforme solicitação de continuar integralmente em arquivos. Modelos de regras e índices de referência para eventual adoção de Firebase encontram-se documentados em `docs/ARCHITECTURE.md`.

## Requisitos

- Node.js >= 22.13 (com suporte nativo a `node:sqlite`)
- npm >= 10

## Instalação e execução local

```bash
npm install
cp .env.example .env
npm run dev
```

A aplicação fica disponível em `http://localhost:3000`.

### Scripts disponíveis

- `npm run dev` — Inicia servidor Express + WebSocket + Vite middleware na porta `3000`.
- `npm run build` — Compila o bundle de produção em `dist/`.
- `npm run start` — Executa servidor em modo produção (`NODE_ENV=production`) servindo `dist/`.
- `npm run lint` — Executa verificação TypeScript (`tsc --noEmit`).
- `npm test` — Executa testes de integração de API e WebSocket (`tsx --test tests/*.test.ts`).

## Variáveis de ambiente

Consulte `.env.example` para todas as chaves opcionais e obrigatórias (`GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_ESCOLA`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_PASSCODE`, `BAYOM_DB_PATH`).

## Documentação adicional

- `docs/ARCHITECTURE.md` — Arquitetura de dados, rotas e fluxo em tempo real
- `docs/DEPLOY_HOSTINGER_CLOUDRUN.md` — Guia de publicação em Cloud Run e apontamento DNS na Hostinger
- `docs/SECURITY_CHECKLIST.md` — Controles implementados e recomendações de produção
- `docs/BACKUP.md` — Rotina de backup e restauração do banco SQLite
- `CHANGELOG.md` — Registro inicial de versão

- [Configuração Vercel/Supabase e limitações atuais](docs/DEPLOY_VERCEL.md)
