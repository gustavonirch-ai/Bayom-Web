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
    points: 100, options, correctAnswer: [options[correct].id], explanation, scaleMin: 1, scaleMax: 5 };
}

function poll(title: string, choices: string[]): TemplateSlide {
  return { type: 'poll', title, body: '', imageUrl: null, timeLimitSec: 30, points: 0,
    options: choices.map((text, i) => ({ id: 'opt-' + (i + 1), text })),
    correctAnswer: null, explanation: '', scaleMin: 1, scaleMax: 5 };
}

export const BAYOM_TEMPLATES: BayomTemplate[] = [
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
];
