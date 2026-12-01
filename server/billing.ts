import crypto from 'node:crypto';
import type { PlanId } from '../src/types/bayom.ts';
import { getDb, writeAuditLog } from './db.ts';

export function getBillingConfigStatus() {
  const hasSecret = Boolean(process.env.STRIPE_SECRET_KEY);
  const hasWebhook = Boolean(process.env.STRIPE_WEBHOOK_SECRET);
  const hasPrices = Boolean(process.env.STRIPE_PRICE_PRO && process.env.STRIPE_PRICE_ESCOLA);

  return {
    enabled: hasSecret && hasPrices,
    provider: 'stripe',
    mode: process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') ? 'live' : 'sandbox',
    webhookConfigured: hasWebhook,
    setupInstructions: [
      'Configure STRIPE_SECRET_KEY (chave de sandbox sk_test_...) nas variáveis de ambiente do servidor.',
      'Configure STRIPE_PRICE_PRO e STRIPE_PRICE_ESCOLA com os IDs de preço recorrente no painel Stripe.',
      'Configure STRIPE_WEBHOOK_SECRET apontando para o endpoint POST /api/billing/webhook.',
    ],
  };
}

export async function createStripeCheckoutSession(params: {
  userId: string;
  userEmail: string;
  planId: Exclude<PlanId, 'free'>;
  appBaseUrl: string;
}): Promise<{ checkoutUrl: string }> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const priceId =
    params.planId === 'pro' ? process.env.STRIPE_PRICE_PRO : process.env.STRIPE_PRICE_ESCOLA;

  if (!secretKey || !priceId) {
    const err = new Error(
      'Cobrança recorrente desabilitada até a configuração das credenciais do provedor Stripe no servidor.',
    );
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const form = new URLSearchParams();
  form.set('mode', 'subscription');
  form.set('customer_email', params.userEmail);
  form.set('line_items[0][price]', priceId);
  form.set('line_items[0][quantity]', '1');
  form.set('success_url', `${params.appBaseUrl}/app/assinatura?checkout=sucesso`);
  form.set('cancel_url', `${params.appBaseUrl}/app/assinatura?checkout=cancelado`);
  form.set('metadata[userId]', params.userId);
  form.set('metadata[planId]', params.planId);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw new Error(data.error?.message || 'Erro ao iniciar checkout Stripe.');
  }
  return { checkoutUrl: data.url };
}

export async function createStripePortalSession(params: {
  customerId: string;
  appBaseUrl: string;
}): Promise<{ portalUrl: string }> {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    const err = new Error('Portal de cobrança indisponível sem STRIPE_SECRET_KEY configurada.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }

  const form = new URLSearchParams();
  form.set('customer', params.customerId);
  form.set('return_url', `${params.appBaseUrl}/app/assinatura`);

  const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw new Error(data.error?.message || 'Erro ao abrir portal de cobrança.');
  }
  return { portalUrl: data.url };
}

export function verifyStripeWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  webhookSecret: string,
): boolean {
  if (!signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    }),
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'hex');
  const actualBuf = Buffer.from(v1, 'hex');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function processStripeWebhookEvent(event: {
  id: string;
  type: string;
  data?: { object?: Record<string, unknown> };
}) {
  const db = getDb();
  try {
    db.exec('BEGIN IMMEDIATE');
    const already = db
      .prepare(`SELECT event_id FROM stripe_webhook_events WHERE event_id = ?`)
      .get(event.id);
    if (already) {
      db.exec('COMMIT');
      return { deduplicated: true };
    }

    db.prepare(`INSERT INTO stripe_webhook_events (event_id, processed_at) VALUES (?, ?)`).run(
      event.id,
      new Date().toISOString(),
    );

    const obj = event.data?.object || {};
    const metadata = (obj.metadata as Record<string, string> | undefined) || {};

    if (event.type === 'checkout.session.completed' && metadata.userId && metadata.planId) {
      const userId = metadata.userId;
      const planId = metadata.planId as PlanId;
      const subId = `sub_${crypto.randomUUID().replace(/-/g, '')}`;
      db.prepare(`UPDATE users SET plan = ?, updated_at = ? WHERE id = ?`).run(
        planId,
        new Date().toISOString(),
        userId,
      );
      db.prepare(
        `INSERT INTO subscriptions (id, user_id, organization_id, plan_id, status, provider, external_customer_id, external_subscription_id, current_period_end, created_at)
         VALUES (?, ?, NULL, ?, 'active', 'stripe', ?, ?, NULL, ?)`,
      ).run(
        subId,
        userId,
        planId,
        obj.customer ? String(obj.customer) : null,
        obj.subscription ? String(obj.subscription) : null,
        new Date().toISOString(),
      );
      writeAuditLog(userId, 'subscription_activated', 'subscription', subId, { planId });
    } else if (event.type === 'customer.subscription.deleted' && obj.id) {
      const extSubId = String(obj.id);
      const sub = db
        .prepare(`SELECT id, user_id FROM subscriptions WHERE external_subscription_id = ?`)
        .get(extSubId) as { id: string; user_id: string } | undefined;
      if (sub) {
        db.prepare(`UPDATE subscriptions SET status = 'canceled' WHERE id = ?`).run(sub.id);
        db.prepare(`UPDATE users SET plan = 'free', updated_at = ? WHERE id = ?`).run(
          new Date().toISOString(),
          sub.user_id,
        );
        writeAuditLog(sub.user_id, 'subscription_canceled', 'subscription', sub.id, {});
      }
    }

    db.exec('COMMIT');
    return { deduplicated: false };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  }
}
