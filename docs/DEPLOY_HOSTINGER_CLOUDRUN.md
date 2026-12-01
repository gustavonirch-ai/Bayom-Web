# Publicação em Google Cloud Run e DNS na Hostinger (`bayom.site`)

Este guia descreve os passos manuais recomendados para publicar o Bayom em produção sem alterar registros externos automaticamente.

## 1. Build e container no Cloud Run

1. Garanta `npm run build` sem erros.
2. Utilize uma imagem Node.js 22 (`node:22-slim`), instalando dependências de produção e iniciando com `npm run start` na porta `3000` (ou `PORT` fornecida pelo Cloud Run).
3. Configure as variáveis de ambiente no serviço Cloud Run:
   - `NODE_ENV=production`
   - `APP_URL=https://bayom.site`
   - `GEMINI_API_KEY` (opcional, para geração de questões por IA)
   - `STRIPE_SECRET_KEY`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_ESCOLA`, `STRIPE_WEBHOOK_SECRET` (opcionais, para cobrança real)
   - `ADMIN_PASSCODE` (recomendado, código secreto para ativar o perfil de administrador)
4. Como o SQLite local grava em `data/bayom.db`, monte um volume persistente (Cloud Storage FUSE ou disco dedicado) ou utilize apenas uma instância (`max-instances=1`) se mantiver SQLite em arquivo.

## 2. Mapeamento de domínio personalizado no Cloud Run

1. No console do Cloud Run, acesse **Gerenciar domínios personalizados** e adicione `bayom.site` e `www.bayom.site`.
2. Anote os registros DNS fornecidos pelo Google Cloud (`A`, `AAAA`, `CNAME` e registro `TXT` de verificação no Search Console).

## 3. Configuração de DNS na Hostinger

No painel **DNS Zone Editor** do domínio `bayom.site` na Hostinger:

1. **Verificação de propriedade**: adicione o registro `TXT` fornecido pelo Google para `@`.
2. **Domínio raiz (`bayom.site`)**: adicione os registros `A` e `AAAA` fornecidos pelo Cloud Run apontando para `@`.
3. **Subdomínio `www`**: adicione o registro `CNAME` com nome `www` apontando para `ghs.googlehosted.com.` (ou o alvo indicado pelo Cloud Run).
4. Aguarde a propagação DNS e emissão automática do certificado TLS/HTTPS gerenciado pelo Google Cloud.
