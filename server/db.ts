import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { BAYOM_PLANS } from '../src/data/plans.ts';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath =
    process.env.BAYOM_DB_PATH || path.resolve(process.cwd(), 'data', 'bayom.db');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      owner_id TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'escola',
      max_hosts INTEGER NOT NULL DEFAULT 10,
      allow_custom_avatar_upload INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      role TEXT NOT NULL DEFAULT 'aplicador',
      plan TEXT NOT NULL DEFAULT 'free',
      organization_id TEXT NULL,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      onboarding_goal TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS email_verifications (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS memberships (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'aplicador',
      created_at TEXT NOT NULL,
      UNIQUE(organization_id, user_id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      organization_id TEXT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT 'floresta',
      competition_mode TEXT NOT NULL DEFAULT 'individual',
      speed_bonus_enabled INTEGER NOT NULL DEFAULT 0,
      ranking_enabled INTEGER NOT NULL DEFAULT 1,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS slides (
      id TEXT PRIMARY KEY,
      activity_id TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      image_url TEXT NULL,
      time_limit_sec INTEGER NOT NULL DEFAULT 30,
      points INTEGER NOT NULL DEFAULT 100,
      options_json TEXT NOT NULL DEFAULT '[]',
      correct_answer_json TEXT NULL,
      explanation TEXT NOT NULL DEFAULT '',
      scale_min INTEGER NOT NULL DEFAULT 1,
      scale_max INTEGER NOT NULL DEFAULT 5,
      FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS live_sessions (
      id TEXT PRIMARY KEY,
      pin TEXT NOT NULL UNIQUE,
      activity_id TEXT NOT NULL,
      host_id TEXT NOT NULL,
      organization_id TEXT NULL,
      status TEXT NOT NULL DEFAULT 'lobby',
      current_slide_index INTEGER NOT NULL DEFAULT 0,
      locked INTEGER NOT NULL DEFAULT 0,
      question_started_at INTEGER NULL,
      question_ends_at INTEGER NULL,
      remaining_ms_when_paused INTEGER NULL,
      settings_json TEXT NOT NULL DEFAULT '{}',
      previous_ranks_json TEXT NOT NULL DEFAULT '{}',
      started_at TEXT NOT NULL,
      finished_at TEXT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
      FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS session_participants (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      token TEXT NOT NULL,
      nickname TEXT NOT NULL,
      avatar_id TEXT NOT NULL,
      custom_avatar_data_url TEXT NULL,
      team_id TEXT NULL,
      team_name TEXT NULL,
      team_code TEXT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      streak INTEGER NOT NULL DEFAULT 0,
      connected INTEGER NOT NULL DEFAULT 1,
      joined_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      UNIQUE(session_id, token),
      FOREIGN KEY (session_id) REFERENCES live_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS session_answers (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      slide_id TEXT NOT NULL,
      participant_id TEXT NOT NULL,
      team_id TEXT NULL,
      answer_json TEXT NOT NULL,
      is_correct INTEGER NULL,
      points_awarded INTEGER NOT NULL DEFAULT 0,
      response_ms INTEGER NOT NULL DEFAULT 0,
      answered_at TEXT NOT NULL,
      UNIQUE(session_id, slide_id, participant_id),
      FOREIGN KEY (session_id) REFERENCES live_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (participant_id) REFERENCES session_participants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      audience TEXT NOT NULL,
      price_monthly_cents INTEGER NOT NULL,
      max_active_activities INTEGER NOT NULL,
      max_teams_per_session INTEGER NOT NULL,
      max_questions_per_activity INTEGER NOT NULL,
      ai_monthly_limit INTEGER NOT NULL,
      max_hosts INTEGER NOT NULL,
      features_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      organization_id TEXT NULL,
      plan_id TEXT NOT NULL,
      status TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'stripe',
      external_customer_id TEXT NULL,
      external_subscription_id TEXT NULL,
      current_period_end TEXT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      month_key TEXT NOT NULL,
      ai_generations_count INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, month_key),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS moderation_reports (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      content TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pendente',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stripe_webhook_events (
      event_id TEXT PRIMARY KEY,
      processed_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_activities_owner ON activities(owner_id);
    CREATE INDEX IF NOT EXISTS idx_slides_activity ON slides(activity_id, order_index);
    CREATE INDEX IF NOT EXISTS idx_sessions_pin ON live_sessions(pin);
    CREATE INDEX IF NOT EXISTS idx_sessions_host ON live_sessions(host_id);
    CREATE INDEX IF NOT EXISTS idx_participants_session ON session_participants(session_id);
    CREATE INDEX IF NOT EXISTS idx_answers_session_slide ON session_answers(session_id, slide_id);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);

  const upsertPlan = db.prepare(`
    INSERT INTO plans (id, name, audience, price_monthly_cents, max_active_activities, max_teams_per_session, max_questions_per_activity, ai_monthly_limit, max_hosts, features_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);

  for (const plan of BAYOM_PLANS) {
    upsertPlan.run(
      plan.id,
      plan.name,
      plan.audience,
      plan.priceMonthlyCents,
      plan.maxActiveActivities,
      plan.maxTeamsPerSession,
      plan.maxQuestionsPerActivity,
      plan.aiMonthlyLimit,
      plan.maxHosts,
      JSON.stringify(plan.features),
    );
  }

  dbInstance = db;
  return db;
}

export function resetDbForTests() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function writeAuditLog(
  actorId: string | null,
  action: string,
  targetType: string,
  targetId: string | null,
  details: Record<string, unknown> = {},
) {
  const db = getDb();
  const id = `aud_${crypto.randomUUID().replace(/-/g, '')}`;
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, actorId, action, targetType, targetId, JSON.stringify(details), new Date().toISOString());
}
