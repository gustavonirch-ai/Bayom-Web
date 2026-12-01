import { GoogleGenAI, Type } from '@google/genai';
import { getPlanDefinition } from '../src/data/plans.ts';
import type { PlanId } from '../src/types/bayom.ts';
import { getDb } from './db.ts';

export interface GeneratedSlideDraft {
  type: 'multiple_choice' | 'true_false';
  title: string;
  body: string;
  timeLimitSec: number;
  points: number;
  options: { id: string; text: string }[];
  correctAnswer: string;
  explanation: string;
}

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getAiUsageForUser(userId: string, planId: PlanId) {
  const db = getDb();
  const monthKey = currentMonthKey();
  const row = db
    .prepare(`SELECT ai_generations_count FROM usage_logs WHERE user_id = ? AND month_key = ?`)
    .get(userId, monthKey) as { ai_generations_count: number } | undefined;
  const plan = getPlanDefinition(planId);
  return {
    used: row ? Number(row.ai_generations_count) : 0,
    limit: Math.max(50, plan.aiMonthlyLimit),
    monthKey,
    configured: Boolean(process.env.GEMINI_API_KEY),
  };
}

export async function generateQuizSlidesWithGemini(params: {
  userId: string;
  planId: PlanId;
  topic: string;
  gradeLevel: string;
  questionCount: number;
  difficulty: 'basico' | 'intermediario' | 'avancado';
  includeExplanations: boolean;
}): Promise<GeneratedSlideDraft[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'Os recursos de IA estão temporariamente indisponíveis porque GEMINI_API_KEY não está configurada no servidor.',
    );
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const usage = getAiUsageForUser(params.userId, params.planId);
  if (usage.used >= usage.limit) {
    const err = new Error(
      `Limite mensal de ${usage.limit} gerações com IA atingido.`,
    );
    (err as Error & { status?: number }).status = 429;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const prompt = `Crie exatamente ${params.questionCount} questões educativas em português brasileiro para a plataforma escolar Bayom.
Tema pedagógico: ${params.topic}
Público/série: ${params.gradeLevel}
Nível de dificuldade: ${params.difficulty}
Regras:
- Alterne entre questões de múltipla escolha (com 4 alternativas claras e apenas 1 correta) e verdadeiro/falso (com alternativas "Verdadeiro" e "Falso").
- Não utilize emojis, gírias ofensivas ou dados pessoais.
- ${params.includeExplanations ? 'Inclua uma explicação educativa objetiva para cada questão.' : 'Deixe explanation como string vazia.'}
- Retorne estritamente JSON válido conforme o schema.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Você é um especialista em design instrucional e elaboração de questões escolares claras em português brasileiro.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, description: 'multiple_choice ou true_false' },
            title: { type: Type.STRING, description: 'Enunciado da questão' },
            body: { type: Type.STRING, description: 'Contexto adicional curto ou vazio' },
            options: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['id', 'text'],
              },
            },
            correctAnswer: {
              type: Type.STRING,
              description: 'ID da alternativa correta (ex: a, b, c, d ou true/false)',
            },
            explanation: { type: Type.STRING },
          },
          required: ['type', 'title', 'options', 'correctAnswer', 'explanation'],
        },
      },
    },
  });

  const rawText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as Array<Partial<GeneratedSlideDraft>>;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('A IA não retornou questões válidas. Tente refinar o tema.');
  }

  const normalized: GeneratedSlideDraft[] = parsed.slice(0, params.questionCount).map((item) => {
    const isTf = item.type === 'true_false';
    const options = isTf
      ? [
          { id: 'true', text: 'Verdadeiro' },
          { id: 'false', text: 'Falso' },
        ]
      : (item.options || []).slice(0, 6).map((o, idx) => ({
          id: String(o.id || String.fromCharCode(97 + idx)),
          text: String(o.text || `Alternativa ${idx + 1}`),
        }));

    const validCorrect = options.some((o) => o.id === item.correctAnswer)
      ? String(item.correctAnswer)
      : options[0]?.id || 'a';

    return {
      type: isTf ? 'true_false' : 'multiple_choice',
      title: String(item.title || 'Questão sem título').slice(0, 240),
      body: String(item.body || '').slice(0, 500),
      timeLimitSec: isTf ? 20 : 30,
      points: 100,
      options,
      correctAnswer: validCorrect,
      explanation: params.includeExplanations ? String(item.explanation || '').slice(0, 500) : '',
    };
  });

  const db = getDb();
  db.prepare(
    `INSERT INTO usage_logs (id, user_id, month_key, ai_generations_count)
     VALUES (?, ?, ?, 1)
     ON CONFLICT(user_id, month_key) DO UPDATE SET ai_generations_count = ai_generations_count + 1`,
  ).run(`usg_${crypto.randomUUID().replace(/-/g, '')}`, params.userId, usage.monthKey);

  return normalized;
}
