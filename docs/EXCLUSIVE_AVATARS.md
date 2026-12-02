# Avatares exclusivos e placar por rodada

O seletor tem quatro opções reservadas à conta verificada e com permissão de foto personalizada. Os nomes são definidos no frontend e novamente no backend, a partir do ID do personagem. A seleção não fica disponível aos demais participantes; o personagem e o nome aparecem normalmente no placar da sala.

O placar usa o estado sincronizado do servidor durante reveal, leaderboard e finished, respeitando a opção de ranking da atividade. O pódio é responsivo e a lista inclui todos os demais participantes. Apenas a entrada exclusive-patinho usa o vídeo silencioso, em loop e sem abrir uma tela extra. Se o vídeo falhar ou o usuário preferir menos movimento, usa o avatar estático.

## Arquivos de mídia

Copiar os seguintes arquivos para o repositório, mantendo os caminhos:

- public/images/exclusivos/banana.webp
- public/images/exclusivos/aranha.webp
- public/images/exclusivos/palhacinho.webp
- public/images/exclusivos/patinho.webp
- public/videos/patinho-amarelinho.mp4

A biblioteca não oferece opções exclusivas cujos arquivos não carregam. As mídias não estão incluídas neste commit de código. Após copiá-las, publique a versão do frontend e a Edge Function bayom-api atualizada. A função atual mantém o fluxo de participantes sem cadastro; a identidade é validada no servidor para os IDs exclusivos.

## Validação

Executar npm run lint, npm test e npm run build. Em uma partida de teste: confirmar as quatro opções para a conta reservada, verificar os nomes automáticos, entrar com outro usuário e verificar que não consegue selecionar ou enviar os IDs exclusivos, responder uma rodada, conferir o placar no aplicador e em dois participantes, confirmar o vídeo silencioso somente na equipe patinho amarelinho, e conferir que atividades sem ranking não exibem o placar.
