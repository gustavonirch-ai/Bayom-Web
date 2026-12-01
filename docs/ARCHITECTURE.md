# Arquitetura do Bayom

## Camadas da aplicação

1. **Cliente React + Vite (`src/`)**
   - `src/pages/LandingPage.tsx` e `PublicInfoPages.tsx`: páginas públicas institucionais, planos, recursos, escolas, privacidade, termos e ajuda.
   - `src/pages/PlayJoinPage.tsx`: fluxo do estudante via PIN/QR Code sem login, seleção de mascote e interação em tempo real.
   - `src/pages/HostPresentPage.tsx`: controle completo do aplicador pelo celular ou computador (QR Code, bloqueio de sala, contagem regressiva, pausa/retomada, revelação, ranking e remoção/renomeação de participantes).
   - `src/pages/ActivityEditorPage.tsx`: editor completo dos 9 tipos de slide, desfazer/refazer, autossalvamento e gerador de questões por IA via `/api/ai/generate-quiz`.
   - `src/pages/ReportsPages.tsx`, `WorkspaceSettingsPages.tsx`, `AdminPages.tsx`: análises com Recharts, exportação CSV, escola, assinatura e administração.

2. **Servidor Express + WebSocket (`server.ts` & `server/*.ts`)**
   - `server/db.ts`: camada SQLite (`node:sqlite`) com WAL, chaves estrangeiras, índices e seeding automático dos planos comerciais.
   - `server/auth.ts`: hashing `scryptSync`, validação `timingSafeEqual`, tokens opacos persistidos em `auth_tokens` e cookie `HttpOnly`.
   - `server/realtime.ts`: gerenciamento de salas ao vivo em `/ws`, transações `BEGIN IMMEDIATE` para respostas sem condição de corrida, cálculo de pontuação no servidor e ocultação de `correctAnswer` até `status === 'reveal'`.
   - `server/ai.ts`: integração isolada no servidor com `@google/genai` (`gemini-4-hydrogen`) com esquema JSON estrito e contabilização mensal de cotas em `ai_usage`.
   - `server/billing.ts`: integração com Stripe Checkout, Portal de Faturamento e verificação HMAC-SHA256 de webhooks idempotentes.

## Privacidade e proteção de dados (LGPD / ECA)

- Estudantes participam apenas com apelido fictício e token técnico de sessão, sem exigência de CPF, e-mail ou telefone.
- Uploads opcionais de avatar passam por re-renderização em `<canvas>` no navegador para remoção de metadados EXIF.
- Filtro de moderação escolar bloqueia termos impróprios em apelidos, nuvens de palavras e respostas abertas, registrando ocorrências para auditoria administrativa.

## Roadmap de evolução visual

- As ilustrações dos 50 mascotes em `src/components/AvatarIllustration.tsx` combinam geometrias SVG compostas em tempo real; recomenda-se refinamento ilustrativo dedicado por designer gráfico caso a biblioteca seja expandida para pacotes sazonais.
