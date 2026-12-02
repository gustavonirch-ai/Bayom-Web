import { z } from 'zod';

export const safeIdSchema = z
  .string()
  .min(2, 'Identificador inválido')
  .max(128, 'Identificador muito longo')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Identificador contém caracteres inválidos');

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe seu nome completo (mínimo 2 caracteres).')
    .max(80, 'O nome pode ter no máximo 80 caracteres.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Informe um e-mail válido.')
    .max(120, 'E-mail muito longo.'),
  password: z
    .string()
    .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
    .max(100, 'A senha pode ter no máximo 100 caracteres.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().regex(/^\d{6}$/, 'Informe o código de seis dígitos.'),
  password: z
    .string()
    .min(8, 'A nova senha precisa ter pelo menos 8 caracteres.')
    .max(100, 'A senha pode ter no máximo 100 caracteres.'),
});

export const slideOptionSchema = z.object({
  id: z.string().min(1).max(64),
  text: z.string().trim().min(1, 'Alternativa não pode ficar vazia.').max(180),
});

export const matchingPairSchema = z.object({
  id: z.string().min(1).max(64),
  left: z.string().trim().min(1, 'Item esquerdo obrigatório.').max(120),
  right: z.string().trim().min(1, 'Item direito obrigatório.').max(120),
});

export const slideSchema = z.object({
  id: z.string().min(1).max(128).optional(),
  orderIndex: z.number().int().min(0).max(100).default(0),
  type: z.enum([
    'multiple_choice',
    'true_false',
    'poll',
    'word_cloud',
    'open_question',
    'scale',
    'info',
    'ordering',
    'matching',
  ]),
  title: z
    .string()
    .trim()
    .min(2, 'O título do slide precisa ter pelo menos 2 caracteres.')
    .max(240, 'O título pode ter no máximo 240 caracteres.'),
  body: z.string().trim().max(1000).default(''),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .refine(
      (val) => !val || val.startsWith('/') || val.startsWith('https://'),
      'URL de imagem deve começar com https:// ou /',
    ),
  timeLimitSec: z.number().int().min(5).max(300).default(30),
  points: z.number().int().min(0).max(2000).default(100),
  options: z.array(slideOptionSchema).max(6).default([]),
  correctAnswer: z.any().nullable().default(null),
  explanation: z.string().trim().max(600).default(''),
  scaleMin: z.number().int().min(1).max(5).default(1),
  scaleMax: z.number().int().min(3).max(10).default(5),
});

export const activityInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'O título da atividade precisa ter pelo menos 2 caracteres.')
    .max(140, 'O título pode ter no máximo 140 caracteres.'),
  description: z.string().trim().max(500).default(''),
  theme: z.enum(['floresta', 'quadra', 'marfim', 'noturno']).default('floresta'),
  competitionMode: z
    .enum(['individual', 'team', 'multidevice_team', 'collaborative'])
    .default('individual'),
  speedBonusEnabled: z.boolean().default(false),
  rankingEnabled: z.boolean().default(true),
  slides: z.array(slideSchema).min(1, 'Adicione pelo menos 1 slide.').max(50),
});

export const joinSessionSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'O PIN deve conter exatamente 6 dígitos.'),
  nickname: z
    .string()
    .trim()
    .min(2, 'O nome da equipe precisa ter pelo menos 2 caracteres.')
    .max(28, 'O nome pode ter no máximo 28 caracteres.'),
  avatarId: z.string().max(64).optional().default(''),
  customAvatarDataUrl: z.string().max(180000).optional(),
  customAvatarAccessToken: z.string().max(10000).optional(),
  teamCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{4,8}$/)
    .optional()
    .or(z.literal('')),
  teamAction: z.enum(['create', 'join']).optional(),
  participantToken: z.string().max(128).optional(),
});

export const submitAnswerSchema = z.object({
  participantToken: z.string().min(8).max(128),
  slideId: z.string().min(1).max(128),
  answer: z.unknown(),
});

export const aiGenerateQuizSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(3, 'Descreva o tema da atividade.')
    .max(300, 'Tema muito longo.'),
  gradeLevel: z.string().trim().min(2).max(80).default('Ensino Fundamental II'),
  questionCount: z.number().int().min(2).max(15).default(5),
  difficulty: z.enum(['basico', 'intermediario', 'avancado']).default('intermediario'),
  includeExplanations: z.boolean().default(true),
});

const BLOCKED_TERMS = [
  'palavrao',
  'idiota',
  'burro',
  'imbecil',
  'otario',
  'merda',
  'porra',
  'caralho',
  'puta',
  'fdp',
  'desgraca',
  'lixo',
  'verme',
  'viado',
  'bicha',
  'macaco',
  'racista',
  'nazista',
];

export function normalizeTextForModeration(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsInappropriateContent(input: string): boolean {
  const normalized = normalizeTextForModeration(input);
  if (!normalized) return false;
  const words = normalized.split(' ');
  const alphaWords = normalized.replace(/[0-9]+/g, ' ').trim().split(/\s+/);
  return BLOCKED_TERMS.some(
    (term) =>
      words.includes(term) ||
      alphaWords.includes(term) ||
      normalized.includes(` ${term} `),
  );
}

export function sanitizeShortText(input: string, maxLen = 180): string {
  return input.replace(/[<>]/g, '').trim().slice(0, maxLen);
}
