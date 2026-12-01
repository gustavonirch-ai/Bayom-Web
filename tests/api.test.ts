import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { WebSocket } from 'ws';

const tempDbPath = path.join(
  os.tmpdir(),
  `bayom-test-${Date.now()}-${Math.random().toString(16).slice(2)}.db`,
);
process.env.BAYOM_DB_PATH = tempDbPath;

const { createBayomServer } = await import('../server.ts');

let baseUrl = '';
let wsBaseUrl = '';
let srv: ReturnType<typeof createBayomServer>['server'] | null = null;
let wssRef: ReturnType<typeof createBayomServer>['wss'] | null = null;

async function jsonReq<T>(
  route: string,
  options: RequestInit & { token?: string } = {},
): Promise<{ status: number; data: T }> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);
  const res = await fetch(`${baseUrl}${route}`, {
    ...options,
    headers,
  });
  const text = await res.text();
  let data: unknown = text;
  try {
    data = JSON.parse(text);
  } catch {
    // non-json response (e.g., CSV)
  }
  return { status: res.status, data: data as T };
}

function connectWs(url: string): Promise<{ ws: WebSocket; messages: unknown[] }> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const messages: unknown[] = [];
    ws.on('message', (raw) => {
      try {
        messages.push(JSON.parse(raw.toString()));
      } catch {
        // ignore
      }
    });
    ws.once('open', () => resolve({ ws, messages }));
    ws.once('error', reject);
  });
}

test.before(async () => {
  const { server, wss } = createBayomServer();
  srv = server;
  wssRef = wss;
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
        wsBaseUrl = `ws://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

test.after(async () => {
  if (wssRef) {
    for (const client of wssRef.clients) client.terminate();
    wssRef.close();
  }
  if (srv) {
    srv.closeAllConnections?.();
    await new Promise<void>((resolve) => srv!.close(() => resolve()));
  }
  for (const suffix of ['', '-wal', '-shm']) {
    const file = `${tempDbPath}${suffix}`;
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
});

test('Fluxo completo: cadastro, RBAC, limites do plano Free, sessão ao vivo multi-participante, CSV e moderação', async () => {
  // 1. Healthcheck
  const health = await jsonReq<{ status: string }>('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  // 2. Cadastro de 2 aplicadores distintos
  const regHostA = await jsonReq<{
    token: string;
    user: { id: string; role: string; plan: string };
    verificationCode: string;
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Professora Marina',
      email: 'marina@escola.test',
      password: 'SenhaForte123',
    }),
  });
  assert.equal(regHostA.status, 201);
  assert.equal(regHostA.data.user.role, 'aplicador');
  assert.equal(regHostA.data.user.plan, 'free');
  const tokenA = regHostA.data.token;

  // Confirmação de e-mail
  const verifyRes = await jsonReq<{ ok: boolean }>('/api/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token: regHostA.data.verificationCode }),
  });
  assert.equal(verifyRes.status, 200);

  const regHostB = await jsonReq<{ token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Professor Lucas',
      email: 'lucas@escola.test',
      password: 'SenhaForte123',
    }),
  });
  assert.equal(regHostB.status, 201);
  const tokenB = regHostB.data.token;

  // 3. Bloqueio de painel administrativo para aplicador comum
  const adminBlocked = await jsonReq<{ error: string }>('/api/admin/overview', {
    token: tokenA,
  });
  assert.equal(adminBlocked.status, 403);

  // 4. Criação livre de atividades para funcionalidades básicas (sem bloqueio de 3 atividades)
  const slidePayload = {
    orderIndex: 0,
    type: 'multiple_choice',
    title: 'Qual figura possui 3 lados?',
    body: '',
    imageUrl: null,
    timeLimitSec: 30,
    points: 100,
    options: [
      { id: 'a', text: 'Triângulo' },
      { id: 'b', text: 'Quadrado' },
      { id: 'c', text: 'Pentágono' },
    ],
    correctAnswer: 'a',
    explanation: 'Triângulos possuem exatamente três lados.',
    scaleMin: 1,
    scaleMax: 5,
  };

  let primaryActivityId = '';
  for (let i = 1; i <= 4; i++) {
    const createAct = await jsonReq<{ activity: { id: string } }>('/api/activities', {
      method: 'POST',
      token: tokenA,
      body: JSON.stringify({
        title: `Atividade Geometria ${i}`,
        description: 'Revisão de polígonos',
        theme: 'floresta',
        competitionMode: 'individual',
        speedBonusEnabled: false,
        rankingEnabled: true,
        slides: [slidePayload],
      }),
    });
    assert.equal(createAct.status, 201);
    if (i === 1) primaryActivityId = createAct.data.activity.id;
  }

  // Isolamento de proprietário: Host B não pode ler atividade do Host A
  const crossOwnerRead = await jsonReq<{ error: string }>(
    `/api/activities/${primaryActivityId}`,
    { token: tokenB },
  );
  assert.equal(crossOwnerRead.status, 403);

  // 5. Iniciar sessão ao vivo
  const startSession = await jsonReq<{
    sessionId: string;
    pin: string;
    state: { currentSlide: Record<string, unknown> | null };
  }>('/api/sessions', {
    method: 'POST',
    token: tokenA,
    body: JSON.stringify({ activityId: primaryActivityId }),
  });
  assert.equal(startSession.status, 201);
  assert.match(startSession.data.pin, /^\d{6}$/);
  const { sessionId, pin } = startSession.data;

  // Gabarito nunca pode vazar no estado público antes da revelação
  assert.equal(
    (startSession.data.state.currentSlide as Record<string, unknown>)?.correctAnswer,
    undefined,
  );

  // 6. Moderação de apelido inadequado e entrada de 2 participantes independentes
  const badNickname = await jsonReq<{ error: string }>('/api/sessions/join', {
    method: 'POST',
    body: JSON.stringify({
      pin,
      nickname: 'idiota123',
      avatarId: 'classicos-gato',
    }),
  });
  assert.equal(badNickname.status, 400);

  const joinP1 = await jsonReq<{
    participantId: string;
    participantToken: string;
    state: { participants: Array<{ id: string }> };
  }>('/api/sessions/join', {
    method: 'POST',
    body: JSON.stringify({
      pin,
      nickname: 'Equipe Lobo',
      avatarId: 'classicos-gato',
    }),
  });
  assert.equal(joinP1.status, 201);
  const chosen = joinP1.data.state.participants.find(p => p.id === joinP1.data.participantId) as {id:string;avatarId?:string}|undefined;
  assert.equal(chosen?.avatarId,'classicos-gato');
  const rejectedAvatar = await jsonReq<{error:string}>('/api/sessions/join',{
    method:'POST',body:JSON.stringify({pin,nickname:'Equipe Teste',avatarId:'not-in-library'})
  });
  assert.equal(rejectedAvatar.status,400);
  const unauthorizedPhoto = await jsonReq<{error:string}>('/api/sessions/join',{
    method:'POST',body:JSON.stringify({pin,nickname:'Equipe Teste',avatarId:'custom',customAvatarDataUrl:'data:image/jpeg;base64,AAAA'})
  });
  assert.equal(unauthorizedPhoto.status,403);

  // Apelido duplicado bloqueado
  const dupNickname = await jsonReq<{ error: string }>('/api/sessions/join', {
    method: 'POST',
    body: JSON.stringify({
      pin,
      nickname: 'equipe lobo',
      avatarId: 'classicos-raposa',
    }),
  });
  assert.equal(dupNickname.status, 409);

  const joinP2 = await jsonReq<{
    participantId: string;
    participantToken: string;
  }>('/api/sessions/join', {
    method: 'POST',
    body: JSON.stringify({
      pin,
      nickname: 'Equipe Coruja',
      avatarId: 'classicos-coruja',
    }),
  });
  assert.equal(joinP2.status, 201);

  // Conecta 2 WebSockets independentes
  const wsP1 = await connectWs(
    `${wsBaseUrl}/ws?sessionId=${sessionId}&role=participant&token=${joinP1.data.participantToken}`,
  );
  const wsP2 = await connectWs(
    `${wsBaseUrl}/ws?sessionId=${sessionId}&role=participant&token=${joinP2.data.participantToken}`,
  );

  // 7. Bloqueio de sala impede novos entrantes
  await jsonReq('/api/sessions/' + sessionId + '/control', {
    method: 'POST',
    token: tokenA,
    body: JSON.stringify({ action: 'toggle_lock' }),
  });
  const lockedJoin = await jsonReq<{ error: string }>('/api/sessions/join', {
    method: 'POST',
    body: JSON.stringify({
      pin,
      nickname: 'Atrasado',
      avatarId: 'classicos-coelho',
    }),
  });
  assert.equal(lockedJoin.status, 403);

  // 8. Inicia atividade e pula contagem regressiva para liberar pergunta
  await jsonReq(`/api/sessions/${sessionId}/control`, {
    method: 'POST',
    token: tokenA,
    body: JSON.stringify({ action: 'start' }),
  });
  const activeState = await jsonReq<{
    state: { status: string; currentSlide: { id: string } };
  }>(`/api/sessions/${sessionId}/control`, {
    method: 'POST',
    token: tokenA,
    body: JSON.stringify({ action: 'skip_countdown' }),
  });
  assert.equal(activeState.status, 200);
  assert.equal(activeState.data.state.status, 'question');
  const slideId = activeState.data.state.currentSlide.id;

  // 9. Submissão de respostas e bloqueio de resposta duplicada
  const ans1 = await jsonReq<{ ok: boolean; pointsAwarded: number }>(
    `/api/sessions/${sessionId}/answers`,
    {
      method: 'POST',
      body: JSON.stringify({
        participantToken: joinP1.data.participantToken,
        slideId,
        answer: 'a',
      }),
    },
  );
  assert.equal(ans1.status, 200);
  assert.equal(ans1.data.pointsAwarded, 100);

  const dupAns1 = await jsonReq<{ error: string }>(`/api/sessions/${sessionId}/answers`, {
    method: 'POST',
    body: JSON.stringify({
      participantToken: joinP1.data.participantToken,
      slideId,
      answer: 'b',
    }),
  });
  assert.equal(dupAns1.status, 409);

  const ans2 = await jsonReq<{ ok: boolean; pointsAwarded: number }>(
    `/api/sessions/${sessionId}/answers`,
    {
      method: 'POST',
      body: JSON.stringify({
        participantToken: joinP2.data.participantToken,
        slideId,
        answer: 'b',
      }),
    },
  );
  assert.equal(ans2.status, 200);
  assert.equal(ans2.data.pointsAwarded, 0);

  // 10. Revelar resposta e verificar que WebSockets receberam atualização
  const revealRes = await jsonReq<{
    state: { status: string; revealData: { correctAnswer: string }; leaderboard: Array<{ score: number }> };
  }>(`/api/sessions/${sessionId}/control`, {
    method: 'POST',
    token: tokenA,
    body: JSON.stringify({ action: 'reveal' }),
  });
  assert.equal(revealRes.data.state.status, 'reveal');
  assert.equal(revealRes.data.state.revealData.correctAnswer, 'a');
  assert.equal(revealRes.data.state.leaderboard[0].score, 100);

  await new Promise((r) => setTimeout(r, 120));
  assert.ok(wsP1.messages.length >= 2);
  assert.ok(wsP2.messages.length >= 2);

  // 11. Reconexão de P1 preserva ID e pontuação
  const reconnectP1 = await jsonReq<{
    participantId: string;
    state: { participants: Array<{ id: string; score: number }> };
  }>('/api/sessions/join', {
    method: 'POST',
    body: JSON.stringify({
      pin,
      nickname: 'Equipe Lobo',
      avatarId: 'classicos-gato',
      participantToken: joinP1.data.participantToken,
    }),
  });
  assert.equal(reconnectP1.status, 200);
  assert.equal(reconnectP1.data.participantId, joinP1.data.participantId);
  const p1State = reconnectP1.data.state.participants.find(
    (p) => p.id === joinP1.data.participantId,
  );
  assert.equal(p1State?.score, 100);

  // 12. Encerramento, relatório e exportação CSV
  await jsonReq(`/api/sessions/${sessionId}/control`, {
    method: 'POST',
    token: tokenA,
    body: JSON.stringify({ action: 'finish' }),
  });

  const csvRes = await jsonReq<string>(`/api/reports/${sessionId}?format=csv`, {
    token: tokenA,
  });
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.data.includes('"Equipe Lobo",100,1,1'));

  wsP1.ws.close();
  wsP2.ws.close();
});
