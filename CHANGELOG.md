# Changelog

## [1.0.0] — Lançamento inicial Bayom

### Adicionado
- Identidade visual proprietária (`#235C41`, `#102E24`, `#377653`, `#C5E5A0`, `#F5F5EB`, `#14251E`), logotipo geométrico de cavalo de xadrez, variações SVG em `/public/brand/` e ícones PWA.
- Landing page editorial em português brasileiro (`pt-BR`) com demonstração interativa de quiz, enquete e nuvem de palavras.
- Fluxo de autenticação com cadastro, login, confirmação de e-mail, recuperação de senha, exclusão de conta (LGPD) e inicialização administrativa segura.
- Onboarding rápido do aplicador com clonagem imediata de 4 modelos pedagógicos prontos.
- Editor mobile-first com 9 formatos de slides (`multiple_choice`, `true_false`, `poll`, `word_cloud`, `open_question`, `scale`, `info`, `ordering`, `matching`), desfazer/refazer, autossalvamento, pré-visualização mobile e gerador assistido por Gemini no servidor.
- Fluxo de entrada por PIN de 6 dígitos ou QR Code sem cadastro obrigatório de estudantes (`/jogar` e `/jogar/:pin`), escolha entre 50 mascotes ilustrados em 10 espécies e suporte a equipes multidispositivo.
- Sincronização em tempo real via WebSockets (`/ws`) com temporizador autoritativo no servidor, bloqueio contra respostas duplicadas, ocultação de gabarito antes da revelação e ranking ao vivo.
- Relatórios com gráficos Recharts, comparação entre sessões, impressão e exportação CSV.
- Gestão institucional (`/app/escola`), biblioteca completa (`/app/biblioteca`), assinaturas (`/app/assinatura`) e painel administrativo (`/admin/*`).
