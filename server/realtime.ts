import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import { WebSocketServer } from 'ws';
import {
  containsInappropriateContent,
  sanitizeShortText,
} from '../src/lib/validation.ts';
import type {
  Activity,
  LiveSessionPublicState,
  MatchingPair,
  PublicSlideView,
  SessionParticipant,
  SessionStatus,
  Slide,
} from '../src/types/bayom.ts';
import { resolveUserFromToken } from './auth.ts';
import { getDb } from './db.ts';

interface SocketSubscription {
  ws: WebSocket;
  sessionId: string;
  role: 'host' | 'participant';
  participantToken?: string;
}

const sessionSockets = new Map<string, Set<SocketSubscription>>();
const countdownTimers = new Map<string, NodeJS.Timeout>();

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function generateUniquePin(): string {
  const db = getDb();
  for (let attempt = 0; attempt < 25; attempt++) {
    const pin = String(crypto.randomInt(100000, 999999));
    const existing = db
      .prepare(
        `SELECT id FROM live_sessions WHERE pin = ? AND status != 'finished' AND expires_at > ?`,
      )
      .get(pin, new Date().toISOString());
    if (!existing) return pin;
  }
  return String(crypto.randomInt(100000, 999999));
}

export function getActivitySlides(activityId: string): Slide[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM slides WHERE activity_id = ? ORDER BY order_index ASC`)
    .all(activityId) as Record<string, unknown>[];
  return rows.map((r) => ({
    id: String(r.id),
    activityId: String(r.activity_id),
    orderIndex: Number(r.order_index),
    type: r.type as Slide['type'],
    title: String(r.title),
    body: String(r.body || ''),
    imageUrl: r.image_url ? String(r.image_url) : null,
    timeLimitSec: Number(r.time_limit_sec),
    points: Number(r.points),
    options: safeParseJson(r.options_json, []),
    correctAnswer: safeParseJson(r.correct_answer_json, null),
    explanation: String(r.explanation || ''),
    scaleMin: Number(r.scale_min || 1),
    scaleMax: Number(r.scale_max || 5),
  }));
}

function deterministicShuffle(items: string[], seed: string): string[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function toPublicSlide(slide: Slide): PublicSlideView {
  let matchingRightPool: string[] | undefined;
  let options = slide.options;

  if (slide.type === 'matching' && Array.isArray(slide.correctAnswer)) {
    const pairs = slide.correctAnswer as MatchingPair[];
    options = pairs.map((p) => ({ id: p.id, text: p.left }));
    matchingRightPool = deterministicShuffle(
      pairs.map((p) => p.right),
      slide.id,
    );
  }

  return {
    id: slide.id,
    orderIndex: slide.orderIndex,
    type: slide.type,
    title: slide.title,
    body: slide.body,
    imageUrl: slide.imageUrl,
    timeLimitSec: slide.timeLimitSec,
    points: slide.points,
    options,
    matchingRightPool,
    scaleMin: slide.scaleMin,
    scaleMax: slide.scaleMax,
  };
}

export function buildPublicSessionState(sessionId: string): LiveSessionPublicState | null {
  const db = getDb();
  const sRow = db
    .prepare(
      `SELECT ls.*, a.title AS activity_title, a.theme, a.competition_mode, a.speed_bonus_enabled, a.ranking_enabled
       FROM live_sessions ls
       JOIN activities a ON a.id = ls.activity_id
       WHERE ls.id = ?`,
    )
    .get(sessionId) as Record<string, unknown> | undefined;

  if (!sRow) return null;

  const slides = getActivitySlides(String(sRow.activity_id));
  const slideIdx = Number(sRow.current_slide_index || 0);
  const currentSlide = slides[slideIdx] || null;
  const status = String(sRow.status) as SessionStatus;

  const participantRows = db
    .prepare(
      `SELECT * FROM session_participants WHERE session_id = ? ORDER BY score DESC, joined_at ASC`,
    )
    .all(sessionId) as Record<string, unknown>[];

  const participants: SessionParticipant[] = participantRows.map((p) => ({
    id: String(p.id),
    sessionId: String(p.session_id),
    nickname: String(p.nickname),
    avatarId: String(p.avatar_id),
    customAvatarDataUrl: p.custom_avatar_data_url ? String(p.custom_avatar_data_url) : null,
    teamId: p.team_id ? String(p.team_id) : null,
    teamName: p.team_name ? String(p.team_name) : null,
    teamCode: p.team_code ? String(p.team_code) : null,
    score: Number(p.score || 0),
    streak: Number(p.streak || 0),
    connected: Boolean(p.connected),
    joinedAt: String(p.joined_at),
    lastSeenAt: String(p.last_seen_at),
  }));

  let answersCount = 0;
  let revealData: LiveSessionPublicState['revealData'] = null;

  if (currentSlide) {
    const answerRows = db
      .prepare(
        `SELECT sa.*, sp.nickname
         FROM session_answers sa
         JOIN session_participants sp ON sp.id = sa.participant_id
         WHERE sa.session_id = ? AND sa.slide_id = ?`,
      )
      .all(sessionId, currentSlide.id) as Record<string, unknown>[];

    answersCount = answerRows.length;

    const shouldReveal =
      status === 'reveal' || status === 'leaderboard' || status === 'finished';

    if (shouldReveal) {
      const distribution: Record<string, number> = {};
      const wordFreq = new Map<string, number>();
      const openResponses: { id: string; nickname: string; text: string }[] = [];
      let scaleSum = 0;
      let scaleCount = 0;

      for (const row of answerRows) {
        const parsed = safeParseJson<unknown>(row.answer_json, null);
        if (
          currentSlide.type === 'multiple_choice' ||
          currentSlide.type === 'true_false' ||
          currentSlide.type === 'poll'
        ) {
          const key = String(parsed ?? '');
          distribution[key] = (distribution[key] || 0) + 1;
        } else if (currentSlide.type === 'word_cloud') {
          const words = String(parsed ?? '')
            .split(/[,;\n]+/)
            .map((w) => w.trim().toLowerCase())
            .filter(Boolean);
          for (const w of words) {
            wordFreq.set(w, (wordFreq.get(w) || 0) + 1);
          }
        } else if (currentSlide.type === 'open_question') {
          openResponses.push({
            id: String(row.id),
            nickname: String(row.nickname),
            text: String(parsed ?? ''),
          });
        } else if (currentSlide.type === 'scale') {
          const num = Number(parsed);
          if (!Number.isNaN(num)) {
            scaleSum += num;
            scaleCount += 1;
            const k = String(num);
            distribution[k] = (distribution[k] || 0) + 1;
          }
        } else if (currentSlide.type === 'ordering' || currentSlide.type === 'matching') {
          const key = Number(row.is_correct) === 1 ? 'correto' : 'incorreto';
          distribution[key] = (distribution[key] || 0) + 1;
        }
      }

      revealData = {
        correctAnswer: currentSlide.correctAnswer,
        explanation: currentSlide.explanation,
        distribution,
        wordCloud: Array.from(wordFreq.entries())
          .map(([word, count]) => ({ word, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 40),
        openResponses,
        scaleAverage: scaleCount > 0 ? Number((scaleSum / scaleCount).toFixed(2)) : null,
      };
    }
  }

  const prevRanks = safeParseJson<Record<string, number>>(sRow.previous_ranks_json, {});
  const compMode = String(sRow.competition_mode) as Activity['competitionMode'];
  const rankingEnabled =
    compMode !== 'collaborative' && Boolean(sRow.ranking_enabled);

  let leaderboard: LiveSessionPublicState['leaderboard'] = [];
  if (rankingEnabled) {
    if (compMode === 'multidevice_team') {
      const teamMap = new Map<
        string,
        { id: string; name: string; avatarId: string; customAvatarDataUrl?: string | null; score: number; memberCount: number }
      >();
      for (const p of participants) {
        const key = p.teamId || p.id;
        const existing = teamMap.get(key);
        if (!existing) {
          teamMap.set(key, {
            id: key,
            name: p.teamName || p.nickname,
            avatarId: p.avatarId,
            customAvatarDataUrl: p.customAvatarDataUrl,
            score: p.score,
            memberCount: 1,
          });
        } else {
          existing.score += p.score;
          existing.memberCount += 1;
        }
      }
      const sortedTeams = Array.from(teamMap.values()).sort((a, b) => {
        const avgA = Math.round(a.score / a.memberCount);
        const avgB = Math.round(b.score / b.memberCount);
        return avgB - avgA || a.name.localeCompare(b.name);
      });
      leaderboard = sortedTeams.map((t, index) => {
        const rank = index + 1;
        const prev = prevRanks[t.id];
        return {
          rank,
          id: t.id,
          name: `${t.name} (${t.memberCount})`,
          avatarId: t.avatarId,
          customAvatarDataUrl: t.customAvatarDataUrl,
          score: Math.round(t.score / t.memberCount),
          deltaRank: typeof prev === 'number' ? prev - rank : 0,
        };
      });
    } else {
      const sorted = [...participants].sort(
        (a, b) => b.score - a.score || a.joinedAt.localeCompare(b.joinedAt),
      );
      leaderboard = sorted.map((p, index) => {
        const rank = index + 1;
        const prev = prevRanks[p.id];
        return {
          rank,
          id: p.id,
          name: p.nickname,
          avatarId: p.avatarId,
            customAvatarDataUrl: p.customAvatarDataUrl,
          score: p.score,
          deltaRank: typeof prev === 'number' ? prev - rank : 0,
        };
      });
    }
  }

  return {
    sessionId: String(sRow.id),
    pin: String(sRow.pin),
    activityTitle: String(sRow.activity_title),
    theme: String(sRow.theme) as Activity['theme'],
    competitionMode: compMode,
    speedBonusEnabled: Boolean(sRow.speed_bonus_enabled),
    rankingEnabled,
    status,
    locked: Boolean(sRow.locked),
    currentSlideIndex: slideIdx,
    totalSlides: slides.length,
    currentSlide: currentSlide ? toPublicSlide(currentSlide) : null,
    questionStartedAt: sRow.question_started_at ? Number(sRow.question_started_at) : null,
    questionEndsAt: sRow.question_ends_at ? Number(sRow.question_ends_at) : null,
    remainingMsWhenPaused:
      sRow.remaining_ms_when_paused !== null && sRow.remaining_ms_when_paused !== undefined
        ? Number(sRow.remaining_ms_when_paused)
        : null,
    serverNow: Date.now(),
    answersCount,
    participants,
    revealData,
    leaderboard,
  };
}

export function broadcastSessionState(sessionId: string) {
  const subs = sessionSockets.get(sessionId);
  if (!subs || subs.size === 0) return;
  const state = buildPublicSessionState(sessionId);
  if (!state) return;
  const payload = JSON.stringify({ type: 'session_state', payload: state });
  for (const sub of subs) {
    if (sub.ws.readyState === 1) {
      sub.ws.send(payload);
    }
  }
}

export function scheduleCountdownToQuestion(sessionId: string, durationSec: number) {
  const existing = countdownTimers.get(sessionId);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    countdownTimers.delete(sessionId);
    const db = getDb();
    const row = db
      .prepare(`SELECT status FROM live_sessions WHERE id = ?`)
      .get(sessionId) as { status: string } | undefined;
    if (!row || row.status !== 'countdown') return;

    const now = Date.now();
    const endsAt = now + Math.max(5, durationSec) * 1000;
    db.prepare(
      `UPDATE live_sessions
       SET status = 'question', question_started_at = ?, question_ends_at = ?, remaining_ms_when_paused = NULL
       WHERE id = ? AND status = 'countdown'`,
    ).run(now, endsAt, sessionId);
    broadcastSessionState(sessionId);
  }, 3000);

  countdownTimers.set(sessionId, timer);
}

export function evaluateAnswer(
  slide: Slide,
  answer: unknown,
  speedBonusEnabled: boolean,
  remainingMs: number,
  totalMs: number,
): { isCorrect: boolean | null; pointsAwarded: number; normalizedAnswer: unknown } {
  if (
    slide.type === 'poll' ||
    slide.type === 'word_cloud' ||
    slide.type === 'open_question' ||
    slide.type === 'scale' ||
    slide.type === 'info'
  ) {
    if (slide.type === 'word_cloud' || slide.type === 'open_question') {
      const cleaned = sanitizeShortText(String(answer ?? ''), 180);
      return { isCorrect: null, pointsAwarded: 0, normalizedAnswer: cleaned };
    }
    return { isCorrect: null, pointsAwarded: 0, normalizedAnswer: answer };
  }

  let isCorrect = false;
  if (slide.type === 'multiple_choice' || slide.type === 'true_false') {
    isCorrect = String(answer) === String(slide.correctAnswer);
  } else if (slide.type === 'ordering') {
    const expected = Array.isArray(slide.correctAnswer)
      ? slide.correctAnswer.map(String)
      : [];
    const actual = Array.isArray(answer) ? answer.map(String) : [];
    isCorrect =
      expected.length > 0 &&
      expected.length === actual.length &&
      expected.every((val, idx) => val === actual[idx]);
  } else if (slide.type === 'matching') {
    const expectedPairs = Array.isArray(slide.correctAnswer)
      ? (slide.correctAnswer as MatchingPair[])
      : [];
    const actualMap =
      answer && typeof answer === 'object' ? (answer as Record<string, string>) : {};
    isCorrect =
      expectedPairs.length > 0 &&
      expectedPairs.every((p) => String(actualMap[p.id] ?? '') === String(p.right));
  }

  if (!isCorrect) {
    return { isCorrect: false, pointsAwarded: 0, normalizedAnswer: answer };
  }

  const basePoints = slide.points > 0 ? slide.points : 100;
  let pointsAwarded = basePoints;
  if (speedBonusEnabled && totalMs > 0) {
    const ratio = Math.max(0, Math.min(1, remainingMs / totalMs));
    pointsAwarded = Math.round(basePoints + basePoints * 0.5 * ratio);
  }

  return { isCorrect: true, pointsAwarded, normalizedAnswer: answer };
}

export function submitAnswerTransactional(params: {
  sessionId: string;
  participantToken: string;
  slideId: string;
  answer: unknown;
}): { ok: true; pointsAwarded: number } | { ok: false; status: number; error: string } {
  const db = getDb();
  const { sessionId, participantToken, slideId, answer } = params;

  try {
    db.exec('BEGIN IMMEDIATE');

    const session = db
      .prepare(
        `SELECT ls.*, a.competition_mode, a.speed_bonus_enabled
         FROM live_sessions ls
         JOIN activities a ON a.id = ls.activity_id
         WHERE ls.id = ?`,
      )
      .get(sessionId) as Record<string, unknown> | undefined;

    if (!session) {
      db.exec('ROLLBACK');
      return { ok: false, status: 404, error: 'Sessão não encontrada.' };
    }

    if (session.status !== 'question') {
      db.exec('ROLLBACK');
      return { ok: false, status: 409, error: 'Esta pergunta não está aberta para respostas.' };
    }

    const now = Date.now();
    const endsAt = session.question_ends_at ? Number(session.question_ends_at) : null;
    if (endsAt && now > endsAt + 1500) {
      db.exec('ROLLBACK');
      return { ok: false, status: 409, error: 'O tempo desta pergunta já foi encerrado.' };
    }

    const participant = db
      .prepare(`SELECT * FROM session_participants WHERE session_id = ? AND token = ?`)
      .get(sessionId, participantToken) as Record<string, unknown> | undefined;

    if (!participant) {
      db.exec('ROLLBACK');
      return { ok: false, status: 403, error: 'Participante não autorizado nesta sessão.' };
    }

    const slides = getActivitySlides(String(session.activity_id));
    const currentSlide = slides[Number(session.current_slide_index || 0)];
    if (!currentSlide || currentSlide.id !== slideId) {
      db.exec('ROLLBACK');
      return { ok: false, status: 409, error: 'A pergunta ativa mudou.' };
    }

    const existingAns = db
      .prepare(
        `SELECT id FROM session_answers WHERE session_id = ? AND slide_id = ? AND participant_id = ?`,
      )
      .get(sessionId, slideId, String(participant.id));

    if (existingAns) {
      db.exec('ROLLBACK');
      return { ok: false, status: 409, error: 'Resposta já registrada para esta pergunta.' };
    }

    if (
      (currentSlide.type === 'word_cloud' || currentSlide.type === 'open_question') &&
      containsInappropriateContent(String(answer ?? ''))
    ) {
      const reportId = `mod_${crypto.randomUUID().replace(/-/g, '')}`;
      db.prepare(
        `INSERT INTO moderation_reports (id, session_id, target_type, target_id, content, reason, status, created_at)
         VALUES (?, ?, 'answer', ?, ?, 'Conteúdo inadequado bloqueado automaticamente', 'bloqueado', ?)`,
      ).run(
        reportId,
        sessionId,
        String(participant.id),
        sanitizeShortText(String(answer ?? ''), 120),
        new Date().toISOString(),
      );
      db.exec('COMMIT');
      return {
        ok: false,
        status: 400,
        error: 'Sua resposta contém termos não permitidos no ambiente escolar.',
      };
    }

    const startedAt = session.question_started_at ? Number(session.question_started_at) : now;
    const totalMs = Math.max(1000, (endsAt ?? now + 30000) - startedAt);
    const remainingMs = Math.max(0, (endsAt ?? now) - now);
    const responseMs = Math.max(0, now - startedAt);

    const compMode = String(session.competition_mode);
    const speedBonus = compMode !== 'collaborative' && Boolean(session.speed_bonus_enabled);
    const evaluated = evaluateAnswer(
      currentSlide,
      answer,
      speedBonus,
      remainingMs,
      totalMs,
    );

    const finalPoints = compMode === 'collaborative' ? 0 : evaluated.pointsAwarded;
    const answerId = `ans_${crypto.randomUUID().replace(/-/g, '')}`;

    db.prepare(
      `INSERT INTO session_answers
       (id, session_id, slide_id, participant_id, team_id, answer_json, is_correct, points_awarded, response_ms, answered_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      answerId,
      sessionId,
      slideId,
      String(participant.id),
      participant.team_id ? String(participant.team_id) : null,
      JSON.stringify(evaluated.normalizedAnswer),
      evaluated.isCorrect === null ? null : evaluated.isCorrect ? 1 : 0,
      finalPoints,
      responseMs,
      new Date().toISOString(),
    );

    if (finalPoints > 0) {
      db.prepare(
        `UPDATE session_participants
         SET score = score + ?, streak = streak + 1, last_seen_at = ?
         WHERE id = ?`,
      ).run(finalPoints, new Date().toISOString(), String(participant.id));
    } else if (evaluated.isCorrect === false) {
      db.prepare(
        `UPDATE session_participants SET streak = 0, last_seen_at = ? WHERE id = ?`,
      ).run(new Date().toISOString(), String(participant.id));
    } else {
      db.prepare(`UPDATE session_participants SET last_seen_at = ? WHERE id = ?`).run(
        new Date().toISOString(),
        String(participant.id),
      );
    }

    db.exec('COMMIT');
    broadcastSessionState(sessionId);
    return { ok: true, pointsAwarded: finalPoints };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : 'Falha ao registrar resposta.',
    };
  }
}

export function attachWebSocketServer(wss: WebSocketServer) {
  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const sessionId = url.searchParams.get('sessionId') || '';
    const roleParam = url.searchParams.get('role') === 'host' ? 'host' : 'participant';
    const token = url.searchParams.get('token') || '';

    if (!sessionId) {
      ws.close(1008, 'sessionId obrigatório');
      return;
    }

    const db = getDb();
    const session = db
      .prepare(`SELECT id, host_id FROM live_sessions WHERE id = ?`)
      .get(sessionId) as { id: string; host_id: string } | undefined;
    if (!session) {
      ws.close(1008, 'Sessão não encontrada');
      return;
    }

    if (roleParam === 'host') {
      let hostToken = token;
      if (!hostToken && req.headers.cookie) {
        const match = req.headers.cookie
          .split(';')
          .map((c) => c.trim())
          .find((c) => c.startsWith('bayom_session='));
        if (match) {
          hostToken = decodeURIComponent(match.slice('bayom_session='.length));
        }
      }
      const user = resolveUserFromToken(hostToken);
      if (!user || (user.id !== session.host_id && user.role !== 'admin')) {
        ws.close(1008, 'Não autorizado como aplicador');
        return;
      }
    } else if (token) {
      db.prepare(
        `UPDATE session_participants SET connected = 1, last_seen_at = ? WHERE session_id = ? AND token = ?`,
      ).run(new Date().toISOString(), sessionId, token);
      broadcastSessionState(sessionId);
    }

    const sub: SocketSubscription = {
      ws,
      sessionId,
      role: roleParam,
      participantToken: roleParam === 'participant' ? token : undefined,
    };

    if (!sessionSockets.has(sessionId)) {
      sessionSockets.set(sessionId, new Set());
    }
    sessionSockets.get(sessionId)!.add(sub);

    const initialState = buildPublicSessionState(sessionId);
    if (initialState) {
      ws.send(JSON.stringify({ type: 'session_state', payload: initialState }));
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string };
        if (msg.type === 'ping') {
          if (sub.role === 'participant' && sub.participantToken) {
            db.prepare(
              `UPDATE session_participants SET connected = 1, last_seen_at = ? WHERE session_id = ? AND token = ?`,
            ).run(new Date().toISOString(), sessionId, sub.participantToken);
          }
          ws.send(JSON.stringify({ type: 'pong', serverNow: Date.now() }));
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on('close', () => {
      const set = sessionSockets.get(sessionId);
      if (set) {
        set.delete(sub);
        if (set.size === 0) sessionSockets.delete(sessionId);
      }
      if (sub.role === 'participant' && sub.participantToken) {
        db.prepare(
          `UPDATE session_participants SET connected = 0, last_seen_at = ? WHERE session_id = ? AND token = ?`,
        ).run(new Date().toISOString(), sessionId, sub.participantToken);
        broadcastSessionState(sessionId);
      }
    });
  });
}
