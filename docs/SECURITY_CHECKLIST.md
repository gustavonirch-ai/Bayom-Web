# Checklist de Segurança — Bayom

- [x] **Segredos apenas no servidor**: `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` e `ADMIN_PASSCODE` nunca são enviados ao bundle do navegador.
- [x] **Autenticação resistente**: senhas armazenadas com `scryptSync` + salt aleatório por usuário e comparação em tempo constante (`timingSafeEqual`). Cookies `HttpOnly` com `SameSite=None; Secure; Partitioned` em HTTPS.
- [x] **RBAC no servidor**: rotas `/api/admin/*` exigem `requireAuth` e `requireAdmin` verificados em banco a cada requisição. Novo cadastro nunca aceita `role: 'admin'` no payload.
- [x] **Autorização de posse**: atividades, sessões, controles ao vivo e relatórios validam `owner_id` / `host_id` no servidor.
- [x] **Proteção de gabarito**: respostas corretas (`correctAnswer`) não são incluídas no `PublicSlideView` enquanto a sessão não atingir `status === 'reveal'`.
- [x] **Integridade transacional**: submissão de respostas usa `BEGIN IMMEDIATE` com chave única `(session_id, participant_id, slide_id)` e recálculo de pontos apenas no servidor.
- [x] **Rate limiting e validação**: rotas de autenticação e entrada por PIN possuem limitador deslizante e esquemas Zod estritos.
- [x] **Privacidade de upload**: imagens enviadas são re-codificadas via `<canvas>` para remoção de metadados EXIF.
- [ ] **Antes do lançamento comercial em produção**: configurar `ADMIN_PASSCODE` forte, revisar textos jurídicos em `/privacidade` e `/termos` com assessoria especializada, configurar webhook oficial Stripe e habilitar backups automatizados do volume de dados.
