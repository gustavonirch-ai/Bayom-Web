import crypto from 'node:crypto';
import { hashPassword } from './auth.ts';
import { getDb } from './db.ts';
import {
  broadcastSessionState,
  buildPublicSessionState,
  getActivitySlides,
  submitAnswerTransactional,
} from './realtime.ts';

export const DEMO_PIN = '752840';
export const DEMO_SESSION_ID = 'ses_demo_bayom_v2';
export const DEMO_ACTIVITY_ID = 'act_demo_bayom_v2';
export const DEMO_HOST_ID = 'usr_demo_bayom_host';

interface DemoBot {
  id: string;
  token: string;
  nickname: string;
  avatarId: string;
}

const DEMO_BOTS: DemoBot[] = [
  {
    id: 'prt_demo_v2_bot_1',
    token: 'tok_demo_v2_bot_1',
    nickname: 'Equipe Rex',
    avatarId: 'aventura-coala',
  },
  {
    id: 'prt_demo_v2_bot_2',
    token: 'tok_demo_v2_bot_2',
    nickname: 'Equipe Pato',
    avatarId: 'classicos-pato',
  },
  {
    id: 'prt_demo_v2_bot_3',
    token: 'tok_demo_v2_bot_3',
    nickname: 'Equipe Raposa',
    avatarId: 'classicos-raposa',
  },
  {
    id: 'prt_demo_v2_bot_4',
    token: 'tok_demo_v2_bot_4',
    nickname: 'Equipe Coruja',
    avatarId: 'classicos-coruja',
  },
];

const DEMO_SLIDES = [
  {
    id: 'sld_demo_v2_1',
    type: 'multiple_choice',
    title:
      'Qual bioma brasileiro cobre cerca de metade do território nacional e abriga a maior bacia hidrográfica do planeta?',
    body: 'Rodada 1 de 10 · Escolha a alternativa correta.',
    timeLimitSec: 25,
    points: 100,
    options: [
      { id: 'a', text: 'Cerrado' },
      { id: 'b', text: 'Amazônia' },
      { id: 'c', text: 'Caatinga' },
      { id: 'd', text: 'Pantanal' },
    ],
    correctAnswer: 'b',
    explanation:
      'A Amazônia ocupa aproximadamente 49% do território brasileiro e concentra a bacia do rio Amazonas.',
  },
  {
    id: 'sld_demo_v2_2',
    type: 'true_false',
    title:
      'O coração de uma baleia-azul pode pesar quase o mesmo que um carro pequeno e bater menos de 10 vezes por minuto em mergulho.',
    body: 'Rodada 2 de 10 · Verdadeiro ou falso?',
    timeLimitSec: 20,
    points: 100,
    options: [
      { id: 'true', text: 'Verdadeiro' },
      { id: 'false', text: 'Falso' },
    ],
    correctAnswer: 'true',
    explanation:
      'Verdadeiro! Durante mergulhos profundos, o coração da baleia-azul reduz seu ritmo para economizar oxigênio.',
  },
  {
    id: 'sld_demo_v2_3',
    type: 'multiple_choice',
    title:
      'Qual cientista formulou as leis do movimento e da gravitação universal ao estudar a atração entre os corpos?',
    body: 'Rodada 3 de 10 · Física e história da ciência.',
    timeLimitSec: 25,
    points: 100,
    options: [
      { id: 'a', text: 'Nikola Tesla' },
      { id: 'b', text: 'Isaac Newton' },
      { id: 'c', text: 'Louis Pasteur' },
      { id: 'd', text: 'Charles Darwin' },
    ],
    correctAnswer: 'b',
    explanation:
      'Isaac Newton publicou as três leis do movimento e a lei da gravitação universal em 1687.',
  },
  {
    id: 'sld_demo_v2_4',
    type: 'ordering',
    title: 'Ordene os planetas do mais próximo ao mais distante do Sol:',
    body: 'Rodada 4 de 10 · Use as setas para organizar na sequência correta.',
    timeLimitSec: 35,
    points: 150,
    options: [
      { id: 'p3', text: 'Terra' },
      { id: 'p1', text: 'Mercúrio' },
      { id: 'p4', text: 'Marte' },
      { id: 'p2', text: 'Vênus' },
    ],
    correctAnswer: ['p1', 'p2', 'p3', 'p4'],
    explanation:
      'A sequência exata a partir do Sol é Mercúrio, Vênus, Terra e Marte.',
  },
  {
    id: 'sld_demo_v2_5',
    type: 'multiple_choice',
    title: 'Em qual estado brasileiro fica localizado o Parque Nacional dos Lençóis Maranhenses?',
    body: 'Rodada 5 de 10 · Geografia do Brasil.',
    timeLimitSec: 25,
    points: 100,
    options: [
      { id: 'a', text: 'Ceará' },
      { id: 'b', text: 'Bahia' },
      { id: 'c', text: 'Maranhão' },
      { id: 'd', text: 'Piauí' },
    ],
    correctAnswer: 'c',
    explanation:
      'Os Lençóis Maranhenses ficam no litoral oriental do Maranhão, famosos pelas dunas e lagoas sazonais.',
  },
  {
    id: 'sld_demo_v2_6',
    type: 'true_false',
    title:
      'Os polvos possuem três corações e sangue azulado por transportarem oxigênio com cobre em vez de ferro.',
    body: 'Rodada 6 de 10 · Biologia marinha.',
    timeLimitSec: 20,
    points: 100,
    options: [
      { id: 'true', text: 'Verdadeiro' },
      { id: 'false', text: 'Falso' },
    ],
    correctAnswer: 'true',
    explanation:
      'Verdadeiro! Dois corações bombeiam sangue para as brânquias e o terceiro para o restante do corpo, usando hemocianina rica em cobre.',
  },
  {
    id: 'sld_demo_v2_7',
    type: 'poll',
    title: 'Qual formato interativo você mais gostaria de aplicar na sua próxima aula?',
    body: 'Rodada 7 de 10 · Enquete rápida da turma.',
    timeLimitSec: 20,
    points: 0,
    options: [
      { id: 'a', text: 'Quiz competitivo com pódio' },
      { id: 'b', text: 'Desafios de verdadeiro ou falso' },
      { id: 'c', text: 'Ordenação e associação de conceitos' },
      { id: 'd', text: 'Enquetes e nuvem de palavras' },
    ],
    correctAnswer: null,
    explanation:
      'No Bayom você pode misturar todos esses formatos dentro da mesma apresentação!',
  },
  {
    id: 'sld_demo_v2_8',
    type: 'multiple_choice',
    title: 'Qual elemento químico é representado pelo símbolo "Au" na Tabela Periódica?',
    body: 'Rodada 8 de 10 · Química no cotidiano.',
    timeLimitSec: 25,
    points: 120,
    options: [
      { id: 'a', text: 'Alumínio' },
      { id: 'b', text: 'Ouro' },
      { id: 'c', text: 'Prata' },
      { id: 'd', text: 'Argônio' },
    ],
    correctAnswer: 'b',
    explanation: 'O símbolo "Au" vem do latim "aurum", que significa ouro.',
  },
  {
    id: 'sld_demo_v2_9',
    type: 'multiple_choice',
    title: 'Quantos minutos aproximadamente a luz do Sol leva para chegar até a Terra?',
    body: 'Rodada 9 de 10 · Astronomia.',
    timeLimitSec: 25,
    points: 120,
    options: [
      { id: 'a', text: 'Menos de 1 segundo' },
      { id: 'b', text: 'Cerca de 8 minutos' },
      { id: 'c', text: 'Cerca de 2 horas' },
      { id: 'd', text: 'Cerca de 1 dia' },
    ],
    correctAnswer: 'b',
    explanation:
      'A distância média entre o Sol e a Terra é de ~150 milhões de km; viajando a ~300 mil km/s, a luz leva cerca de 8 minutos e 20 segundos.',
  },
  {
    id: 'sld_demo_v2_10',
    type: 'multiple_choice',
    title:
      'Rodada final: qual é o maior e mais profundo oceano da Terra, cobrindo cerca de um terço do planeta?',
    body: 'Rodada 10 de 10 · Pontuação dupla antes do pódio final!',
    timeLimitSec: 25,
    points: 200,
    options: [
      { id: 'a', text: 'Oceano Atlântico' },
      { id: 'b', text: 'Oceano Índico' },
      { id: 'c', text: 'Oceano Pacífico' },
      { id: 'd', text: 'Oceano Ártico' },
    ],
    correctAnswer: 'c',
    explanation:
      'O Oceano Pacífico ocupa mais de 165 milhões de km² e abriga a Fossa das Marianas, o ponto mais profundo conhecido.',
  },
];

const demoTimers = new Set<NodeJS.Timeout>();

function clearAllDemoTimers() {
  for (const t of demoTimers) {
    clearTimeout(t);
  }
  demoTimers.clear();
}

function scheduleDemoTimeout(fn: () => void, ms: number) {
  const timer = setTimeout(() => {
    demoTimers.delete(timer);
    fn();
  }, ms);
  timer.unref?.();
  demoTimers.add(timer);
  return timer;
}

export function disposeDemoSessionTimers() {
  clearAllDemoTimers();
}

export function ensureDemoLiveSession(options: { resetIfFinished?: boolean } = {}) {
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();

  // 1. Ensure demo host user exists
  const existingHost = db
    .prepare(`SELECT id FROM users WHERE id = ?`)
    .get(DEMO_HOST_ID) as { id: string } | undefined;

  if (!existingHost) {
    const randomPass = crypto.randomBytes(24).toString('hex');
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, email_verified, role, plan, organization_id, onboarding_completed, onboarding_goal, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, 'aplicador', 'escola', NULL, 1, 'demonstracao', ?, ?)`,
    ).run(DEMO_HOST_ID, 'Anfitrião Bayom', 'demo-host@bayom.local', hashPassword(randomPass), nowIso, nowIso);
  }

  // 2. Ensure v2 demo activity and 10 slides exist
  const existingAct = db
    .prepare(`SELECT id FROM activities WHERE id = ?`)
    .get(DEMO_ACTIVITY_ID) as { id: string } | undefined;

  if (!existingAct) {
    db.prepare(
      `INSERT INTO activities (id, owner_id, organization_id, title, description, theme, competition_mode, speed_bonus_enabled, ranking_enabled, archived, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, 'floresta', 'individual', 1, 1, 0, ?, ?)`,
    ).run(
      DEMO_ACTIVITY_ID,
      DEMO_HOST_ID,
      'Grande Desafio Bayom: 10 Rodadas ao Vivo',
      'Partida demonstrativa com 10 perguntas variadas, equipes simuladas, efeitos sonoros e pódio final.',
      nowIso,
      nowIso,
    );

    const insertSlide = db.prepare(
      `INSERT INTO slides (id, activity_id, order_index, type, title, body, image_url, time_limit_sec, points, options_json, correct_answer_json, explanation, scale_min, scale_max)
       VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 1, 5)`,
    );
    DEMO_SLIDES.forEach((s, idx) => {
      insertSlide.run(
        s.id,
        DEMO_ACTIVITY_ID,
        idx,
        s.type,
        s.title,
        s.body,
        s.timeLimitSec,
        s.points,
        JSON.stringify(s.options),
        JSON.stringify(s.correctAnswer),
        s.explanation,
      );
    });
  }

  // Archive/close legacy v1 demo session if present in existing DB
  db.prepare(
    `UPDATE live_sessions SET status = 'finished' WHERE id = 'ses_demo_bayom_482910' AND status != 'finished'`,
  ).run();

  // 3. Ensure v2 demo live session exists (or reset if requested / finished / orphaned / idle)
  const existingSession = db
    .prepare(
      `SELECT id, status, expires_at, question_ends_at FROM live_sessions WHERE id = ? OR pin = ?`,
    )
    .get(DEMO_SESSION_ID, DEMO_PIN) as
    | { id: string; status: string; expires_at: string; question_ends_at: number | null }
    | undefined;

  if (!existingSession) {
    db.prepare(
      `INSERT INTO live_sessions
       (id, pin, activity_id, host_id, organization_id, status, current_slide_index, locked, started_at, expires_at)
       VALUES (?, ?, ?, ?, NULL, 'lobby', 0, 0, ?, ?)`,
    ).run(DEMO_SESSION_ID, DEMO_PIN, DEMO_ACTIVITY_ID, DEMO_HOST_ID, nowIso, expiresAt);
    seedDemoBots();
  } else {
    const activeCutoff = new Date(Date.now() - 45_000).toISOString();
    const activeHumansRow = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM session_participants
         WHERE session_id = ? AND id NOT LIKE 'prt_demo_%' AND last_seen_at > ?`,
      )
      .get(DEMO_SESSION_ID, activeCutoff) as { cnt: number };
    const noActiveHumans = Number(activeHumansRow?.cnt || 0) === 0;
    const isOrphanedMidGame = existingSession.status !== 'lobby' && demoTimers.size === 0;
    const isStuckQuestion =
      existingSession.status === 'question' &&
      existingSession.question_ends_at !== null &&
      Number(existingSession.question_ends_at) < Date.now() - 5000;

    if (
      isOrphanedMidGame ||
      isStuckQuestion ||
      (options.resetIfFinished &&
        (existingSession.status === 'finished' ||
          existingSession.expires_at < nowIso ||
          (existingSession.status !== 'lobby' && noActiveHumans)))
    ) {
      resetDemoSessionToLobby();
      return;
    }

    db.prepare(`UPDATE live_sessions SET expires_at = ? WHERE id = ?`).run(
      expiresAt,
      DEMO_SESSION_ID,
    );
    const botCount = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM session_participants WHERE session_id = ? AND id LIKE 'prt_demo_v2_bot_%'`,
      )
      .get(DEMO_SESSION_ID) as { cnt: number };
    if (Number(botCount?.cnt || 0) < DEMO_BOTS.length) {
      seedDemoBots();
    }
  }
}

function seedDemoBots() {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO session_participants
     (id, session_id, token, nickname, avatar_id, team_id, team_name, team_code, score, streak, connected, joined_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, 0, 0, 1, ?, ?)`,
  );
  for (const bot of DEMO_BOTS) {
    stmt.run(bot.id, DEMO_SESSION_ID, bot.token, bot.nickname, bot.avatarId, nowIso, nowIso);
  }
}

export function resetDemoSessionToLobby() {
  clearAllDemoTimers();
  const db = getDb();
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`DELETE FROM session_answers WHERE session_id = ?`).run(DEMO_SESSION_ID);
  db.prepare(`DELETE FROM session_participants WHERE session_id = ?`).run(DEMO_SESSION_ID);
  db.prepare(
    `UPDATE live_sessions
     SET status = 'lobby',
         current_slide_index = 0,
         locked = 0,
         question_started_at = NULL,
         question_ends_at = NULL,
         remaining_ms_when_paused = NULL,
         previous_ranks_json = '{}',
         started_at = ?,
         finished_at = NULL,
         expires_at = ?
     WHERE id = ?`,
  ).run(nowIso, expiresAt, DEMO_SESSION_ID);

  seedDemoBots();
  broadcastSessionState(DEMO_SESSION_ID);
}

function getHumanParticipantCount(): number {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM session_participants
       WHERE session_id = ? AND id NOT LIKE 'prt_demo_%'`,
    )
    .get(DEMO_SESSION_ID) as { cnt: number };
  return Number(row?.cnt || 0);
}

function haveAllHumansAnswered(slideId: string): boolean {
  const db = getDb();
  const cutoff = new Date(Date.now() - 45_000).toISOString();
  const humans = db
    .prepare(
      `SELECT id
       FROM session_participants
       WHERE session_id = ? AND id NOT LIKE 'prt_demo_%' AND (connected = 1 OR last_seen_at > ?)`,
    )
    .all(DEMO_SESSION_ID, cutoff) as { id: string }[];

  if (humans.length === 0) return false;

  const answeredRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM session_answers
       WHERE session_id = ? AND slide_id = ? AND participant_id IN (${humans.map(() => '?').join(',')})`,
    )
    .get(DEMO_SESSION_ID, slideId, ...humans.map((h) => h.id)) as { cnt: number };

  return Number(answeredRow?.cnt || 0) >= humans.length;
}

function scheduleBotAnswersForCurrentQuestion(slideIndex: number) {
  const slides = getActivitySlides(DEMO_ACTIVITY_ID);
  const slide = slides[slideIndex];
  if (!slide) return;

  DEMO_BOTS.forEach((bot, idx) => {
    const delayMs = 800 + idx * 650 + crypto.randomInt(0, 400);
    scheduleDemoTimeout(() => {
      const db = getDb();
      const row = db
        .prepare(`SELECT status, current_slide_index FROM live_sessions WHERE id = ?`)
        .get(DEMO_SESSION_ID) as { status: string; current_slide_index: number } | undefined;
      if (!row || row.status !== 'question' || row.current_slide_index !== slideIndex) return;

      let chosenAnswer: unknown = slide.options[0]?.id || 'a';
      const shouldBeRight = slide.correctAnswer !== null && crypto.randomInt(0, 100) < 62;

      if (slide.type === 'ordering') {
        if (shouldBeRight && Array.isArray(slide.correctAnswer)) {
          chosenAnswer = slide.correctAnswer;
        } else {
          chosenAnswer = slide.options.map((o) => o.id);
        }
      } else if (slide.options.length > 0) {
        if (shouldBeRight) {
          chosenAnswer = String(slide.correctAnswer);
        } else {
          const randomOpt = slide.options[crypto.randomInt(0, slide.options.length)];
          chosenAnswer = randomOpt.id;
        }
      }

      submitAnswerTransactional({
        sessionId: DEMO_SESSION_ID,
        participantToken: bot.token,
        slideId: slide.id,
        answer: chosenAnswer,
      });
    }, delayMs);
  });
}

function transitionDemoToReveal(expectedSlideIndex: number) {
  const db = getDb();
  const row = db
    .prepare(`SELECT status, current_slide_index FROM live_sessions WHERE id = ?`)
    .get(DEMO_SESSION_ID) as { status: string; current_slide_index: number } | undefined;

  if (!row || row.status !== 'question' || row.current_slide_index !== expectedSlideIndex) return;

  const currentState = buildPublicSessionState(DEMO_SESSION_ID);
  const prevMap: Record<string, number> = {};
  currentState?.leaderboard.forEach((entry) => {
    prevMap[entry.id] = entry.rank;
  });

  db.prepare(
    `UPDATE live_sessions SET status = 'reveal', previous_ranks_json = ? WHERE id = ?`,
  ).run(JSON.stringify(prevMap), DEMO_SESSION_ID);
  broadcastSessionState(DEMO_SESSION_ID);

  // Show reveal for 3.6s, then leaderboard for 2.8s, then next round
  scheduleDemoTimeout(() => {
    const dbInner = getDb();
    const sRow = dbInner
      .prepare(`SELECT status, current_slide_index FROM live_sessions WHERE id = ?`)
      .get(DEMO_SESSION_ID) as { status: string; current_slide_index: number } | undefined;
    if (!sRow || sRow.status !== 'reveal' || sRow.current_slide_index !== expectedSlideIndex) return;

    const slides = getActivitySlides(DEMO_ACTIVITY_ID);
    const nextIdx = expectedSlideIndex + 1;
    if (nextIdx >= slides.length) {
      dbInner
        .prepare(`UPDATE live_sessions SET status = 'finished', finished_at = ? WHERE id = ?`)
        .run(new Date().toISOString(), DEMO_SESSION_ID);
      broadcastSessionState(DEMO_SESSION_ID);
      return;
    }

    dbInner
      .prepare(`UPDATE live_sessions SET status = 'leaderboard' WHERE id = ?`)
      .run(DEMO_SESSION_ID);
    broadcastSessionState(DEMO_SESSION_ID);

    scheduleDemoTimeout(() => {
      startDemoQuestion(nextIdx);
    }, 2800);
  }, 3600);
}

function startDemoQuestion(slideIndex: number) {
  const db = getDb();
  const slides = getActivitySlides(DEMO_ACTIVITY_ID);
  const slide = slides[slideIndex];
  if (!slide) {
    db.prepare(`UPDATE live_sessions SET status = 'finished', finished_at = ? WHERE id = ?`).run(
      new Date().toISOString(),
      DEMO_SESSION_ID,
    );
    broadcastSessionState(DEMO_SESSION_ID);
    return;
  }

  const now = Date.now();
  const endsAt = now + slide.timeLimitSec * 1000;
  db.prepare(
    `UPDATE live_sessions
     SET status = 'question',
         current_slide_index = ?,
         question_started_at = ?,
         question_ends_at = ?,
         remaining_ms_when_paused = NULL
     WHERE id = ?`,
  ).run(slideIndex, now, endsAt, DEMO_SESSION_ID);
  broadcastSessionState(DEMO_SESSION_ID);

  scheduleBotAnswersForCurrentQuestion(slideIndex);

  scheduleDemoTimeout(() => {
    transitionDemoToReveal(slideIndex);
  }, slide.timeLimitSec * 1000 + 300);
}

export function notifyDemoSessionParticipantJoined() {
  const db = getDb();
  const row = db
    .prepare(`SELECT status FROM live_sessions WHERE id = ?`)
    .get(DEMO_SESSION_ID) as { status: string } | undefined;

  if (!row) return;
  if (row.status === 'lobby' && getHumanParticipantCount() >= 1) {
    scheduleDemoTimeout(() => {
      const fresh = db
        .prepare(`SELECT status FROM live_sessions WHERE id = ?`)
        .get(DEMO_SESSION_ID) as { status: string } | undefined;
      if (fresh?.status === 'lobby') {
        startDemoQuestion(0);
      }
    }, 2400);
  }
}

export function notifyDemoSessionAnswerSubmitted(slideId: string) {
  const db = getDb();
  const row = db
    .prepare(`SELECT status, current_slide_index FROM live_sessions WHERE id = ?`)
    .get(DEMO_SESSION_ID) as { status: string; current_slide_index: number } | undefined;
  if (!row || row.status !== 'question') return;

  if (haveAllHumansAnswered(slideId)) {
    const idx = Number(row.current_slide_index || 0);
    scheduleDemoTimeout(() => {
      transitionDemoToReveal(idx);
    }, 1800);
  }
}
