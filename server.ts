import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import QRCode from 'qrcode';
import { WebSocketServer } from 'ws';
import { BAYOM_AVATARS } from './src/data/avatars.ts';
import {canUploadCustomAvatar,validCustomAvatar} from './server/supabaseAvatar.ts';
import { getPlanDefinition } from './src/data/plans.ts';
import { BAYOM_TEMPLATES } from './src/data/templates.ts';
import {
  activityInputSchema,
  aiGenerateQuizSchema,
  containsInappropriateContent,
  forgotPasswordSchema,
  joinSessionSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  safeIdSchema,
  sanitizeShortText,
  submitAnswerSchema,
} from './src/lib/validation.ts';
import type { Activity, PlanId, SessionReportSummary, Slide } from './src/types/bayom.ts';
import { generateQuizSlidesWithGemini, getAiUsageForUser } from './server/ai.ts';
import {
  type AuthenticatedRequest,
  clearSessionCookie,
  createAuthToken,
  generateOpaqueToken,
  hashPassword,
  mapUserRow,
  requireAdmin,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from './server/auth.ts';
import {
  createStripeCheckoutSession,
  createStripePortalSession,
  getBillingConfigStatus,
  processStripeWebhookEvent,
  verifyStripeWebhookSignature,
} from './server/billing.ts';
import { getDb, writeAuditLog } from './server/db.ts';
import {
  attachWebSocketServer,
  broadcastSessionState,
  buildPublicSessionState,
  generateUniquePin,
  getActivitySlides,
  submitAnswerTransactional,
} from './server/realtime.ts';
import {
  DEMO_PIN,
  DEMO_SESSION_ID,
  disposeDemoSessionTimers,
  ensureDemoLiveSession,
  notifyDemoSessionAnswerSubmitted,
  notifyDemoSessionParticipantJoined,
} from './server/demoSession.ts';

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getEffectivePlanLimits(planId: PlanId) {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM plans WHERE id = ?`)
    .get(planId) as Record<string, unknown> | undefined;
  const fallback = getPlanDefinition(planId);
  if (!row) return fallback;
  return {
    id: String(row.id) as PlanId,
    name: 'Gratuito',
    audience: String(row.audience),
    priceMonthlyCents: 0,
    priceLabel: 'Gratuito',
    maxActiveActivities: Math.max(500, Number(row.max_active_activities || 0)),
    maxTeamsPerSession: Math.max(200, Number(row.max_teams_per_session || 0)),
    maxQuestionsPerActivity: Math.max(100, Number(row.max_questions_per_activity || 0)),
    aiMonthlyLimit: Math.max(50, Number(row.ai_monthly_limit || 0)),
    maxHosts: Math.max(10, Number(row.max_hosts || 0)),
    features: safeParseJson<string[]>(row.features_json, []),
  };
}

// Simple in-memory sliding-window rate limiter per IP
function createRateLimiter(maxHits: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const list = (buckets.get(ip) || []).filter((t) => now - t < windowMs);
    if (list.length >= maxHits) {
      res.status(429).json({
        error: 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
      });
      return;
    }
    list.push(now);
    buckets.set(ip, list);
    next();
  };
}

function mapActivityRow(row: Record<string, unknown>, includeSlides = false): Activity {
  const id = String(row.id);
  const slides = includeSlides ? getActivitySlides(id) : undefined;
  const db = getDb();
  const countRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM slides WHERE activity_id = ?`)
    .get(id) as { cnt: number };
  return {
    id,
    ownerId: String(row.owner_id),
    organizationId: row.organization_id ? String(row.organization_id) : null,
    title: String(row.title),
    description: String(row.description || ''),
    theme: String(row.theme || 'floresta') as Activity['theme'],
    competitionMode: String(row.competition_mode || 'individual') as Activity['competitionMode'],
    speedBonusEnabled: Boolean(row.speed_bonus_enabled),
    rankingEnabled: Boolean(row.ranking_enabled),
    archived: Boolean(row.archived),
    slidesCount: Number(countRow?.cnt || 0),
    slides,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function buildReportForSession(sessionId: string): SessionReportSummary | null {
  const db = getDb();
  const session = db
    .prepare(
      `SELECT ls.*, a.title AS activity_title
       FROM live_sessions ls
       JOIN activities a ON a.id = ls.activity_id
       WHERE ls.id = ?`,
    )
    .get(sessionId) as Record<string, unknown> | undefined;
  if (!session) return null;

  const slides = getActivitySlides(String(session.activity_id));
  const participants = db
    .prepare(
      `SELECT * FROM session_participants WHERE session_id = ? ORDER BY score DESC, joined_at ASC`,
    )
    .all(sessionId) as Record<string, unknown>[];

  const answers = db
    .prepare(`SELECT * FROM session_answers WHERE session_id = ?`)
    .all(sessionId) as Record<string, unknown>[];

  const slideSummaries = slides.map((slide) => {
    const slideAnswers = answers.filter((a) => String(a.slide_id) === slide.id);
    const graded = slideAnswers.filter((a) => a.is_correct !== null && a.is_correct !== undefined);
    const correctCount = graded.filter((a) => Number(a.is_correct) === 1).length;
    const avgMs =
      slideAnswers.length > 0
        ? Math.round(
            slideAnswers.reduce((acc, a) => acc + Number(a.response_ms || 0), 0) /
              slideAnswers.length,
          )
        : 0;

    const distribution: Record<string, number> = {};
    for (const a of slideAnswers) {
      const parsed = safeParseJson<unknown>(a.answer_json, '');
      const key =
        typeof parsed === 'object' ? (Number(a.is_correct) === 1 ? 'correto' : 'incorreto') : String(parsed);
      distribution[key] = (distribution[key] || 0) + 1;
    }

    return {
      slideId: slide.id,
      title: slide.title,
      type: slide.type,
      answersCount: slideAnswers.length,
      correctCount,
      accuracyRate: graded.length > 0 ? Math.round((correctCount / graded.length) * 100) : 0,
      avgResponseMs: avgMs,
      distribution,
    };
  });

  const gradedTotal = answers.filter((a) => a.is_correct !== null && a.is_correct !== undefined);
  const totalCorrect = gradedTotal.filter((a) => Number(a.is_correct) === 1).length;

  const startedAtMs = Date.parse(String(session.started_at));
  const finishedAtMs = session.finished_at ? Date.parse(String(session.finished_at)) : Date.now();
  const durationSec = Math.max(0, Math.round((finishedAtMs - startedAtMs) / 1000));

  return {
    sessionId,
    pin: String(session.pin),
    activityId: String(session.activity_id),
    activityTitle: String(session.activity_title),
    status: String(session.status) as SessionReportSummary['status'],
    startedAt: String(session.started_at),
    finishedAt: session.finished_at ? String(session.finished_at) : null,
    durationSec,
    participantsCount: participants.length,
    totalAnswers: answers.length,
    accuracyRate:
      gradedTotal.length > 0 ? Math.round((totalCorrect / gradedTotal.length) * 100) : 0,
    slides: slideSummaries,
    leaderboard: participants.map((p) => {
      const pAnswers = answers.filter((a) => String(a.participant_id) === String(p.id));
      const pCorrect = pAnswers.filter((a) => Number(a.is_correct) === 1).length;
      return {
        participantId: String(p.id),
        nickname: String(p.nickname),
        avatarId: String(p.avatar_id),
        teamName: p.team_name ? String(p.team_name) : null,
        score: Number(p.score || 0),
        correctCount: pCorrect,
        answeredCount: pAnswers.length,
      };
    }),
  };
}

export function createBayomServer() {
  getDb();
  ensureDemoLiveSession({ resetIfFinished: true });
  const app = express();

  app.set('trust proxy', 1);

  // Stripe webhook requires raw body BEFORE express.json()
  app.post(
    '/api/billing/webhook',
    express.raw({ type: 'application/json' }),
    (req, res) => {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!webhookSecret) {
        res.status(503).json({ error: 'Webhook Stripe não configurado.' });
        return;
      }
      const sig = req.headers['stripe-signature'] as string | undefined;
      const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.from(String(req.body || ''));
      if (!verifyStripeWebhookSignature(rawBuf, sig, webhookSecret)) {
        res.status(400).json({ error: 'Assinatura de webhook inválida.' });
        return;
      }
      try {
        const event = JSON.parse(rawBuf.toString('utf8'));
        const result = processStripeWebhookEvent(event);
        res.json({ received: true, ...result });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Payload inválido' });
      }
    },
  );

  app.use(express.json({ limit: '1mb' }));

  const authLimiter = createRateLimiter(30, 60_000);
  const joinLimiter = createRateLimiter(60, 60_000);

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'bayom', timestamp: new Date().toISOString() });
  });

  // Public plans & templates & avatars
  app.get('/api/plans', (_req, res) => {
    const db = getDb();
    const rows = db.prepare(`SELECT * FROM plans ORDER BY price_monthly_cents ASC`).all() as Record<
      string,
      unknown
    >[];
    res.json({
      plans: rows.map((r) => getEffectivePlanLimits(String(r.id) as PlanId)),
    });
  });

  app.get('/api/templates', (_req, res) => {
    res.json({ templates: BAYOM_TEMPLATES });
  });

  app.get('/api/avatars', (_req, res) => {
    res.json({ avatars: BAYOM_AVATARS });
  });

  app.get('/api/qr', async (req, res) => {
    const text = String(req.query.text || '');
    if (!text || text.length > 500) {
      res.status(400).json({ error: 'Parâmetro text inválido.' });
      return;
    }
    try {
      const dataUrl = await QRCode.toDataURL(text, {
        width: 320,
        margin: 2,
        color: { dark: '#102E24', light: '#FFFFFF' },
      });
      res.json({ dataUrl });
    } catch {
      res.status(500).json({ error: 'Não foi possível gerar o QR Code.' });
    }
  });

  // ==================== AUTHENTICATION ====================
  app.post('/api/auth/register', authLimiter, (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }
    const { name, email, password } = parsed.data;
    const db = getDb();

    const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
    if (existing) {
      res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
      return;
    }

    const userId = `usr_${crypto.randomUUID().replace(/-/g, '')}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    // Never allow self-assigned admin; all registrations start as 'aplicador'
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, email_verified, role, plan, organization_id, onboarding_completed, onboarding_goal, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, 'aplicador', 'free', NULL, 0, NULL, ?, ?)`,
    ).run(userId, sanitizeShortText(name, 80), email, passwordHash, now, now);

    const verifyToken = generateOpaqueToken(16);
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare(
      `INSERT INTO email_verifications (token, user_id, expires_at, used) VALUES (?, ?, ?, 0)`,
    ).run(verifyToken, userId, verifyExpires);

    const token = createAuthToken(userId);
    setSessionCookie(req, res, token);
    const userRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as Record<
      string,
      unknown
    >;

    writeAuditLog(userId, 'user_registered', 'user', userId, { email });

    res.status(201).json({
      token,
      user: mapUserRow(userRow),
      verificationCode: verifyToken,
    });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }
    const { email, password } = parsed.data;
    const db = getDb();
    const row = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email) as
      | Record<string, unknown>
      | undefined;

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }

    const token = createAuthToken(String(row.id));
    setSessionCookie(req, res, token);
    writeAuditLog(String(row.id), 'user_logged_in', 'user', String(row.id), {});
    res.json({ token, user: mapUserRow(row) });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    if (req.authToken) {
      db.prepare(`DELETE FROM auth_tokens WHERE token = ?`).run(req.authToken);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = sanitizeShortText(String(req.body?.name || ''), 80);
    if (name.length < 2) {
      res.status(400).json({ error: 'O nome deve ter pelo menos 2 caracteres.' });
      return;
    }
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(`UPDATE users SET name = ?, updated_at = ? WHERE id = ?`).run(
      name,
      now,
      req.user!.id,
    );
    const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user!.id) as Record<
      string,
      unknown
    >;
    res.json({ user: mapUserRow(updated) });
  });

  app.post('/api/auth/onboarding', requireAuth, (req: AuthenticatedRequest, res) => {
    const goal = sanitizeShortText(String(req.body?.goal || 'turma_escolar'), 120);
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE users SET onboarding_completed = 1, onboarding_goal = ?, updated_at = ? WHERE id = ?`,
    ).run(goal, now, req.user!.id);
    const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user!.id) as Record<
      string,
      unknown
    >;
    res.json({ user: mapUserRow(updated) });
  });

  app.post('/api/auth/verify-email', (req, res) => {
    const token = String(req.body?.token || '').trim();
    if (!token) {
      res.status(400).json({ error: 'Código de verificação obrigatório.' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare(
        `SELECT * FROM email_verifications WHERE token = ? AND used = 0 AND expires_at > ?`,
      )
      .get(token, new Date().toISOString()) as { user_id: string } | undefined;
    if (!row) {
      res.status(400).json({ error: 'Código de confirmação inválido ou expirado.' });
      return;
    }
    db.prepare(`UPDATE email_verifications SET used = 1 WHERE token = ?`).run(token);
    db.prepare(`UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?`).run(
      new Date().toISOString(),
      row.user_id,
    );
    res.json({ ok: true, message: 'E-mail confirmado com sucesso.' });
  });

  app.post('/api/auth/resend-verification', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const verifyToken = generateOpaqueToken(16);
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare(
      `INSERT INTO email_verifications (token, user_id, expires_at, used) VALUES (?, ?, ?, 0)`,
    ).run(verifyToken, req.user!.id, verifyExpires);
    res.json({ ok: true, verificationCode: verifyToken });
  });

  app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'E-mail inválido.' });
      return;
    }
    const db = getDb();
    const user = db
      .prepare(`SELECT id FROM users WHERE email = ?`)
      .get(parsed.data.email) as { id: string } | undefined;

    if (!user) {
      // Do not leak email existence
      res.json({
        ok: true,
        message: 'Se o e-mail estiver cadastrado, um código de redefinição foi gerado.',
      });
      return;
    }

    const token = generateOpaqueToken(16);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    db.prepare(
      `INSERT INTO password_resets (token, user_id, expires_at, used) VALUES (?, ?, ?, 0)`,
    ).run(token, user.id, expiresAt);

    res.json({
      ok: true,
      message: 'Código de redefinição gerado com segurança.',
      resetTokenPreview: process.env.NODE_ENV === 'production' ? undefined : token,
    });
  });

  app.post('/api/auth/reset-password', authLimiter, (req, res) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM password_resets WHERE token = ? AND used = 0 AND expires_at > ?`)
      .get(parsed.data.token, new Date().toISOString()) as { user_id: string } | undefined;
    if (!row) {
      res.status(400).json({ error: 'Token de redefinição inválido ou expirado.' });
      return;
    }

    const hash = hashPassword(parsed.data.password);
    db.prepare(`UPDATE password_resets SET used = 1 WHERE token = ?`).run(parsed.data.token);
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
      hash,
      new Date().toISOString(),
      row.user_id,
    );
    db.prepare(`DELETE FROM auth_tokens WHERE user_id = ?`).run(row.user_id);
    writeAuditLog(row.user_id, 'password_reset', 'user', row.user_id, {});
    res.json({ ok: true, message: 'Senha atualizada com sucesso.' });
  });

  app.delete('/api/auth/account', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.user!.id;
    writeAuditLog(userId, 'account_deleted', 'user', userId, { email: req.user!.email });
    db.prepare(`DELETE FROM users WHERE id = ?`).run(userId);
    res.json({ ok: true });
  });

  // First-run admin claim / passcode verification (never allows self-promotion once claimed)
  app.get('/api/auth/admin-bootstrap-status', requireAuth, (_req, res) => {
    const db = getDb();
    const adminExists = Boolean(
      db.prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`).get(),
    );
    res.json({
      adminClaimed: adminExists,
      passcodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
    });
  });

  app.post('/api/auth/bootstrap-admin', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const envPasscode = process.env.ADMIN_PASSCODE;
    const providedPasscode = String(req.body?.passcode || '');

    if (envPasscode) {
      const a = Buffer.from(envPasscode);
      const b = Buffer.from(providedPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(403).json({ error: 'Código administrativo incorreto.' });
        return;
      }
    } else {
      const existingAdmin = db
        .prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`)
        .get();
      if (existingAdmin) {
        res.status(403).json({
          error:
            'Já existe um administrador configurado na plataforma. Novos administradores devem ser promovidos pelo painel.',
        });
        return;
      }
    }

    db.prepare(`UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?`).run(
      new Date().toISOString(),
      req.user!.id,
    );
    writeAuditLog(req.user!.id, 'admin_bootstrapped', 'user', req.user!.id, {});
    const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user!.id) as Record<
      string,
      unknown
    >;
    res.json({ user: mapUserRow(updated) });
  });

  // ==================== ACTIVITIES & TEMPLATES ====================
  app.get('/api/activities', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const search = String(req.query.q || '').trim().toLowerCase();
    const archived = req.query.archived === '1' ? 1 : 0;
    const sort = req.query.sort === 'title' ? 'title ASC' : 'updated_at DESC';

    const rows = db
      .prepare(
        `SELECT * FROM activities
         WHERE owner_id = ? AND archived = ?
         ORDER BY ${sort}`,
      )
      .all(req.user!.id, archived) as Record<string, unknown>[];

    let activities = rows.map((r) => mapActivityRow(r, false));
    if (search) {
      activities = activities.filter(
        (a) =>
          a.title.toLowerCase().includes(search) ||
          a.description.toLowerCase().includes(search),
      );
    }

    const activeCountRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM activities WHERE owner_id = ? AND archived = 0`)
      .get(req.user!.id) as { cnt: number };

    res.json({
      activities,
      activeCount: Number(activeCountRow?.cnt || 0),
      limits: getEffectivePlanLimits(req.user!.plan),
    });
  });

  app.post('/api/activities', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = activityInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Atividade inválida.' });
      return;
    }

    const db = getDb();
    const limits = getEffectivePlanLimits(req.user!.plan);
    const activeCount = db
      .prepare(`SELECT COUNT(*) AS cnt FROM activities WHERE owner_id = ? AND archived = 0`)
      .get(req.user!.id) as { cnt: number };

    if (Number(activeCount.cnt) >= limits.maxActiveActivities) {
      res.status(403).json({
        error: `Limite operacional de ${limits.maxActiveActivities} atividades ativas atingido. Arquive uma atividade antiga para continuar.`,
      });
      return;
    }

    if (parsed.data.slides.length > limits.maxQuestionsPerActivity) {
      res.status(403).json({
        error: `Cada atividade suporta até ${limits.maxQuestionsPerActivity} perguntas.`,
      });
      return;
    }

    const activityId = `act_${crypto.randomUUID().replace(/-/g, '')}`;
    const now = new Date().toISOString();

    try {
      db.exec('BEGIN IMMEDIATE');
      db.prepare(
        `INSERT INTO activities (id, owner_id, organization_id, title, description, theme, competition_mode, speed_bonus_enabled, ranking_enabled, archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      ).run(
        activityId,
        req.user!.id,
        req.user!.organizationId,
        parsed.data.title,
        parsed.data.description,
        parsed.data.theme,
        parsed.data.competitionMode,
        parsed.data.speedBonusEnabled ? 1 : 0,
        parsed.data.rankingEnabled ? 1 : 0,
        now,
        now,
      );

      const insertSlide = db.prepare(
        `INSERT INTO slides (id, activity_id, order_index, type, title, body, image_url, time_limit_sec, points, options_json, correct_answer_json, explanation, scale_min, scale_max)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );

      parsed.data.slides.forEach((s, idx) => {
        const slideId = `sld_${crypto.randomUUID().replace(/-/g, '')}`;
        insertSlide.run(
          slideId,
          activityId,
          idx,
          s.type,
          s.title,
          s.body,
          s.imageUrl ?? null,
          s.timeLimitSec,
          s.points,
          JSON.stringify(s.options),
          JSON.stringify(s.correctAnswer),
          s.explanation,
          s.scaleMin,
          s.scaleMax,
        );
      });

      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao criar atividade.' });
      return;
    }

    const created = db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activityId) as Record<
      string,
      unknown
    >;
    res.status(201).json({ activity: mapActivityRow(created, true) });
  });

  app.post('/api/templates/:templateId/clone', requireAuth, (req: AuthenticatedRequest, res) => {
    const tpl = BAYOM_TEMPLATES.find((t) => t.id === req.params.templateId);
    if (!tpl) {
      res.status(404).json({ error: 'Modelo não encontrado.' });
      return;
    }

    const requestedCount = Number(req.body?.count || req.query?.count || tpl.slides.length);
    let clonedSlides = [...tpl.slides];
    if (requestedCount > 0 && requestedCount < clonedSlides.length) {
      // Shuffle array randomly
      for (let i = clonedSlides.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [clonedSlides[i], clonedSlides[j]] = [clonedSlides[j], clonedSlides[i]];
      }
      clonedSlides = clonedSlides.slice(0, requestedCount);
    }

    const db = getDb();
    const limits = getEffectivePlanLimits(req.user!.plan);
    const activeCount = db
      .prepare(`SELECT COUNT(*) AS cnt FROM activities WHERE owner_id = ? AND archived = 0`)
      .get(req.user!.id) as { cnt: number };

    if (Number(activeCount.cnt) >= limits.maxActiveActivities) {
      res.status(403).json({
        error: `Limite operacional de ${limits.maxActiveActivities} atividades ativas atingido.`,
      });
      return;
    }

    const activityId = `act_${crypto.randomUUID().replace(/-/g, '')}`;
    const now = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO activities (id, owner_id, organization_id, title, description, theme, competition_mode, speed_bonus_enabled, ranking_enabled, archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, ?)`,
      ).run(
        activityId,
        req.user!.id,
        req.user!.organizationId,
        tpl.title,
        requestedCount !== tpl.slides.length ? `${tpl.description} (${clonedSlides.length} rodadas selecionadas)` : tpl.description,
        tpl.theme,
        tpl.competitionMode,
        tpl.competitionMode === 'collaborative' ? 0 : 1,
        now,
        now,
      );

      const insertSlide = db.prepare(
        `INSERT INTO slides (id, activity_id, order_index, type, title, body, image_url, time_limit_sec, points, options_json, correct_answer_json, explanation, scale_min, scale_max)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      clonedSlides.forEach((s, idx) => {
        insertSlide.run(
          `sld_${crypto.randomUUID().replace(/-/g, '')}`,
          activityId,
          idx,
          s.type,
          s.title,
          s.body,
          s.imageUrl,
          s.timeLimitSec,
          s.points,
          JSON.stringify(s.options),
          JSON.stringify(s.correctAnswer),
          s.explanation,
          s.scaleMin,
          s.scaleMax,
        );
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Falha ao clonar modelo.' });
      return;
    }

    const row = db.prepare(`SELECT * FROM activities WHERE id = ?`).get(activityId) as Record<
      string,
      unknown
    >;
    res.status(201).json({ activity: mapActivityRow(row, true) });
  });

  app.get('/api/activities/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!safeIdSchema.safeParse(req.params.id).success) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }
    if (String(row.owner_id) !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Você não tem permissão para acessar esta atividade.' });
      return;
    }
    res.json({ activity: mapActivityRow(row, true) });
  });

  app.put('/api/activities/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }
    if (String(row.owner_id) !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Sem permissão para editar esta atividade.' });
      return;
    }

    const parsed = activityInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const limits = getEffectivePlanLimits(req.user!.plan);
    if (parsed.data.slides.length > limits.maxQuestionsPerActivity) {
      res.status(403).json({
        error: `Cada atividade suporta até ${limits.maxQuestionsPerActivity} perguntas.`,
      });
      return;
    }

    const now = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `UPDATE activities
         SET title = ?, description = ?, theme = ?, competition_mode = ?, speed_bonus_enabled = ?, ranking_enabled = ?, updated_at = ?
         WHERE id = ?`,
      ).run(
        parsed.data.title,
        parsed.data.description,
        parsed.data.theme,
        parsed.data.competitionMode,
        parsed.data.speedBonusEnabled ? 1 : 0,
        parsed.data.rankingEnabled ? 1 : 0,
        now,
        String(req.params.id),
      );

      db.prepare(`DELETE FROM slides WHERE activity_id = ?`).run(String(req.params.id));
      const insertSlide = db.prepare(
        `INSERT INTO slides (id, activity_id, order_index, type, title, body, image_url, time_limit_sec, points, options_json, correct_answer_json, explanation, scale_min, scale_max)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      parsed.data.slides.forEach((s, idx) => {
        const slideId =
          s.id && safeIdSchema.safeParse(s.id).success
            ? s.id
            : `sld_${crypto.randomUUID().replace(/-/g, '')}`;
        insertSlide.run(
          slideId,
          String(req.params.id),
          idx,
          s.type,
          s.title,
          s.body,
          s.imageUrl ?? null,
          s.timeLimitSec,
          s.points,
          JSON.stringify(s.options),
          JSON.stringify(s.correctAnswer),
          s.explanation,
          s.scaleMin,
          s.scaleMax,
        );
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao salvar.' });
      return;
    }

    const updated = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown>;
    res.json({ activity: mapActivityRow(updated, true) });
  });

  app.post('/api/activities/:id/duplicate', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row || String(row.owner_id) !== req.user!.id) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }

    const limits = getEffectivePlanLimits(req.user!.plan);
    const activeCount = db
      .prepare(`SELECT COUNT(*) AS cnt FROM activities WHERE owner_id = ? AND archived = 0`)
      .get(req.user!.id) as { cnt: number };
    if (Number(activeCount.cnt) >= limits.maxActiveActivities) {
      res.status(403).json({
        error: `Limite de ${limits.maxActiveActivities} atividades ativas atingido.`,
      });
      return;
    }

    const origSlides = getActivitySlides(String(row.id));
    const newId = `act_${crypto.randomUUID().replace(/-/g, '')}`;
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO activities (id, owner_id, organization_id, title, description, theme, competition_mode, speed_bonus_enabled, ranking_enabled, archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      ).run(
        newId,
        req.user!.id,
        req.user!.organizationId,
        `${String(row.title)} (Cópia)`,
        String(row.description || ''),
        String(row.theme || 'floresta'),
        String(row.competition_mode || 'individual'),
        Number(row.speed_bonus_enabled || 0),
        Number(row.ranking_enabled || 1),
        now,
        now,
      );

      const insertSlide = db.prepare(
        `INSERT INTO slides (id, activity_id, order_index, type, title, body, image_url, time_limit_sec, points, options_json, correct_answer_json, explanation, scale_min, scale_max)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      origSlides.forEach((s: Slide, idx: number) => {
        insertSlide.run(
          `sld_${crypto.randomUUID().replace(/-/g, '')}`,
          newId,
          idx,
          s.type,
          s.title,
          s.body,
          s.imageUrl,
          s.timeLimitSec,
          s.points,
          JSON.stringify(s.options),
          JSON.stringify(s.correctAnswer),
          s.explanation,
          s.scaleMin,
          s.scaleMax,
        );
      });
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao duplicar.' });
      return;
    }

    const created = db.prepare(`SELECT * FROM activities WHERE id = ?`).get(newId) as Record<
      string,
      unknown
    >;
    res.status(201).json({ activity: mapActivityRow(created, true) });
  });

  app.patch('/api/activities/:id/archive', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row || String(row.owner_id) !== req.user!.id) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }
    const archived = req.body?.archived ? 1 : 0;
    db.prepare(`UPDATE activities SET archived = ?, updated_at = ? WHERE id = ?`).run(
      archived,
      new Date().toISOString(),
      String(req.params.id),
    );
    res.json({ ok: true, archived: Boolean(archived) });
  });

  app.delete('/api/activities/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }
    if (String(row.owner_id) !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Sem permissão para excluir esta atividade.' });
      return;
    }
    db.prepare(`DELETE FROM activities WHERE id = ?`).run(String(req.params.id));
    res.json({ ok: true });
  });

  // ==================== LIVE SESSIONS & MULTIPLAYER ====================
  app.get('/api/sessions', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT ls.*, a.title AS activity_title,
          (SELECT COUNT(*) FROM session_participants sp WHERE sp.session_id = ls.id) AS participants_count
         FROM live_sessions ls
         JOIN activities a ON a.id = ls.activity_id
         WHERE ls.host_id = ?
         ORDER BY ls.started_at DESC
         LIMIT 50`,
      )
      .all(req.user!.id) as Record<string, unknown>[];

    res.json({
      sessions: rows.map((r) => ({
        id: String(r.id),
        pin: String(r.pin),
        activityId: String(r.activity_id),
        activityTitle: String(r.activity_title),
        status: String(r.status),
        participantsCount: Number(r.participants_count || 0),
        startedAt: String(r.started_at),
        finishedAt: r.finished_at ? String(r.finished_at) : null,
      })),
    });
  });

  app.post('/api/sessions', requireAuth, (req: AuthenticatedRequest, res) => {
    const activityId = String(req.body?.activityId || '');
    const db = getDb();
    const activity = db
      .prepare(`SELECT * FROM activities WHERE id = ?`)
      .get(activityId) as Record<string, unknown> | undefined;

    if (!activity) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }
    if (String(activity.owner_id) !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Sem permissão para iniciar esta atividade.' });
      return;
    }

    const slides = getActivitySlides(activityId);
    if (slides.length === 0) {
      res.status(400).json({ error: 'Adicione pelo menos um slide antes de iniciar.' });
      return;
    }

    const sessionId = `ses_${crypto.randomUUID().replace(/-/g, '')}`;
    const pin = generateUniquePin();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    db.prepare(
      `INSERT INTO live_sessions
       (id, pin, activity_id, host_id, organization_id, status, current_slide_index, locked, started_at, expires_at)
       VALUES (?, ?, ?, ?, ?, 'lobby', 0, 0, ?, ?)`,
    ).run(
      sessionId,
      pin,
      activityId,
      req.user!.id,
      req.user!.organizationId,
      now.toISOString(),
      expiresAt,
    );

    const state = buildPublicSessionState(sessionId);
    res.status(201).json({ sessionId, pin, state });
  });

  app.get('/api/sessions/lookup/:pin', joinLimiter, (req, res) => {
    const pin = String(req.params.pin || '').trim();
    if (!/^\d{6}$/.test(pin)) {
      res.status(400).json({ error: 'Informe um PIN numérico de 6 dígitos.' });
      return;
    }
    if (pin === DEMO_PIN) {
      ensureDemoLiveSession({ resetIfFinished: true });
    }
    const db = getDb();
    const session = db
      .prepare(
        `SELECT ls.id, ls.pin, ls.status, ls.locked, ls.expires_at, a.title AS activity_title, a.competition_mode
         FROM live_sessions ls
         JOIN activities a ON a.id = ls.activity_id
         WHERE ls.pin = ?
         ORDER BY ls.started_at DESC
         LIMIT 1`,
      )
      .get(pin) as Record<string, unknown> | undefined;

    if (!session) {
      res.status(404).json({ error: 'Nenhuma sala encontrada com este PIN.' });
      return;
    }
    if (session.status === 'finished') {
      res.status(410).json({ error: 'Esta sala já foi encerrada pelo aplicador.' });
      return;
    }
    if (String(session.expires_at) < new Date().toISOString()) {
      res.status(410).json({ error: 'Este PIN expirou.' });
      return;
    }
    const participantRows = db
      .prepare(`SELECT avatar_id, nickname FROM session_participants WHERE session_id = ?`)
      .all(String(session.id)) as Array<{ avatar_id: string; nickname: string }>;
    const usedAvatarIds = Array.from(new Set(participantRows.map((p) => String(p.avatar_id))));
    const usedNicknames = participantRows.map((p) => String(p.nickname));

    res.json({
      sessionId: String(session.id),
      pin: String(session.pin),
      activityTitle: String(session.activity_title),
      competitionMode: String(session.competition_mode),
      status: String(session.status),
      locked: Boolean(session.locked),
      usedAvatarIds,
      usedNicknames,
    });
  });

  app.post('/api/avatar-access',createRateLimiter(5,60000),async(req,res)=>{
    const url=process.env.SUPABASE_URL?.replace(/\/$/,'');const key=process.env.SUPABASE_PUBLISHABLE_KEY;const email=process.env.BAYOM_CUSTOM_AVATAR_EMAIL;
    if(!url||!key||!email){res.status(503).json({error:'Autenticação especial não configurada.'});return;}
    if(typeof req.body?.password!=='string'||req.body.password.length>100){res.status(400).json({error:'Dados inválidos.'});return;}
    try{const response=await fetch(`${url}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password:req.body.password}),signal:AbortSignal.timeout(5000)});const result=await response.json();if(!response.ok||!result.access_token||!(await canUploadCustomAvatar(result.access_token))){res.status(403).json({error:'Acesso não autorizado.'});return;}res.setHeader('Cache-Control','no-store');res.json({accessToken:result.access_token});}catch{res.status(503).json({error:'Autenticação indisponível.'});}
  });
  app.post('/api/sessions/join', joinLimiter, async (req, res) => {
    const parsed = joinSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const { pin,nickname,avatarId,teamCode,teamAction,participantToken,customAvatarDataUrl,customAvatarAccessToken }=parsed.data;
    const custom=avatarId==='custom';
    if(custom||customAvatarDataUrl||customAvatarAccessToken){
      if(!custom||!customAvatarDataUrl||!validCustomAvatar(customAvatarDataUrl)||!customAvatarAccessToken||!(await canUploadCustomAvatar(customAvatarAccessToken))){res.status(403).json({error:'Foto personalizada não autorizada.'});return;}
    }
    if (pin === DEMO_PIN) {
      ensureDemoLiveSession({ resetIfFinished: true });
    }
    const db = getDb();

    try {
      db.exec('BEGIN IMMEDIATE');
      const session = db
        .prepare(
          `SELECT ls.*, u.plan AS host_plan, a.competition_mode
           FROM live_sessions ls
           JOIN users u ON u.id = ls.host_id
           JOIN activities a ON a.id = ls.activity_id
           WHERE ls.pin = ?
           ORDER BY ls.started_at DESC
           LIMIT 1`,
        )
        .get(pin) as Record<string, unknown> | undefined;

      if (!session) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'PIN inválido. Verifique os 6 dígitos com seu professor.' });
        return;
      }
      const sessionId = String(session.id);

      if (session.status === 'finished') {
        db.exec('ROLLBACK');
        res.status(410).json({ error: 'Esta sala já foi encerrada.' });
        return;
      }
      if (String(session.expires_at) < new Date().toISOString()) {
        db.exec('ROLLBACK');
        res.status(410).json({ error: 'Esta sala expirou.' });
        return;
      }

      // Check reconnection first!
      if (participantToken) {
        const existingParticipant = db
          .prepare(`SELECT * FROM session_participants WHERE session_id = ? AND token = ?`)
          .get(sessionId, participantToken) as Record<string, unknown> | undefined;
        if (existingParticipant) {
          db.prepare(
            `UPDATE session_participants SET connected = 1, last_seen_at = ? WHERE id = ?`,
          ).run(new Date().toISOString(), String(existingParticipant.id));
          db.exec('COMMIT');
          broadcastSessionState(sessionId);
          res.json({
            sessionId,
            participantId: String(existingParticipant.id),
            participantToken,
            teamCode: existingParticipant.team_code
              ? String(existingParticipant.team_code)
              : null,
            state: buildPublicSessionState(sessionId),
          });
          return;
        }
        if (nickname === 'Reconexao') {
          db.exec('ROLLBACK');
          res.status(410).json({ error: 'Sessão anterior encerrada. Informe seu apelido novamente.' });
          return;
        }
      }

      if (Boolean(session.locked)) {
        db.exec('ROLLBACK');
        res.status(403).json({ error: 'O aplicador bloqueou novas entradas nesta sala.' });
        return;
      }

      const cleanNickname = sanitizeShortText(nickname, 28);
      if (containsInappropriateContent(cleanNickname)) {
        db.exec('ROLLBACK');
        res.status(400).json({
          error: 'Escolha um nome adequado para o ambiente escolar.',
        });
        return;
      }

      const duplicateName = db
        .prepare(
          `SELECT id FROM session_participants WHERE session_id = ? AND LOWER(nickname) = LOWER(?)`,
        )
        .get(sessionId, cleanNickname);
      if (duplicateName) {
        db.exec('ROLLBACK');
        res.status(409).json({
          error: 'Já existe uma equipe com este nome na sala. Escolha outro nome.',
        });
        return;
      }

      const hostLimits = getEffectivePlanLimits(String(session.host_plan) as PlanId);
      const countRow = db
        .prepare(`SELECT COUNT(*) AS cnt FROM session_participants WHERE session_id = ?`)
        .get(sessionId) as { cnt: number };
      if (Number(countRow.cnt) >= hostLimits.maxTeamsPerSession) {
        db.exec('ROLLBACK');
        res.status(403).json({
          error: `A sala atingiu a capacidade máxima de ${hostLimits.maxTeamsPerSession} participantes.`,
        });
        return;
      }

      let resolvedTeamId: string | null = null;
      let resolvedTeamName: string | null = null;
      let resolvedTeamCode: string | null = null;

      if (session.competition_mode === 'multidevice_team') {
        if (teamAction === 'join' && teamCode) {
          const teamRow = db
            .prepare(
              `SELECT team_id, team_name, team_code FROM session_participants WHERE session_id = ? AND team_code = ? LIMIT 1`,
            )
            .get(sessionId, teamCode) as
            | { team_id: string; team_name: string; team_code: string }
            | undefined;
          if (!teamRow) {
            db.exec('ROLLBACK');
            res.status(404).json({ error: 'Código de equipe não encontrado nesta sala.' });
            return;
          }
          resolvedTeamId = teamRow.team_id;
          resolvedTeamName = teamRow.team_name;
          resolvedTeamCode = teamRow.team_code;
        } else {
          resolvedTeamId = `team_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
          resolvedTeamName = cleanNickname;
          resolvedTeamCode = crypto.randomBytes(2).toString('hex').toUpperCase();
        }
      }

      if(!custom&&!BAYOM_AVATARS.some(a=>a.id===avatarId)){
        db.exec('ROLLBACK');res.status(400).json({error:'Escolha um avatar da biblioteca Bayom.'});return;
      }
      const finalAvatarId=custom?`custom-${crypto.randomUUID()}`:avatarId;

      const participantId = `prt_${crypto.randomUUID().replace(/-/g, '')}`;
      const newToken = generateOpaqueToken(24);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO session_participants
         (id, session_id, token, nickname, avatar_id, custom_avatar_data_url, team_id, team_name, team_code, score, streak, connected, joined_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 1, ?, ?)`,
      ).run(
        participantId,
        sessionId,
        newToken,
        cleanNickname,
        finalAvatarId,
        custom ? customAvatarDataUrl : null,
        resolvedTeamId,
        resolvedTeamName,
        resolvedTeamCode,
        now,
        now,
      );

      db.exec('COMMIT');
      broadcastSessionState(sessionId);
      if (sessionId === DEMO_SESSION_ID) {
        notifyDemoSessionParticipantJoined();
      }

      res.status(201).json({
        sessionId,
        participantId,
        participantToken: newToken,
        teamCode: resolvedTeamCode,
        state: buildPublicSessionState(sessionId),
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao entrar na sala.' });
    }
  });

  app.get('/api/sessions/:id/public-state', (req, res) => {
    const sessionId = String(req.params.id);
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (token) {
      try {
        getDb()
          .prepare(
            `UPDATE session_participants SET last_seen_at = ? WHERE session_id = ? AND token = ?`,
          )
          .run(new Date().toISOString(), sessionId, token);
      } catch {
        // ignore heartbeat update errors
      }
    }
    const state = buildPublicSessionState(sessionId);
    if (!state) {
      res.status(404).json({ error: 'Sessão não encontrada.' });
      return;
    }
    res.json({ state });
  });

  app.get('/api/sessions/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM live_sessions WHERE id = ?`)
      .get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'Sessão não encontrada.' });
      return;
    }
    if (String(row.host_id) !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Sem permissão para gerenciar esta sessão.' });
      return;
    }
    const state = buildPublicSessionState(String(row.id));
    const slides = getActivitySlides(String(row.activity_id));
    res.json({ state, hostSlides: slides });
  });

  app.post('/api/sessions/:id/answers', (req, res) => {
    const parsed = submitAnswerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Resposta inválida.' });
      return;
    }
    const result = submitAnswerTransactional({
      sessionId: String(req.params.id),
      participantToken: parsed.data.participantToken,
      slideId: parsed.data.slideId,
      answer: parsed.data.answer,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    if (String(req.params.id) === DEMO_SESSION_ID) {
      notifyDemoSessionAnswerSubmitted(parsed.data.slideId);
    }
    res.json({ ok: true, pointsAwarded: result.pointsAwarded });
  });

  app.post('/api/sessions/:id/control', requireAuth, (req: AuthenticatedRequest, res) => {
    const sessionId = String(req.params.id);
    const action = String(req.body?.action || '');
    const db = getDb();

    try {
      db.exec('BEGIN IMMEDIATE');
      const row = db
        .prepare(`SELECT * FROM live_sessions WHERE id = ?`)
        .get(sessionId) as Record<string, unknown> | undefined;
      if (!row) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'Sessão não encontrada.' });
        return;
      }
      if (String(row.host_id) !== req.user!.id && req.user!.role !== 'admin') {
        db.exec('ROLLBACK');
        res.status(403).json({ error: 'Apenas o aplicador pode controlar esta sessão.' });
        return;
      }

      const slides = getActivitySlides(String(row.activity_id));
      const idx = Number(row.current_slide_index || 0);
      const currentSlide = slides[idx];

      if (action === 'start') {
        if (row.status !== 'lobby') {
          db.exec('ROLLBACK');
          res.status(409).json({ error: 'A atividade já foi iniciada.' });
          return;
        }
        const firstSlide = slides[0];
        if (!firstSlide) {
          db.exec('ROLLBACK');
          res.status(400).json({ error: 'Atividade sem slides.' });
          return;
        }
        const now = Date.now();
        db.prepare(
          `UPDATE live_sessions SET status = 'question', current_slide_index = 0, question_started_at = ?, question_ends_at = ?, remaining_ms_when_paused = NULL WHERE id = ?`,
        ).run(
          now,
          firstSlide.type === 'info' ? null : now + Math.max(5, firstSlide.timeLimitSec) * 1000,
          sessionId,
        );
      } else if (action === 'pause') {
        if (row.status !== 'question') {
          db.exec('ROLLBACK');
          res.status(409).json({ error: 'Só é possível pausar durante uma pergunta ativa.' });
          return;
        }
        const remaining = row.question_ends_at
          ? Math.max(1000, Number(row.question_ends_at) - Date.now())
          : 15000;
        db.prepare(
          `UPDATE live_sessions SET status = 'paused', remaining_ms_when_paused = ? WHERE id = ?`,
        ).run(remaining, sessionId);
      } else if (action === 'resume') {
        if (row.status !== 'paused') {
          db.exec('ROLLBACK');
          res.status(409).json({ error: 'A sessão não está pausada.' });
          return;
        }
        const rem = Number(row.remaining_ms_when_paused || 15000);
        const now = Date.now();
        db.prepare(
          `UPDATE live_sessions SET status = 'question', question_started_at = ?, question_ends_at = ?, remaining_ms_when_paused = NULL WHERE id = ?`,
        ).run(now, now + rem, sessionId);
      } else if (action === 'end_question' || action === 'reveal') {
        // Snapshot current ranks before updating reveal if needed
        const currentState = buildPublicSessionState(sessionId);
        const prevMap: Record<string, number> = {};
        currentState?.leaderboard.forEach((entry) => {
          prevMap[entry.id] = entry.rank;
        });
        db.prepare(
          `UPDATE live_sessions SET status = 'reveal', previous_ranks_json = ? WHERE id = ?`,
        ).run(JSON.stringify(prevMap), sessionId);
      } else if (action === 'leaderboard') {
        db.prepare(`UPDATE live_sessions SET status = 'leaderboard' WHERE id = ?`).run(sessionId);
      } else if (action === 'next') {
        const nextIdx = idx + 1;
        if (nextIdx >= slides.length) {
          db.prepare(
            `UPDATE live_sessions SET status = 'finished', finished_at = ? WHERE id = ?`,
          ).run(new Date().toISOString(), sessionId);
        } else {
          const nextSlide = slides[nextIdx];
          const now = Date.now();
          db.prepare(
            `UPDATE live_sessions SET status = 'question', current_slide_index = ?, question_started_at = ?, question_ends_at = ?, remaining_ms_when_paused = NULL WHERE id = ?`,
          ).run(
            nextIdx,
            now,
            nextSlide.type === 'info' ? null : now + Math.max(5, nextSlide.timeLimitSec) * 1000,
            sessionId,
          );
        }
      } else if (action === 'finish') {
        db.prepare(
          `UPDATE live_sessions SET status = 'finished', finished_at = ? WHERE id = ?`,
        ).run(new Date().toISOString(), sessionId);
      } else if (action === 'toggle_lock') {
        const nextLock = Boolean(row.locked) ? 0 : 1;
        db.prepare(`UPDATE live_sessions SET locked = ? WHERE id = ?`).run(nextLock, sessionId);
      } else if (action === 'kick_participant') {
        const pid = String(req.body?.participantId || '');
        db.prepare(`DELETE FROM session_participants WHERE id = ? AND session_id = ?`).run(
          pid,
          sessionId,
        );
      } else if (action === 'rename_participant') {
        const pid = String(req.body?.participantId || '');
        const newName = sanitizeShortText(String(req.body?.nickname || ''), 28);
        if (newName.length >= 2 && !containsInappropriateContent(newName)) {
          db.prepare(
            `UPDATE session_participants SET nickname = ? WHERE id = ? AND session_id = ?`,
          ).run(newName, pid, sessionId);
        }
      } else if (action === 'skip_countdown' && currentSlide) {
        const now = Date.now();
        db.prepare(
          `UPDATE live_sessions SET status = 'question', question_started_at = ?, question_ends_at = ? WHERE id = ?`,
        ).run(now, now + currentSlide.timeLimitSec * 1000, sessionId);
      } else {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'Ação de controle inválida.' });
        return;
      }

      db.exec('COMMIT');
      broadcastSessionState(sessionId);
      res.json({ state: buildPublicSessionState(sessionId) });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro de controle.' });
    }
  });

  // ==================== REPORTS ====================
  app.get('/api/reports', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT ls.id FROM live_sessions ls
         WHERE ls.host_id = ?
         ORDER BY ls.started_at DESC
         LIMIT 40`,
      )
      .all(req.user!.id) as { id: string }[];

    const reports = rows
      .map((r) => buildReportForSession(r.id))
      .filter((r): r is SessionReportSummary => r !== null);

    res.json({ reports });
  });

  app.get('/api/reports/:sessionId', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const session = db
      .prepare(`SELECT host_id FROM live_sessions WHERE id = ?`)
      .get(String(req.params.sessionId)) as { host_id: string } | undefined;
    if (!session) {
      res.status(404).json({ error: 'Relatório não encontrado.' });
      return;
    }
    if (session.host_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Sem permissão para visualizar este relatório.' });
      return;
    }

    const report = buildReportForSession(String(req.params.sessionId));
    if (!report) {
      res.status(404).json({ error: 'Relatório não encontrado.' });
      return;
    }

    if (req.query.format === 'csv') {
      const header = 'Posicao,Equipe,Pontuacao,Acertos,Respondidas\n';
      const lines = report.leaderboard
        .map(
          (row, i) =>
            `${i + 1},"${row.nickname.replace(/"/g, '""')}",${row.score},${row.correctCount},${row.answeredCount}`,
        )
        .join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="bayom-relatorio-${report.pin}.csv"`,
      );
      res.send('\uFEFF' + header + lines);
      return;
    }

    res.json({ report });
  });

  // ==================== SCHOOL / ORGANIZATION ====================
  app.get('/api/school', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    if (!req.user!.organizationId) {
      res.json({ organization: null, members: [] });
      return;
    }
    const org = db
      .prepare(`SELECT * FROM organizations WHERE id = ?`)
      .get(req.user!.organizationId) as Record<string, unknown> | undefined;
    if (!org) {
      res.json({ organization: null, members: [] });
      return;
    }
    const members = db
      .prepare(
        `SELECT m.id, m.role, m.created_at, u.id AS user_id, u.name, u.email
         FROM memberships m
         JOIN users u ON u.id = m.user_id
         WHERE m.organization_id = ?`,
      )
      .all(String(org.id)) as Record<string, unknown>[];

    const stats = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM activities WHERE organization_id = ?) AS activities_count,
          (SELECT COUNT(*) FROM live_sessions WHERE organization_id = ?) AS sessions_count`,
      )
      .get(String(org.id), String(org.id)) as {
      activities_count: number;
      sessions_count: number;
    };

    res.json({
      organization: {
        id: String(org.id),
        name: String(org.name),
        slug: String(org.slug),
        ownerId: String(org.owner_id),
        plan: String(org.plan),
        maxHosts: Number(org.max_hosts),
        allowCustomAvatarUpload: Boolean(org.allow_custom_avatar_upload),
        createdAt: String(org.created_at),
      },
      members: members.map((m) => ({
        id: String(m.id),
        userId: String(m.user_id),
        name: String(m.name),
        email: String(m.email),
        role: String(m.role),
        createdAt: String(m.created_at),
      })),
      stats,
    });
  });

  app.post('/api/school', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = sanitizeShortText(String(req.body?.name || ''), 90);
    if (name.length < 3) {
      res.status(400).json({ error: 'Informe o nome da escola ou instituição.' });
      return;
    }
    const db = getDb();
    if (req.user!.organizationId) {
      res.status(409).json({ error: 'Sua conta já está vinculada a uma instituição.' });
      return;
    }
    const orgId = `org_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const slug = `${name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${crypto.randomBytes(2).toString('hex')}`;
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO organizations (id, name, slug, owner_id, plan, max_hosts, allow_custom_avatar_upload, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      ).run(orgId, name, slug, req.user!.id, req.user!.plan, 10, now);

      db.prepare(
        `INSERT INTO memberships (id, organization_id, user_id, role, created_at)
         VALUES (?, ?, ?, 'gestor', ?)`,
      ).run(`mem_${crypto.randomUUID().replace(/-/g, '')}`, orgId, req.user!.id, now);

      const nextRole = req.user!.role === 'admin' ? 'admin' : 'gestor';
      db.prepare(
        `UPDATE users SET organization_id = ?, role = ?, updated_at = ? WHERE id = ?`,
      ).run(orgId, nextRole, now, req.user!.id);

      db.prepare(
        `UPDATE activities SET organization_id = ? WHERE owner_id = ?`,
      ).run(orgId, req.user!.id);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao criar escola.' });
      return;
    }
    writeAuditLog(req.user!.id, 'organization_created', 'organization', orgId, { name });
    res.status(201).json({ ok: true, organizationId: orgId });
  });

  app.post('/api/school/members', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.user!.role !== 'gestor' && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Apenas gestores escolares podem adicionar aplicadores.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const db = getDb();
    const org = db
      .prepare(`SELECT * FROM organizations WHERE id = ?`)
      .get(req.user!.organizationId) as Record<string, unknown> | undefined;
    if (!org) {
      res.status(404).json({ error: 'Instituição não encontrada.' });
      return;
    }

    const memberCount = db
      .prepare(`SELECT COUNT(*) AS cnt FROM memberships WHERE organization_id = ?`)
      .get(String(org.id)) as { cnt: number };
    if (Number(memberCount.cnt) >= Number(org.max_hosts)) {
      res.status(403).json({
        error: `Limite de ${org.max_hosts} aplicadores na instituição atingido.`,
      });
      return;
    }

    const targetUser = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email) as
      | Record<string, unknown>
      | undefined;
    if (!targetUser) {
      res.status(404).json({
        error: 'Este educador precisa criar uma conta no Bayom antes de ser vinculado.',
      });
      return;
    }

    db.prepare(
      `INSERT INTO memberships (id, organization_id, user_id, role, created_at)
       VALUES (?, ?, ?, 'aplicador', ?)
       ON CONFLICT(organization_id, user_id) DO NOTHING`,
    ).run(
      `mem_${crypto.randomUUID().replace(/-/g, '')}`,
      String(org.id),
      String(targetUser.id),
      new Date().toISOString(),
    );
    db.prepare(`UPDATE users SET organization_id = ? WHERE id = ?`).run(
      String(org.id),
      String(targetUser.id),
    );
    writeAuditLog(req.user!.id, 'school_member_added', 'organization', String(org.id), {
      memberEmail: email,
    });
    res.json({ ok: true });
  });

  // ==================== GEMINI AI ====================
  app.get('/api/ai/usage', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json(getAiUsageForUser(req.user!.id, req.user!.plan));
  });

  app.post('/api/ai/generate-quiz', requireAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = aiGenerateQuizSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Parâmetros inválidos.' });
      return;
    }
    try {
      const slides = await generateQuizSlidesWithGemini({
        userId: req.user!.id,
        planId: req.user!.plan,
        topic: parsed.data.topic,
        gradeLevel: parsed.data.gradeLevel,
        questionCount: parsed.data.questionCount,
        difficulty: parsed.data.difficulty,
        includeExplanations: parsed.data.includeExplanations,
      });
      res.json({
        slides,
        usage: getAiUsageForUser(req.user!.id, req.user!.plan),
      });
    } catch (err) {
      const status = (err as Error & { status?: number }).status || 500;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Erro ao gerar questões com IA.',
      });
    }
  });

  // ==================== BILLING ====================
  app.get('/api/billing/status', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const subs = db
      .prepare(`SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`)
      .all(req.user!.id);
    res.json({
      ...getBillingConfigStatus(),
      currentPlan: getEffectivePlanLimits(req.user!.plan),
      subscriptions: subs,
    });
  });

  app.post('/api/billing/checkout', requireAuth, async (req: AuthenticatedRequest, res) => {
    const planId = String(req.body?.planId || '');
    if (planId !== 'pro' && planId !== 'escola') {
      res.status(400).json({ error: 'Selecione um plano pago válido (pro ou escola).' });
      return;
    }
    const appBaseUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    try {
      const result = await createStripeCheckoutSession({
        userId: req.user!.id,
        userEmail: req.user!.email,
        planId,
        appBaseUrl,
      });
      res.json(result);
    } catch (err) {
      const status = (err as Error & { status?: number }).status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Erro no checkout.' });
    }
  });

  app.post('/api/billing/portal', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const sub = db
      .prepare(
        `SELECT external_customer_id FROM subscriptions WHERE user_id = ? AND external_customer_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`,
      )
      .get(req.user!.id) as { external_customer_id?: string } | undefined;

    if (!sub?.external_customer_id) {
      res.status(400).json({ error: 'Nenhuma assinatura externa ativa vinculada a esta conta.' });
      return;
    }
    const appBaseUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    try {
      const result = await createStripePortalSession({
        customerId: sub.external_customer_id,
        appBaseUrl,
      });
      res.json(result);
    } catch (err) {
      const status = (err as Error & { status?: number }).status || 500;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Erro no portal.' });
    }
  });

  // ==================== ADMIN PANEL (SERVER-PROTECTED) ====================
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    const db = getDb();
    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM users) AS users_count,
          (SELECT COUNT(*) FROM organizations) AS schools_count,
          (SELECT COUNT(*) FROM activities) AS activities_count,
          (SELECT COUNT(*) FROM live_sessions) AS sessions_count,
          (SELECT COUNT(*) FROM live_sessions WHERE status != 'finished') AS active_sessions_count,
          (SELECT COUNT(*) FROM moderation_reports WHERE status = 'pendente' OR status = 'bloqueado') AS moderation_count`,
      )
      .get() as Record<string, number>;

    const users = db
      .prepare(
        `SELECT id, name, email, email_verified, role, plan, organization_id, created_at FROM users ORDER BY created_at DESC LIMIT 100`,
      )
      .all();
    const schools = db.prepare(`SELECT * FROM organizations ORDER BY created_at DESC LIMIT 50`).all();
    const plans = db.prepare(`SELECT * FROM plans ORDER BY price_monthly_cents ASC`).all();
    const subscriptions = db
      .prepare(`SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 50`)
      .all();
    const moderation = db
      .prepare(`SELECT * FROM moderation_reports ORDER BY created_at DESC LIMIT 50`)
      .all();
    const auditLogs = db
      .prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 80`)
      .all();
    const activities = db
      .prepare(
        `SELECT a.id, a.title, a.owner_id, a.competition_mode, a.created_at, u.email AS owner_email
         FROM activities a JOIN users u ON u.id = a.owner_id
         ORDER BY a.created_at DESC LIMIT 50`,
      )
      .all();

    res.json({
      counts,
      users,
      schools,
      plans,
      subscriptions,
      moderation,
      auditLogs,
      activities,
    });
  });

  app.patch('/api/admin/users/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = String(req.params.id);
    const role = req.body?.role;
    const plan = req.body?.plan;
    const db = getDb();

    const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
      | Record<string, unknown>
      | undefined;
    if (!user) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const nextRole =
      role === 'aplicador' || role === 'gestor' || role === 'admin'
        ? role
        : String(user.role);
    const nextPlan =
      plan === 'free' || plan === 'pro' || plan === 'escola' ? plan : String(user.plan);

    db.prepare(`UPDATE users SET role = ?, plan = ?, updated_at = ? WHERE id = ?`).run(
      nextRole,
      nextPlan,
      new Date().toISOString(),
      targetId,
    );
    writeAuditLog(req.user!.id, 'admin_updated_user', 'user', targetId, {
      nextRole,
      nextPlan,
    });
    res.json({ ok: true });
  });

  app.patch('/api/admin/plans/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const planId = String(req.params.id);
    const maxActiveActivities = Number(req.body?.maxActiveActivities);
    const maxTeamsPerSession = Number(req.body?.maxTeamsPerSession);
    const maxQuestionsPerActivity = Number(req.body?.maxQuestionsPerActivity);
    const aiMonthlyLimit = Number(req.body?.aiMonthlyLimit);

    if (
      !Number.isFinite(maxActiveActivities) ||
      !Number.isFinite(maxTeamsPerSession) ||
      !Number.isFinite(maxQuestionsPerActivity) ||
      !Number.isFinite(aiMonthlyLimit)
    ) {
      res.status(400).json({ error: 'Valores de limite inválidos.' });
      return;
    }

    const db = getDb();
    db.prepare(
      `UPDATE plans
       SET max_active_activities = ?, max_teams_per_session = ?, max_questions_per_activity = ?, ai_monthly_limit = ?
       WHERE id = ?`,
    ).run(
      Math.max(1, Math.round(maxActiveActivities)),
      Math.max(2, Math.round(maxTeamsPerSession)),
      Math.max(1, Math.round(maxQuestionsPerActivity)),
      Math.max(0, Math.round(aiMonthlyLimit)),
      planId,
    );

    writeAuditLog(req.user!.id, 'admin_updated_plan_limits', 'plan', planId, {
      maxActiveActivities,
      maxTeamsPerSession,
      maxQuestionsPerActivity,
      aiMonthlyLimit,
    });
    res.json({ ok: true });
  });

  app.patch(
    '/api/admin/moderation/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const status = req.body?.status === 'resolvido' ? 'resolvido' : 'arquivado';
      const db = getDb();
      db.prepare(`UPDATE moderation_reports SET status = ? WHERE id = ?`).run(
        status,
        String(req.params.id),
      );
      writeAuditLog(req.user!.id, 'admin_moderation_updated', 'moderation', String(req.params.id), {
        status,
      });
      res.json({ ok: true });
    },
  );

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  attachWebSocketServer(wss);

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  server.on('close', () => {
    disposeDemoSessionTimers();
  });

  return { app, server, wss };
}

async function startServer() {
  const { app, server } = createBayomServer();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
        hmr: hmrDisabled ? false : true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/ws')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  server.listen(port, '0.0.0.0', () => {
    console.log(`Bayom server listening on http://0.0.0.0:${port}`);
  });
}

if (process.argv[1] && import.meta.url === `file://${path.resolve(process.argv[1])}`) {
  startServer();
}
