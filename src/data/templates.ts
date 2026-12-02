import type { Activity, Slide } from '../types/bayom';

type TemplateSlide = Omit<Slide, 'id' | 'activityId' | 'orderIndex'>;
interface BayomTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  grade: string;
  theme: Activity['theme'];
  competitionMode: Activity['competitionMode'];
  slides: TemplateSlide[];
}

function question(title: string, choices: string[], correct: number, explanation: string): TemplateSlide {
  const options = choices.map((text, i) => ({ id: 'opt-' + (i + 1), text }));
  return { type: 'multiple_choice', title, body: '', imageUrl: null, timeLimitSec: 30,
    points: 100, options, correctAnswer: options[correct].id, explanation, scaleMin: 1, scaleMax: 5 };
}

function poll(title: string, choices: string[]): TemplateSlide {
  return { type: 'poll', title, body: '', imageUrl: null, timeLimitSec: 30, points: 0,
    options: choices.map((text, i) => ({ id: 'opt-' + (i + 1), text })),
    correctAnswer: null, explanation: '', scaleMin: 1, scaleMax: 5 };
}

type Fact = [string,string,string,string,string];
function factSlides(rows: Fact[]): TemplateSlide[] {
  return rows.map(([title,answer,...others],i)=>{
    const choices=[...others]; const position=(i*3+1)%4; choices.splice(position,0,answer);
    return question(title,choices,position,'Resposta de referência: '+answer+'.');
  });
}
const scienceExtra = factSlides([["Qual órgão bombeia o sangue?","Coração","Pulmão","Estômago","Rim"],["Qual estrutura protege o cérebro?","Crânio","Fêmur","Costela","Úmero"],["Qual estado da água tem forma própria?","Sólido","Líquido","Gasoso","Vapor"],["Qual processo transforma líquido em gás?","Vaporização","Solidificação","Fusão","Condensação"],["Qual estrela ilumina a Terra?","Sol","Lua","Marte","Vênus"],["Qual destes é um mamífero?","Golfinho","Sardinha","Lagarto","Sapo"],["Qual parte da planta absorve água do solo?","Raiz","Flor","Fruto","Semente"],["Qual sentido detecta sons?","Audição","Visão","Olfato","Paladar"],["Qual material é atraído por um ímã comum?","Ferro","Madeira","Vidro","Papel"],["Qual instrumento mede temperatura?","Termômetro","Régua","Balança","Relógio"],["Qual fonte de energia usa o vento?","Eólica","Térmica a carvão","Nuclear","Geotérmica"],["Qual é uma prática de conservação de água?","Fechar torneiras sem uso","Deixar torneiras abertas","Desperdiçar água","Ignorar vazamentos"],["Qual animal é invertebrado?","Borboleta","Cachorro","Pinguim","Jacaré"],["Qual planeta é conhecido pelos anéis mais visíveis?","Saturno","Mercúrio","Terra","Marte"],["Qual gás é necessário à respiração humana?","Oxigênio","Hélio","Neônio","Argônio"],["Qual destes alimentos vem de uma raiz?","Cenoura","Maçã","Uva","Milho"],["Qual processo forma gotas de água a partir de vapor?","Condensação","Fusão","Sublimação","Solidificação"]] as Fact[]);
const languageExtra = factSlides([["Qual palavra é um substantivo?","Montanha","Correr","Rapidamente","Bonito"],["Qual palavra indica uma ação?","Estudar","Azul","Mesa","Calma"],["Qual sinal encerra uma pergunta direta?","Interrogação","Vírgula","Dois-pontos","Hífen"],["Qual palavra indica uma qualidade?","Alegre","Cadeira","Nadar","Ontem"],["Qual é o antônimo de quente?","Frio","Morno","Calor","Fervente"],["Qual palavra tem sentido semelhante a feliz?","Contente","Triste","Cansado","Distante"],["Qual palavra está no plural?","Livros","Caderno","Papel","Caneta"],["Qual palavra indica tempo?","Amanhã","Aqui","Mesa","Verde"],["Qual pronome indica quem fala?","Eu","Ele","Ela","Eles"],["Qual palavra nomeia um lugar?","Biblioteca","Sorrir","Lentamente","Gentil"],["Qual é o antônimo de perto?","Longe","Próximo","Ao lado","Aqui"],["Qual palavra está no feminino?","Professora","Professor","Menino","Gato"],["Qual palavra tem três sílabas?","Janela","Sol","Mar","Flor"],["Qual sinal separa itens de uma enumeração?","Vírgula","Interrogação","Exclamação","Hífen"],["Qual palavra indica modo?","Devagar","Amanhã","Escola","Mesa"],["Qual palavra é uma conjunção?","Mas","Casa","Bonito","Andar"],["Qual palavra está no diminutivo?","Casinha","Casarão","Casa","Casas"],["Qual gênero textual apresenta instruções para preparar alimentos?","Receita","Poema","Notícia","Conto"]] as Fact[]);
const geography = factSlides([["Qual oceano banha a costa brasileira?","Atlântico","Índico","Ártico","Pacífico"],["Qual é a capital do Amazonas?","Manaus","Belém","Porto Velho","Boa Vista"],["Qual região abriga o estado do Amazonas?","Norte","Sul","Sudeste","Centro-Oeste"],["Qual é a capital federal brasileira?","Brasília","São Paulo","Rio de Janeiro","Salvador"],["Qual continente abriga o Brasil?","América do Sul","Europa","África","Ásia"],["Qual linha imaginária divide a Terra em hemisférios norte e sul?","Equador","Greenwich","Trópico de Capricórnio","Círculo Polar Ártico"],["Qual instrumento indica direções?","Bússola","Termômetro","Cronômetro","Microscópio"],["Qual direção é oposta ao norte?","Sul","Leste","Oeste","Nordeste"],["Qual bioma é associado à floresta tropical amazônica?","Amazônia","Pampa","Caatinga","Pantanal"],["Qual bioma é conhecido por vegetação adaptada à seca no semiárido?","Caatinga","Amazônia","Pampa","Mata Atlântica"],["Qual é uma representação reduzida da superfície terrestre?","Mapa","Calendário","Gráfico de barras","Relógio"],["Qual elemento de um mapa explica os símbolos?","Legenda","Título apenas","Margem","Moldura"],["Qual elemento relaciona distância no mapa e distância real?","Escala","Latitude","Título","Legenda"],["Qual é uma forma de relevo elevada?","Montanha","Planície","Praia","Várzea"],["Qual é um curso natural de água?","Rio","Rodovia","Túnel","Viaduto"],["Qual continente abriga o Egito?","África","Europa","Oceania","América"],["Qual continente abriga o Japão?","Ásia","África","Europa","Oceania"],["Qual é a maior floresta tropical do mundo?","Amazônica","Taiga","Tundra","Savana"],["Qual movimento da Terra está associado à alternância de dia e noite?","Rotação","Translação","Evaporação","Erosão"],["Qual termo descreve o desgaste do relevo por água e vento?","Erosão","Fotossíntese","Condensação","Fusão"]] as Fact[]);
const digital = factSlides([["O que torna uma senha mais resistente?","Ser longa e exclusiva","Ser o nome do usuário","Ser igual em todos os sites","Ser 123456"],["O que fazer com um código de verificação?","Mantê-lo privado","Publicá-lo","Enviá-lo a desconhecidos","Usá-lo como apelido"],["Qual recurso adiciona uma segunda etapa de segurança?","Autenticação em dois fatores","Papel de parede","Modo escuro","Zoom"],["O que verificar antes de abrir um link desconhecido?","Origem e endereço","Cor do texto","Tamanho da fonte","Número de imagens"],["O que é um backup?","Cópia de segurança","Senha pública","Atalho","Anúncio"],["Qual prática protege dados em um aparelho compartilhado?","Sair da conta","Salvar a senha em público","Deixar a conta aberta","Desativar bloqueio"],["Qual arquivo costuma armazenar uma imagem?","PNG","MP3","WAV","TXT"],["Qual formato costuma armazenar áudio?","MP3","PNG","JPG","SVG"],["Qual programa permite acessar páginas da web?","Navegador","Calculadora","Relógio","Lanterna"],["Qual dispositivo recebe texto digitado?","Teclado","Monitor","Caixa de som","Impressora"],["Qual é um dispositivo de saída?","Monitor","Teclado","Mouse","Microfone"],["O que é uma atualização de software?","Uma nova versão com melhorias","Um novo endereço residencial","Uma foto","Uma senha"],["Qual prática ajuda a verificar uma informação online?","Comparar fontes confiáveis","Compartilhar sem ler","Confiar em qualquer título","Ignorar a data"],["Qual recurso permite localizar palavras em uma página?","Busca","Volume","Brilho","Rotação"],["Qual ação preserva a privacidade de outras pessoas?","Pedir autorização antes de publicar fotos","Publicar dados sem avisar","Compartilhar senhas","Expor mensagens privadas"],["Qual recurso é usado para organizar arquivos?","Pastas","Volume","Brilho","Temporizador"],["Qual ação ajuda a proteger um computador?","Instalar atualizações confiáveis","Desativar todas as proteções","Abrir anexos desconhecidos","Reutilizar senhas"],["O que representa um QR Code?","Informação codificada visualmente","Uma bateria","Uma senha universal","Um alto-falante"],["Qual opção ajuda a tornar uma interface acessível?","Texto legível e bom contraste","Letras minúsculas sem contraste","Som obrigatório","Botões sem rótulo"],["Qual prática é adequada em trabalhos digitais coletivos?","Respeitar contribuições e combinar tarefas","Apagar o trabalho alheio","Compartilhar dados privados","Ignorar os colegas"]] as Fact[]);
const sports = factSlides([["Quantos jogadores por equipe iniciam uma partida de futebol de campo?","11","5","6","7"],["Qual esporte utiliza uma cesta elevada?","Basquete","Vôlei","Tênis","Natação"],["Qual esporte tem rede e manchete?","Voleibol","Judô","Corrida","Golfe"],["Qual modalidade é praticada em piscina?","Natação","Futsal","Handebol","Tênis de mesa"],["Qual esporte usa raquete e peteca?","Badminton","Futebol","Basquete","Rugby"],["Qual modalidade utiliza raquete e mesa?","Tênis de mesa","Atletismo","Vôlei","Ciclismo"],["Qual é uma prova de atletismo?","Corrida de 100 metros","Arremesso de basquete","Saque de vôlei","Chute ao gol"],["Qual esporte tem gol e é jogado principalmente com as mãos?","Handebol","Futebol","Tênis","Golfe"],["Qual modalidade utiliza bicicleta?","Ciclismo","Natação","Judô","Vôlei"],["Qual prática favorece a segurança antes da atividade física?","Aquecimento adequado","Ignorar dor","Treinar sem descanso","Desidratar-se"],["Qual é uma atitude de jogo limpo?","Respeitar adversários","Enganar árbitros","Insultar colegas","Desrespeitar regras"],["Qual esporte utiliza um taco e buracos no campo?","Golfe","Basquete","Vôlei","Handebol"],["Qual esporte se joga em uma quadra com cinco atletas por equipe?","Futsal","Futebol de campo","Vôlei de praia","Rugby de quinze"],["Qual modalidade utiliza barras, solo e aparelhos?","Ginástica artística","Ciclismo","Tênis","Natação"],["Qual é o objetivo do saque no voleibol?","Iniciar a disputa do ponto","Encerrar a partida","Trocar o uniforme","Marcar o tempo"],["Qual esporte tem provas de salto em distância?","Atletismo","Basquete","Handebol","Badminton"],["Qual componente da atividade física permite recuperação?","Descanso","Excesso contínuo","Falta de água","Sono insuficiente"],["Qual prática ajuda a evitar desidratação?","Beber água regularmente","Evitar líquidos","Ignorar sede","Treinar sempre no calor"],["Qual esporte é conhecido por lances livres?","Basquete","Tênis","Natação","Golfe"],["Qual valor é importante nos esportes coletivos?","Cooperação","Desrespeito","Trapaça","Exclusão"]] as Fact[]);
const mathExtra = Array.from({length:17},(_,i)=>{
 const a=i+3,b=(i%7)+2,answer=a*b,position=i%4;
 const choices=[String(answer+b),String(answer-b),String(answer+1)];
 choices.splice(position,0,String(answer));
 return question('Quanto é '+a+' × '+b+'?',choices,position,'Multiplique os dois fatores.');
});
const pollExtra = ["Qual atividade ajuda você a aprender?","Como prefere começar uma aula?","Qual formato de revisão prefere?","Qual ambiente favorece sua concentração?","Como prefere organizar tarefas?","Qual recurso digital é mais útil?","Como prefere trabalhar em projetos?","Qual formato de apresentação prefere?","Como gosta de receber feedback?","Qual estratégia usa para estudar?","Como prefere participar de debates?","Qual atividade favorece a colaboração?","Como prefere registrar ideias?","Qual recurso ajuda a entender exemplos?","Qual formato de pergunta prefere?","Como prefere revisar um tema novo?","Qual atividade gostaria de experimentar?","Como avalia sua compreensão de uma aula?"].map((title,i)=>poll(title,[
 'Prefiro atividades individuais','Prefiro atividades em grupo','Depende da atividade','Quero experimentar outras opções'
]));
export const BAYOM_TEMPLATES: BayomTemplate[] = [
  { id: 'matematica-basica', title: 'Desafio de matemática', description: 'Revise operações e geometria com sua turma.',
    category: 'Matemática', grade: 'Ensino fundamental', theme: 'quadra', competitionMode: 'team',
    slides: [
      question('Quanto é 7 × 8?', ['48', '54', '56', '64'], 2, 'Sete grupos de oito totalizam 56.'),
      question('Quantos lados tem um hexágono?', ['4', '5', '6', '8'], 2, 'Um hexágono possui seis lados.'),
      question('Qual é a metade de 90?', ['35', '40', '45', '50'], 2, '90 dividido por 2 é 45.'),
      ...mathExtra,
    ] },
  { id: 'ciencias-natureza', title: 'Explorando a natureza', description: 'Perguntas sobre seres vivos e meio ambiente.',
    category: 'Ciências', grade: 'Ensino fundamental', theme: 'floresta', competitionMode: 'team',
    slides: [
      question('Qual destes animais é um anfíbio?', ['Pato', 'Sapo', 'Gato', 'Tigre'], 1, 'Sapos pertencem à classe dos anfíbios.'),
      question('Qual gás é liberado na fotossíntese?', ['Oxigênio', 'Hélio', 'Metano', 'Hidrogênio'], 0, 'A fotossíntese libera oxigênio.'),
      question('Qual destes recursos é renovável?', ['Carvão mineral', 'Petróleo', 'Energia solar', 'Gás natural'], 2, 'A energia solar é uma fonte renovável.'),
      ...scienceExtra,
    ] },
  { id: 'portugues-revisao', title: 'Palavras e significados', description: 'Uma revisão rápida de língua portuguesa.',
    category: 'Português', grade: 'Ensino fundamental', theme: 'marfim', competitionMode: 'team',
    slides: [
      question('Qual palavra é um verbo?', ['Casa', 'Correr', 'Azul', 'Ontem'], 1, 'Correr é um verbo.'),
      question('Qual é o plural de animal?', ['Animals', 'Animales', 'Animais', 'Animalês'], 2, 'O plural de animal é animais.'),
      ...languageExtra,
    ] },
  { id: 'enquete-turma', title: 'A voz da turma', description: 'Conheça as preferências da turma sem atribuir notas.',
    category: 'Participação', grade: 'Todos os níveis', theme: 'marfim', competitionMode: 'collaborative',
    slides: [
      poll('Como você prefere revisar o conteúdo?', ['Quiz', 'Discussão', 'Leitura', 'Atividades em grupo']),
      poll('Qual atividade você gostaria de experimentar?', ['Desafio em equipes', 'Enquete', 'Nuvem de palavras', 'Apresentação']),
      ...pollExtra,
    ] },
  { id:'geografia-brasil',title:'Brasil e o mundo',description:'Geografia, mapas e meio ambiente.',category:'Geografia',grade:'Ensino fundamental',theme:'floresta',competitionMode:'individual',slides:geography },
  { id:'cidadania-digital',title:'Cidadania digital',description:'Tecnologia, segurança e uso responsável da internet.',category:'Tecnologia',grade:'Todos os níveis',theme:'noturno',competitionMode:'individual',slides:digital },
  { id:'esportes-movimento',title:'Esportes e movimento',description:'Modalidades, regras e cooperação.',category:'Educação física',grade:'Ensino fundamental',theme:'quadra',competitionMode:'team',slides:sports },
];
