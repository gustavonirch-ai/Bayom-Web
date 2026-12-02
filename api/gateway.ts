import type { IncomingMessage, ServerResponse } from 'node:http';

// Catalog snapshot from src/data; no runtime relative imports in the Vercel function.
const BAYOM_AVATARS = [
  {
    "id": "aventura-coala",
    "animal": "Coala",
    "theme": "Aventura",
    "name": "Coala · Aventura",
    "imageUrl": "/images/equipes/aventura/coala.webp"
  },
  {
    "id": "aventura-coelho",
    "animal": "Coelho",
    "theme": "Aventura",
    "name": "Coelho · Aventura",
    "imageUrl": "/images/equipes/aventura/coelho.webp"
  },
  {
    "id": "aventura-coruja",
    "animal": "Coruja",
    "theme": "Aventura",
    "name": "Coruja · Aventura",
    "imageUrl": "/images/equipes/aventura/coruja.webp"
  },
  {
    "id": "aventura-gato",
    "animal": "Gato",
    "theme": "Aventura",
    "name": "Gato · Aventura",
    "imageUrl": "/images/equipes/aventura/gato.webp"
  },
  {
    "id": "aventura-guaxinim",
    "animal": "Guaxinim",
    "theme": "Aventura",
    "name": "Guaxinim · Aventura",
    "imageUrl": "/images/equipes/aventura/guaxinim.webp"
  },
  {
    "id": "aventura-pato",
    "animal": "Pato",
    "theme": "Aventura",
    "name": "Pato · Aventura",
    "imageUrl": "/images/equipes/aventura/pato.webp"
  },
  {
    "id": "aventura-porquinho",
    "animal": "Porquinho",
    "theme": "Aventura",
    "name": "Porquinho · Aventura",
    "imageUrl": "/images/equipes/aventura/porquinho.webp"
  },
  {
    "id": "aventura-raposa",
    "animal": "Raposa",
    "theme": "Aventura",
    "name": "Raposa · Aventura",
    "imageUrl": "/images/equipes/aventura/raposa.webp"
  },
  {
    "id": "aventura-sapo",
    "animal": "Sapo",
    "theme": "Aventura",
    "name": "Sapo · Aventura",
    "imageUrl": "/images/equipes/aventura/sapo.webp"
  },
  {
    "id": "aventura-urso",
    "animal": "Urso",
    "theme": "Aventura",
    "name": "Urso · Aventura",
    "imageUrl": "/images/equipes/aventura/urso.webp"
  },
  {
    "id": "classicos-coelho",
    "animal": "Coelho",
    "theme": "Clássicos",
    "name": "Coelho · Clássicos",
    "imageUrl": "/images/equipes/classicos/coelho.webp"
  },
  {
    "id": "classicos-coruja",
    "animal": "Coruja",
    "theme": "Clássicos",
    "name": "Coruja · Clássicos",
    "imageUrl": "/images/equipes/classicos/coruja.webp"
  },
  {
    "id": "classicos-gato",
    "animal": "Gato",
    "theme": "Clássicos",
    "name": "Gato · Clássicos",
    "imageUrl": "/images/equipes/classicos/gato.webp"
  },
  {
    "id": "classicos-panda",
    "animal": "Panda",
    "theme": "Clássicos",
    "name": "Panda · Clássicos",
    "imageUrl": "/images/equipes/classicos/panda.webp"
  },
  {
    "id": "classicos-pato",
    "animal": "Pato",
    "theme": "Clássicos",
    "name": "Pato · Clássicos",
    "imageUrl": "/images/equipes/classicos/pato.webp"
  },
  {
    "id": "classicos-porquinho",
    "animal": "Porquinho",
    "theme": "Clássicos",
    "name": "Porquinho · Clássicos",
    "imageUrl": "/images/equipes/classicos/porquinho.webp"
  },
  {
    "id": "classicos-raposa",
    "animal": "Raposa",
    "theme": "Clássicos",
    "name": "Raposa · Clássicos",
    "imageUrl": "/images/equipes/classicos/raposa.webp"
  },
  {
    "id": "classicos-sapo",
    "animal": "Sapo",
    "theme": "Clássicos",
    "name": "Sapo · Clássicos",
    "imageUrl": "/images/equipes/classicos/sapo.webp"
  },
  {
    "id": "classicos-tigre",
    "animal": "Tigre",
    "theme": "Clássicos",
    "name": "Tigre · Clássicos",
    "imageUrl": "/images/equipes/classicos/tigre.webp"
  },
  {
    "id": "classicos-urso",
    "animal": "Urso",
    "theme": "Clássicos",
    "name": "Urso · Clássicos",
    "imageUrl": "/images/equipes/classicos/urso.webp"
  },
  {
    "id": "esportes-coala",
    "animal": "Coala",
    "theme": "Esportes",
    "name": "Coala · Esportes",
    "imageUrl": "/images/equipes/esportes/coala.webp"
  },
  {
    "id": "esportes-coruja",
    "animal": "Coruja",
    "theme": "Esportes",
    "name": "Coruja · Esportes",
    "imageUrl": "/images/equipes/esportes/coruja.webp"
  },
  {
    "id": "esportes-gato",
    "animal": "Gato",
    "theme": "Esportes",
    "name": "Gato · Esportes",
    "imageUrl": "/images/equipes/esportes/gato.webp"
  },
  {
    "id": "esportes-guaxinim",
    "animal": "Guaxinim",
    "theme": "Esportes",
    "name": "Guaxinim · Esportes",
    "imageUrl": "/images/equipes/esportes/guaxinim.webp"
  },
  {
    "id": "esportes-panda",
    "animal": "Panda",
    "theme": "Esportes",
    "name": "Panda · Esportes",
    "imageUrl": "/images/equipes/esportes/panda.webp"
  },
  {
    "id": "esportes-pato",
    "animal": "Pato",
    "theme": "Esportes",
    "name": "Pato · Esportes",
    "imageUrl": "/images/equipes/esportes/pato.webp"
  },
  {
    "id": "esportes-porquinho",
    "animal": "Porquinho",
    "theme": "Esportes",
    "name": "Porquinho · Esportes",
    "imageUrl": "/images/equipes/esportes/porquinho.webp"
  },
  {
    "id": "esportes-raposa",
    "animal": "Raposa",
    "theme": "Esportes",
    "name": "Raposa · Esportes",
    "imageUrl": "/images/equipes/esportes/raposa.webp"
  },
  {
    "id": "esportes-sapo",
    "animal": "Sapo",
    "theme": "Esportes",
    "name": "Sapo · Esportes",
    "imageUrl": "/images/equipes/esportes/sapo.webp"
  },
  {
    "id": "esportes-tigre",
    "animal": "Tigre",
    "theme": "Esportes",
    "name": "Tigre · Esportes",
    "imageUrl": "/images/equipes/esportes/tigre.webp"
  },
  {
    "id": "natal-coala",
    "animal": "Coala",
    "theme": "Natal",
    "name": "Coala · Natal",
    "imageUrl": "/images/equipes/natal/coala.webp"
  },
  {
    "id": "natal-coelho",
    "animal": "Coelho",
    "theme": "Natal",
    "name": "Coelho · Natal",
    "imageUrl": "/images/equipes/natal/coelho.webp"
  },
  {
    "id": "natal-coruja",
    "animal": "Coruja",
    "theme": "Natal",
    "name": "Coruja · Natal",
    "imageUrl": "/images/equipes/natal/coruja.webp"
  },
  {
    "id": "natal-guaxinim",
    "animal": "Guaxinim",
    "theme": "Natal",
    "name": "Guaxinim · Natal",
    "imageUrl": "/images/equipes/natal/guaxinim.webp"
  },
  {
    "id": "natal-panda",
    "animal": "Panda",
    "theme": "Natal",
    "name": "Panda · Natal",
    "imageUrl": "/images/equipes/natal/panda.webp"
  },
  {
    "id": "natal-porquinho",
    "animal": "Porquinho",
    "theme": "Natal",
    "name": "Porquinho · Natal",
    "imageUrl": "/images/equipes/natal/porquinho.webp"
  },
  {
    "id": "natal-raposa",
    "animal": "Raposa",
    "theme": "Natal",
    "name": "Raposa · Natal",
    "imageUrl": "/images/equipes/natal/raposa.webp"
  },
  {
    "id": "natal-sapo",
    "animal": "Sapo",
    "theme": "Natal",
    "name": "Sapo · Natal",
    "imageUrl": "/images/equipes/natal/sapo.webp"
  },
  {
    "id": "natal-tigre",
    "animal": "Tigre",
    "theme": "Natal",
    "name": "Tigre · Natal",
    "imageUrl": "/images/equipes/natal/tigre.webp"
  },
  {
    "id": "natal-urso",
    "animal": "Urso",
    "theme": "Natal",
    "name": "Urso · Natal",
    "imageUrl": "/images/equipes/natal/urso.webp"
  },
  {
    "id": "terror-coala",
    "animal": "Coala",
    "theme": "Terror",
    "name": "Coala · Terror",
    "imageUrl": "/images/equipes/terror/coala.webp"
  },
  {
    "id": "terror-coelho",
    "animal": "Coelho",
    "theme": "Terror",
    "name": "Coelho · Terror",
    "imageUrl": "/images/equipes/terror/coelho.webp"
  },
  {
    "id": "terror-coruja",
    "animal": "Coruja",
    "theme": "Terror",
    "name": "Coruja · Terror",
    "imageUrl": "/images/equipes/terror/coruja.webp"
  },
  {
    "id": "terror-gato",
    "animal": "Gato",
    "theme": "Terror",
    "name": "Gato · Terror",
    "imageUrl": "/images/equipes/terror/gato.webp"
  },
  {
    "id": "terror-guaxinim",
    "animal": "Guaxinim",
    "theme": "Terror",
    "name": "Guaxinim · Terror",
    "imageUrl": "/images/equipes/terror/guaxinim.webp"
  },
  {
    "id": "terror-panda",
    "animal": "Panda",
    "theme": "Terror",
    "name": "Panda · Terror",
    "imageUrl": "/images/equipes/terror/panda.webp"
  },
  {
    "id": "terror-pato",
    "animal": "Pato",
    "theme": "Terror",
    "name": "Pato · Terror",
    "imageUrl": "/images/equipes/terror/pato.webp"
  },
  {
    "id": "terror-porquinho",
    "animal": "Porquinho",
    "theme": "Terror",
    "name": "Porquinho · Terror",
    "imageUrl": "/images/equipes/terror/porquinho.webp"
  },
  {
    "id": "terror-tigre",
    "animal": "Tigre",
    "theme": "Terror",
    "name": "Tigre · Terror",
    "imageUrl": "/images/equipes/terror/tigre.webp"
  },
  {
    "id": "terror-urso",
    "animal": "Urso",
    "theme": "Terror",
    "name": "Urso · Terror",
    "imageUrl": "/images/equipes/terror/urso.webp"
  }
];

const BAYOM_PLANS = [
  {
    id: 'free', name: 'Free', audience: 'Para começar', priceMonthlyCents: 0,
    priceLabel: 'R$ 0/mês', maxActiveActivities: 3, maxTeamsPerSession: 15,
    maxQuestionsPerActivity: 20, aiMonthlyLimit: 3, maxHosts: 1,
    features: ['3 atividades ativas', 'Até 15 equipes por sessão', '20 perguntas por atividade', 'Biblioteca de mascotes'],
  },
  {
    id: 'pro', name: 'Pro', audience: 'Para aplicadores', priceMonthlyCents: 2990,
    priceLabel: 'R$ 29,90/mês', maxActiveActivities: 50, maxTeamsPerSession: 100,
    maxQuestionsPerActivity: 50, aiMonthlyLimit: 30, maxHosts: 1,
    features: ['50 atividades ativas', 'Até 100 equipes por sessão', '50 perguntas por atividade', 'Relatórios e biblioteca completa'],
  },
  {
    id: 'escola', name: 'Escola', audience: 'Para instituições', priceMonthlyCents: 9990,
    priceLabel: 'R$ 99,90/mês', maxActiveActivities: 200, maxTeamsPerSession: 200,
    maxQuestionsPerActivity: 100, aiMonthlyLimit: 100, maxHosts: 10,
    features: ['200 atividades ativas', 'Até 200 equipes por sessão', '100 perguntas por atividade', 'Até 10 aplicadores', 'Gestão institucional'],
  },
];


function question(title: string, choices: string[], correct: number, explanation: string) {
  const options = choices.map((text, i) => ({ id: 'opt-' + (i + 1), text }));
  return { type: 'multiple_choice', title, body: '', imageUrl: null, timeLimitSec: 30,
    points: 100, options, correctAnswer: [options[correct].id], explanation, scaleMin: 1, scaleMax: 5 };
}

function poll(title: string, choices: string[]) {
  return { type: 'poll', title, body: '', imageUrl: null, timeLimitSec: 30, points: 0,
    options: choices.map((text, i) => ({ id: 'opt-' + (i + 1), text })),
    correctAnswer: null, explanation: '', scaleMin: 1, scaleMax: 5 };
}

const BAYOM_TEMPLATES = [
  { id: 'matematica-basica', title: 'Desafio de matemática', description: 'Revise operações e geometria com sua turma.',
    category: 'Matemática', grade: 'Ensino fundamental', theme: 'quadra', competitionMode: 'team',
    slides: [
      question('Quanto é 7 × 8?', ['48', '54', '56', '64'], 2, 'Sete grupos de oito totalizam 56.'),
      question('Quantos lados tem um hexágono?', ['4', '5', '6', '8'], 2, 'Um hexágono possui seis lados.'),
      question('Qual é a metade de 90?', ['35', '40', '45', '50'], 2, '90 dividido por 2 é 45.'),
    ] },
  { id: 'ciencias-natureza', title: 'Explorando a natureza', description: 'Perguntas sobre seres vivos e meio ambiente.',
    category: 'Ciências', grade: 'Ensino fundamental', theme: 'floresta', competitionMode: 'team',
    slides: [
      question('Qual destes animais é um anfíbio?', ['Pato', 'Sapo', 'Gato', 'Tigre'], 1, 'Sapos pertencem à classe dos anfíbios.'),
      question('Qual gás é liberado na fotossíntese?', ['Oxigênio', 'Hélio', 'Metano', 'Hidrogênio'], 0, 'A fotossíntese libera oxigênio.'),
      question('Qual destes recursos é renovável?', ['Carvão mineral', 'Petróleo', 'Energia solar', 'Gás natural'], 2, 'A energia solar é uma fonte renovável.'),
    ] },
  { id: 'portugues-revisao', title: 'Palavras e significados', description: 'Uma revisão rápida de língua portuguesa.',
    category: 'Português', grade: 'Ensino fundamental', theme: 'marfim', competitionMode: 'team',
    slides: [
      question('Qual palavra é um verbo?', ['Casa', 'Correr', 'Azul', 'Ontem'], 1, 'Correr é um verbo.'),
      question('Qual é o plural de animal?', ['Animals', 'Animales', 'Animais', 'Animalês'], 2, 'O plural de animal é animais.'),
    ] },
  { id: 'enquete-turma', title: 'A voz da turma', description: 'Conheça as preferências da turma sem atribuir notas.',
    category: 'Participação', grade: 'Todos os níveis', theme: 'marfim', competitionMode: 'collaborative',
    slides: [
      poll('Como você prefere revisar o conteúdo?', ['Quiz', 'Discussão', 'Leitura', 'Atividades em grupo']),
      poll('Qual atividade você gostaria de experimentar?', ['Desafio em equipes', 'Enquete', 'Nuvem de palavras', 'Apresentação']),
    ] },
  {"id":"maratona-conhecimento","title":"Maratona do conhecimento","description":"20 rodadas de conhecimentos gerais com nove formatos, desafios e feedback privado.","category":"Multidisciplinar","grade":"Ensino fundamental","theme":"floresta","competitionMode":"team","slides":[{"type":"info","title":"Bem-vindos à maratona","body":"Resolvam os desafios juntos. As perguntas de opinião não valem pontos.","imageUrl":null,"timeLimitSec":15,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"multiple_choice","title":"Qual planeta é conhecido como planeta vermelho?","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"Vênus"},{"id":"opt-2","text":"Marte"},{"id":"opt-3","text":"Saturno"},{"id":"opt-4","text":"Mercúrio"}],"correctAnswer":"opt-2","explanation":"Marte apresenta coloração avermelhada.","scaleMin":1,"scaleMax":5},{"type":"true_false","title":"A água é formada por hidrogênio e oxigênio.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"true","text":"Verdadeiro"},{"id":"false","text":"Falso"}],"correctAnswer":"true","explanation":"Sua fórmula é H₂O.","scaleMin":1,"scaleMax":5},{"type":"ordering","title":"Organize os números em ordem crescente.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"42"},{"id":"opt-2","text":"7"},{"id":"opt-3","text":"25"},{"id":"opt-4","text":"13"}],"correctAnswer":["opt-2","opt-4","opt-3","opt-1"],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"matching","title":"Associe a figura ao número de lados.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[],"correctAnswer":[{"id":"pair-1","left":"Triângulo","right":"3"},{"id":"pair-2","left":"Quadrado","right":"4"},{"id":"pair-3","left":"Pentágono","right":"5"}],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"poll","title":"Qual disciplina você mais gosta de estudar?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[{"id":"opt-1","text":"Ciências"},{"id":"opt-2","text":"Matemática"},{"id":"opt-3","text":"Língua portuguesa"},{"id":"opt-4","text":"Geografia"}],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"word_cloud","title":"Uma palavra que representa aprendizagem.","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"open_question","title":"Qual assunto você gostaria de revisar?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"scale","title":"Quanto você se sente preparado para os próximos desafios?","body":"1 = pouco; 5 = muito","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"multiple_choice","title":"Qual oceano banha a costa brasileira?","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"Pacífico"},{"id":"opt-2","text":"Índico"},{"id":"opt-3","text":"Atlântico"},{"id":"opt-4","text":"Ártico"}],"correctAnswer":"opt-3","explanation":"","scaleMin":1,"scaleMax":5},{"type":"true_false","title":"Um hexágono tem oito lados.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"true","text":"Verdadeiro"},{"id":"false","text":"Falso"}],"correctAnswer":"false","explanation":"Tem seis lados.","scaleMin":1,"scaleMax":5},{"type":"ordering","title":"Organize as estações, começando pela primavera.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"Inverno"},{"id":"opt-2","text":"Verão"},{"id":"opt-3","text":"Primavera"},{"id":"opt-4","text":"Outono"}],"correctAnswer":["opt-3","opt-2","opt-4","opt-1"],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"matching","title":"Associe os conceitos.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[],"correctAnswer":[{"id":"pair-1","left":"Verbo","right":"Ação ou estado"},{"id":"pair-2","left":"Substantivo","right":"Nome"},{"id":"pair-3","left":"Adjetivo","right":"Característica"}],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"multiple_choice","title":"Quanto é 9 × 6?","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"45"},{"id":"opt-2","text":"56"},{"id":"opt-3","text":"63"},{"id":"opt-4","text":"54"}],"correctAnswer":"opt-4","explanation":"","scaleMin":1,"scaleMax":5},{"type":"info","title":"Pausa para refletir","body":"Conversem sobre uma estratégia que ajudou a equipe.","imageUrl":null,"timeLimitSec":15,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"true_false","title":"O Sol é uma estrela.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"true","text":"Verdadeiro"},{"id":"false","text":"Falso"}],"correctAnswer":"true","explanation":"O Sol é a estrela do Sistema Solar.","scaleMin":1,"scaleMax":5},{"type":"poll","title":"Qual formato ajudou mais?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[{"id":"opt-1","text":"Quiz"},{"id":"opt-2","text":"Associação"},{"id":"opt-3","text":"Ordenação"},{"id":"opt-4","text":"Discussão"}],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"word_cloud","title":"Uma palavra para resumir esta atividade.","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"open_question","title":"O que o professor pode melhorar na próxima aula?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"scale","title":"Quanto esta atividade ajudou sua aprendizagem?","body":"1 = pouco; 5 = muito","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5}]},
  {"id":"movimento-e-cooperacao","title":"Circuito de esportes e cooperação","description":"20 rodadas sobre modalidades esportivas, convivência e trabalho em equipe, usando os nove formatos.","category":"Educação física","grade":"Ensino fundamental","theme":"quadra","competitionMode":"team","slides":[{"type":"info","title":"Circuito de aprendizagem","body":"O objetivo é aprender sobre modalidades, regras e cooperação. Opiniões são feedback, não competição.","imageUrl":null,"timeLimitSec":15,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"multiple_choice","title":"Quantos jogadores de cada equipe começam uma partida de futebol de campo?","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"5"},{"id":"opt-2","text":"7"},{"id":"opt-3","text":"11"},{"id":"opt-4","text":"12"}],"correctAnswer":"opt-3","explanation":"","scaleMin":1,"scaleMax":5},{"type":"true_false","title":"Um lance livre no basquete vale um ponto.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"true","text":"Verdadeiro"},{"id":"false","text":"Falso"}],"correctAnswer":"true","explanation":"O lance livre convertido vale um ponto.","scaleMin":1,"scaleMax":5},{"type":"ordering","title":"Ordene os valores das cestas, do menor ao maior.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"3 pontos"},{"id":"opt-2","text":"1 ponto"},{"id":"opt-3","text":"2 pontos"}],"correctAnswer":["opt-2","opt-3","opt-1"],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"matching","title":"Associe a modalidade ao objeto.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[],"correctAnswer":[{"id":"pair-1","left":"Basquete","right":"Cesta"},{"id":"pair-2","left":"Tênis de mesa","right":"Raquete e mesa"},{"id":"pair-3","left":"Futebol","right":"Gol"}],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"poll","title":"Qual modalidade você prefere aprender?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[{"id":"opt-1","text":"Basquete"},{"id":"opt-2","text":"Futebol"},{"id":"opt-3","text":"Tênis de mesa"},{"id":"opt-4","text":"Voleibol"}],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"word_cloud","title":"Uma palavra que representa cooperação.","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"open_question","title":"Como uma equipe pode incluir todos os colegas?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"scale","title":"Quanto você se sente incluído nas atividades em grupo?","body":"1 = pouco; 5 = muito","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"multiple_choice","title":"Qual modalidade utiliza raquete e peteca?","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"Futebol"},{"id":"opt-2","text":"Badminton"},{"id":"opt-3","text":"Natação"},{"id":"opt-4","text":"Handebol"}],"correctAnswer":"opt-2","explanation":"","scaleMin":1,"scaleMax":5},{"type":"true_false","title":"O respeito às regras faz parte do fair play.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"true","text":"Verdadeiro"},{"id":"false","text":"Falso"}],"correctAnswer":"true","explanation":"Fair play envolve respeito e honestidade.","scaleMin":1,"scaleMax":5},{"type":"ordering","title":"Organize as etapas de uma atividade em equipe.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"Refletir sobre o resultado"},{"id":"opt-2","text":"Combinar as regras"},{"id":"opt-3","text":"Realizar a atividade"}],"correctAnswer":["opt-2","opt-3","opt-1"],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"matching","title":"Associe cada modalidade ao local característico.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[],"correctAnswer":[{"id":"pair-1","left":"Natação","right":"Piscina"},{"id":"pair-2","left":"Tênis de mesa","right":"Mesa"},{"id":"pair-3","left":"Futebol de campo","right":"Campo"}],"explanation":"","scaleMin":1,"scaleMax":5},{"type":"multiple_choice","title":"Qual é a pontuação usual para vencer um game de tênis de mesa?","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"opt-1","text":"7"},{"id":"opt-2","text":"11"},{"id":"opt-3","text":"15"},{"id":"opt-4","text":"25"}],"correctAnswer":"opt-2","explanation":"11 pontos, com diferença mínima de dois.","scaleMin":1,"scaleMax":5},{"type":"info","title":"Momento da equipe","body":"Pensem em uma atitude de respeito que observaram.","imageUrl":null,"timeLimitSec":15,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"true_false","title":"No futebol, o trabalho coletivo é importante.","body":"","imageUrl":null,"timeLimitSec":30,"points":100,"options":[{"id":"true","text":"Verdadeiro"},{"id":"false","text":"Falso"}],"correctAnswer":"true","explanation":"A cooperação favorece o jogo coletivo.","scaleMin":1,"scaleMax":5},{"type":"poll","title":"Qual dinâmica foi mais interessante?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[{"id":"opt-1","text":"Quiz"},{"id":"opt-2","text":"Verdadeiro ou falso"},{"id":"opt-3","text":"Associação"},{"id":"opt-4","text":"Ordenação"}],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"word_cloud","title":"Uma palavra que define espírito esportivo.","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"open_question","title":"Que sugestão você daria ao professor para a próxima aula?","body":"","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5},{"type":"scale","title":"Quanto você gostou da atividade de hoje?","body":"1 = pouco; 5 = muito","imageUrl":null,"timeLimitSec":30,"points":0,"options":[],"correctAnswer":null,"explanation":"","scaleMin":1,"scaleMax":5}]},
];


type Request = IncomingMessage & {body?: unknown; query?: Record<string,string|string[]>};
export default async function gateway(req:Request,res:ServerResponse) {
  const reply=(status:number,body:unknown)=>{
    res.statusCode=status;
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    res.end(JSON.stringify(body));
  };
  try {
  const incoming=new URL(req.url||'/','https://bayom.invalid');
  const parameter=req.query?.__bayom_path;
  const route=typeof parameter==='string'?parameter:incoming.searchParams.get('__bayom_path')||incoming.pathname.replace(/^\/api\//,'');
  if(!/^[a-zA-Z0-9_/-]+$/.test(route)||route.includes('//'))return reply(400,{error:'Rota inválida.'});
  incoming.searchParams.delete('__bayom_path');
  const configured=process.env.BAYOM_BACKEND_URL;
  const supabaseFunction='https://qdfmjyyohmixpgavgmew.supabase.co/functions/v1/bayom-api';
  if(req.method==='GET'){
      if(route==='avatars')return reply(200,{avatars:BAYOM_AVATARS});
      if(route==='plans')return reply(200,{plans:BAYOM_PLANS});
      if(route==='templates')return reply(200,{templates:BAYOM_TEMPLATES});
  }
    const origin=new URL(configured||supabaseFunction);
    if(origin.protocol!=='https:'||origin.username||origin.password)throw new Error('Invalid backend URL');
    const target=configured?new URL('/api/'+route,origin.origin):new URL(supabaseFunction+'/'+route);
    target.search=incoming.search;
    const headers=new Headers();
    for(const key of ['content-type','accept','authorization','cookie','stripe-signature']){
      const value=req.headers[key];if(typeof value==='string')headers.set(key,value);
    }
    let body: string | Buffer | undefined;
    if(req.method!=='GET'&&req.method!=='HEAD'){
      if(Buffer.isBuffer(req.body))body=req.body;
      else if(typeof req.body==='string')body=req.body;
      else if(req.body!==undefined)body=JSON.stringify(req.body);
      else {const parts:Buffer[]=[];let size=0;for await(const chunk of req){const b=Buffer.from(chunk);size+=b.length;if(size>2*1024*1024)return reply(413,{error:'Requisição muito grande.'});parts.push(b);}body=Buffer.concat(parts);}
    }
    const upstream=await fetch(target,{method:req.method,headers,body:body as BodyInit|undefined,redirect:'manual',signal:AbortSignal.timeout(15000)});
    res.statusCode=upstream.status;
    for(const key of ['content-type','content-disposition','location']){const value=upstream.headers.get(key);if(value)res.setHeader(key,value);}
    res.setHeader('Cache-Control','no-store');
    // Preserve each Set-Cookie independently, including older fetch runtimes.
    const combined=upstream.headers.get('set-cookie');
    const cookies=typeof upstream.headers.getSetCookie==='function'?upstream.headers.getSetCookie():[];
    const forwarded=cookies.length?cookies:(combined?combined.split(/,(?=\s*[^\s;,=]+=)/).map(v=>v.trim()):[]);
    if(forwarded.length)res.setHeader('Set-Cookie',forwarded);
    res.setHeader('Cache-Control','private, no-store, max-age=0');
    res.setHeader('Vary','Cookie, Authorization');
    res.end(Buffer.from(await upstream.arrayBuffer()));
  }catch(error){console.error('Bayom gateway:',error instanceof Error?error.name:'unknown');if(!res.headersSent)return reply(502,{error:'Não foi possível acessar o backend Bayom.'});res.end();}
}
