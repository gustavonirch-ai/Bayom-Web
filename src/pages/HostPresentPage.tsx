import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { BAYOM_EASE, BAYOM_SPRING } from '../components/MotionPrimitives';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Square,
  Trash2,
  Trophy,
  Unlock,
  Users,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { BrandMark } from '../components/BrandMark';
import { SoundToggleButton } from '../components/SoundControls';
import { useSessionSocket } from '../hooks/useSessionSocket';
import { getInMemoryAuthToken, apiRequest } from '../lib/api';
import type { LiveSessionPublicState, Slide } from '../types/bayom';

export const HostPresentPage: React.FC = () => {
  const { id: sessionId = '' } = useParams<{ id: string }>();
  const [hostSlides, setHostSlides] = useState<Slide[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  const { state, setState, connectionState } = useSessionSocket({
    sessionId: sessionId || null,
    role: 'host',
    token: getInMemoryAuthToken(),
  });

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    apiRequest<{ state: LiveSessionPublicState; hostSlides: Slide[] }>(
      `/api/sessions/${sessionId}`,
    )
      .then((res) => {
        setState(res.state);
        setHostSlides(res.hostSlides);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar sessão.'));
  }, [sessionId, setState]);

  const joinUrl = useMemo(() => {
    if (!state?.pin) return '';
    return `${window.location.origin}/jogar/${state.pin}`;
  }, [state?.pin]);

  useEffect(() => {
    if (!joinUrl) return;
    QRCode.toDataURL(joinUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#102E24', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [joinUrl]);

  const sendControl = async (action: string, extra: Record<string, unknown> = {}) => {
    setError(null);
    try {
      const res = await apiRequest<{ state: LiveSessionPublicState }>(
        `/api/sessions/${sessionId}/control`,
        {
          method: 'POST',
          body: JSON.stringify({ action, ...extra }),
        },
      );
      setState(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao executar comando.');
    }
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    }
  };

  const handleCopyLink = async () => {
    if (!joinUrl) return;
    await navigator.clipboard?.writeText(joinUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const remainingSeconds = useMemo(() => {
    if (!state?.questionEndsAt) return null;
    if (state.status === 'paused' && state.remainingMsWhenPaused) {
      return Math.ceil(state.remainingMsWhenPaused / 1000);
    }
    return Math.max(0, Math.ceil((state.questionEndsAt - nowMs) / 1000));
  }, [state?.questionEndsAt, state?.status, state?.remainingMsWhenPaused, nowMs]);

  if (!state) {
    return (
      <div className="min-h-screen bg-[#102E24] text-white flex items-center justify-center p-6">
        <p className="text-sm">{error || 'Carregando ambiente de apresentação...'}</p>
      </div>
    );
  }

  const activeSlide = state.currentSlide;
  const hostFullSlide = hostSlides[state.currentSlideIndex];

  return (
    <div className="min-h-screen bg-[#102E24] text-[#F5F5EB] flex flex-col">
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-3 bayom-glass-dark border-b border-white/15 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/app/sessoes"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-white shrink-0"
            aria-label="Voltar às sessões"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <BrandMark variant="light" showWordmark={false} size={24} />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm sm:text-base text-white truncate">
              {state.activityTitle}
            </p>
            <p className="text-xs font-mono text-[#C5E5A0] tabular-nums">
              PIN {state.pin} · {state.participants.length} equipes ·{' '}
              {connectionState === 'connected' ? 'Sincronizado' : 'Reconectando'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SoundToggleButton variant="light" className="w-8 h-8" />
          <button
            type="button"
            onClick={() => sendControl('toggle_lock')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
          >
            {state.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            {state.locked ? 'Sala bloqueada' : 'Entrada aberta'}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="mx-4 mt-4 p-3 rounded-lg bg-red-950 border border-red-400/50 text-sm text-red-100">
          {error}
        </div>
      )}

      {/* Main Stage */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {/* LOBBY VIEW */}
          {state.status === 'lobby' && (
            <motion.div
              key="stage-lobby"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: BAYOM_EASE }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
            <div className="lg:col-span-5 bayom-glass text-[#14251E] rounded-3xl p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#235C41]">Acesse pelo celular em</p>
                <p className="font-mono text-sm font-bold text-[#102E24] break-all mt-0.5">
                  {joinUrl}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/80 border border-white text-center">
                <p className="text-xs font-semibold text-[#14251E]/70">PIN de entrada</p>
                <p className="font-mono text-4xl sm:text-5xl font-extrabold tracking-[0.18em] text-[#102E24] mt-1 tabular-nums">
                  {state.pin}
                </p>
              </div>

              {qrDataUrl && (
                <div className="flex justify-center">
                  <img
                    src={qrDataUrl}
                    alt={`QR Code para entrar na sala ${state.pin}`}
                    className="w-48 h-48 rounded-2xl border border-white shadow-sm"
                  />
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white/80 border border-[#14251E]/15 text-xs font-semibold hover:bg-white cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Link copiado' : 'Copiar link'}
                </button>
                <button
                  type="button"
                  onClick={() => sendControl('start')}
                  disabled={state.participants.length === 0 && false}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#235C41] text-white text-xs font-bold hover:bg-[#102E24] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Iniciar atividade
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bayom-glass-dark rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C5E5A0]" />
                  Sala de espera ({state.participants.length})
                </h2>
              </div>

              {state.participants.length === 0 ? (
                <div className="py-12 text-center text-sm text-white/70">
                  Aguardando os primeiros participantes entrarem com o PIN ou QR Code.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto">
                  {state.participants.map((p) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.18 }}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 border border-white/10"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarIllustration avatarId={p.avatarId} customDataUrl={p.customAvatarDataUrl} size={40} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{p.nickname}</p>
                          <p className="text-[11px] text-[#C5E5A0]">
                            {p.connected ? 'Conectado' : 'Ausente'}
                            {p.teamCode ? ` · Equipe ${p.teamCode}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendControl('kick_participant', { participantId: p.id })}
                        className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10"
                        aria-label={`Remover ${p.nickname}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
            </motion.div>
          )}

          {/* COUNTDOWN BETWEEN ROUNDS */}
          {state.status === 'countdown' && (
            <motion.div
              key={`stage-countdown-${state.sessionId}-${state.currentSlideIndex}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.22, ease: BAYOM_EASE }}
              className="text-center space-y-5 py-6"
            >
              <p className="font-display text-2xl font-bold text-white">
                Abrindo próxima pergunta...
              </p>
              <button
                type="button"
                onClick={() => sendControl('skip_countdown')}
                className="px-6 py-3 rounded-full bg-[#C5E5A0] text-[#090D0B] font-bold text-sm shadow-xl hover:bg-white cursor-pointer active:scale-95 transition-all"
              >
                Abrir agora
              </button>
            </motion.div>
          )}

          {/* QUESTION / PAUSED / REVEAL */}
          {(state.status === 'question' ||
            state.status === 'paused' ||
            state.status === 'reveal') &&
            activeSlide && (
              <motion.div
                key={`stage-question-${state.currentSlideIndex}-${state.status}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: BAYOM_EASE }}
                className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 space-y-6"
              >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#14251E]/10">
                <span className="text-xs font-semibold text-[#235C41]">
                  Slide {state.currentSlideIndex + 1} de {state.totalSlides} ·{' '}
                  {state.status === 'paused'
                    ? 'Pausado'
                    : state.status === 'reveal'
                      ? 'Resposta revelada'
                      : 'Recebendo respostas'}
                </span>
                <div className="flex items-center gap-3 font-mono tabular-nums text-sm">
                  <span className="px-3 py-1 rounded-lg bg-[#F5F5EB] font-bold text-[#102E24]">
                    {state.answersCount} / {state.participants.length} respostas
                  </span>
                  {remainingSeconds !== null && activeSlide.type !== 'info' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#102E24] text-[#C5E5A0] font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      {remainingSeconds}s
                    </span>
                  )}
                </div>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102E24]">
                {activeSlide.title}
              </h2>
              {activeSlide.body && (
                <p className="text-sm sm:text-base text-[#14251E]/75">{activeSlide.body}</p>
              )}

              {/* Options & Distribution */}
              {(activeSlide.type === 'multiple_choice' ||
                activeSlide.type === 'true_false' ||
                activeSlide.type === 'poll') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeSlide.options.map((opt, idx) => {
                    const distCount = state.revealData?.distribution?.[opt.id] || 0;
                    const isCorrect =
                      state.status === 'reveal' &&
                      String(state.revealData?.correctAnswer) === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={`p-4 rounded-xl border-2 flex items-center justify-between gap-3 ${
                          isCorrect
                            ? 'bg-[#235C41] text-white border-[#102E24]'
                            : 'bg-[#F5F5EB]/60 text-[#102E24] border-[#14251E]/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-[#102E24] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="font-semibold text-sm sm:text-base">{opt.text}</span>
                        </div>
                        {state.status === 'reveal' && (
                          <span className="font-mono tabular-nums font-bold text-sm shrink-0">
                            {distCount} {isCorrect ? '· Correta' : ''}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Word Cloud Reveal */}
              {activeSlide.type === 'word_cloud' && state.status === 'reveal' && (
                <div className="p-6 rounded-xl bg-[#F5F5EB] flex flex-wrap items-baseline gap-5">
                  {(state.revealData?.wordCloud || []).length === 0 ? (
                    <p className="text-sm text-[#14251E]/70">Nenhuma palavra recebida.</p>
                  ) : (
                    state.revealData?.wordCloud.map((w) => (
                      <span
                        key={w.word}
                        className="font-display font-bold text-[#102E24]"
                        style={{ fontSize: `${Math.min(34, 15 + w.count * 3)}px` }}
                      >
                        {w.word} ({w.count})
                      </span>
                    ))
                  )}
                </div>
              )}

              {/* Open Question Reveal */}
              {activeSlide.type === 'open_question' && state.status === 'reveal' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(state.revealData?.openResponses || []).map((r) => (
                    <div key={r.id} className="p-3.5 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10">
                      <p className="text-xs font-semibold text-[#235C41]">{r.nickname}</p>
                      <p className="text-sm mt-1 text-[#102E24]">{r.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Scale Reveal */}
              {activeSlide.type === 'scale' && state.status === 'reveal' && (
                <div className="p-5 rounded-xl bg-[#F5F5EB] flex items-center justify-between">
                  <span className="text-sm font-semibold">Média da turma</span>
                  <span className="font-mono text-2xl font-extrabold text-[#235C41] tabular-nums">
                    {state.revealData?.scaleAverage ?? '—'}
                  </span>
                </div>
              )}

              {state.status === 'reveal' &&
                (state.revealData?.explanation || hostFullSlide?.explanation) && (
                  <div className="p-4 rounded-xl bg-[#C5E5A0]/35 border border-[#235C41]/25 text-sm text-[#102E24]">
                    <strong>Explicação: </strong>
                    {state.revealData?.explanation || hostFullSlide?.explanation}
                  </div>
                )}
              </motion.div>
            )}

          {/* LEADERBOARD / FINISHED PODIUM */}
          {(state.status === 'leaderboard' || state.status === 'finished') && (
            <motion.div
              key={`stage-board-${state.status}-${state.currentSlideIndex}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: BAYOM_EASE }}
              className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 space-y-6"
            >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-6 h-6 text-[#235C41]" />
                <h2 className="font-display text-2xl font-extrabold text-[#102E24]">
                  {state.status === 'finished' ? 'Pódio final da atividade' : 'Placar ao vivo'}
                </h2>
              </div>
              {state.status === 'finished' && (
                <Link
                  to={`/app/relatorios/${state.sessionId}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold hover:bg-[#102E24]"
                >
                  <BarChart3 className="w-4 h-4" />
                  Ver relatório completo
                </Link>
              )}
            </div>

            {state.rankingEnabled && state.leaderboard.length > 0 ? (
              <>
                {state.status === 'finished' && state.leaderboard.length >= 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-2">
                    {[1, 0, 2].map((idx) => {
                      const entry = state.leaderboard[idx];
                      if (!entry) return <div key={idx} className="hidden sm:block" />;
                      const isFirst = idx === 0;
                      return (
                        <motion.div
                          key={entry.id}
                          initial={{ opacity: 0, y: 18, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ ...BAYOM_SPRING, delay: isFirst ? 0.14 : idx === 1 ? 0.06 : 0.22 }}
                          className={`rounded-2xl p-5 text-center border ${
                            isFirst
                              ? 'bg-[#102E24] text-white border-[#102E24] sm:py-8'
                              : 'bg-[#F5F5EB] text-[#102E24] border-[#14251E]/15'
                          }`}
                        >
                          <p className={`font-mono text-xs font-bold ${isFirst ? 'text-[#C5E5A0]' : 'text-[#235C41]'}`}>
                            {entry.rank}º lugar
                          </p>
                          <div className="my-3 flex justify-center">
                            <AvatarIllustration avatarId={entry.avatarId} customDataUrl={entry.customAvatarDataUrl} size={isFirst ? 80 : 64} />
                          </div>
                          <p className="font-display font-bold text-base truncate">{entry.name}</p>
                          <p className="font-mono tabular-nums font-extrabold text-lg mt-1">
                            {entry.score} pts
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                <div className="divide-y divide-[#14251E]/10 border-t border-[#14251E]/10">
                  {state.leaderboard.map((entry) => (
                    <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-bold text-sm w-6 text-[#235C41]">
                          #{entry.rank}
                        </span>
                        <AvatarIllustration avatarId={entry.avatarId} customDataUrl={entry.customAvatarDataUrl} size={36} />
                        <span className="font-semibold text-sm truncate">{entry.name}</span>
                      </div>
                      <div className="flex items-center gap-4 font-mono tabular-nums text-xs">
                        {entry.deltaRank !== 0 && (
                          <span className="text-[#377653]">
                            {entry.deltaRank > 0 ? `+${entry.deltaRank}` : entry.deltaRank} pos
                          </span>
                        )}
                        <span className="font-bold text-sm text-[#102E24]">{entry.score} pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#14251E]/75">
                Atividade conduzida em modo colaborativo sem ranking competitivo.
              </p>
            )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Host Mobile-Friendly Floating Glass Control Dock */}
      {state.status !== 'lobby' && state.status !== 'finished' && (
        <footer className="sticky bottom-3 z-30 mx-3 sm:mx-6 mb-3 rounded-2xl bayom-glass-dark px-4 py-3">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {state.status === 'question' && (
                <>
                  <button
                    type="button"
                    onClick={() => sendControl('pause')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                  >
                    <Pause className="w-4 h-4" />
                    Pausar
                  </button>
                  <button
                    type="button"
                    onClick={() => sendControl('reveal')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C5E5A0] text-[#102E24] text-xs font-bold hover:bg-white cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    Revelar resposta
                  </button>
                </>
              )}
              {state.status === 'paused' && (
                <button
                  type="button"
                  onClick={() => sendControl('resume')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C5E5A0] text-[#102E24] text-xs font-bold cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Retomar
                </button>
              )}
              {state.status === 'reveal' && (
                <>
                  {state.rankingEnabled && (
                    <button
                      type="button"
                      onClick={() => sendControl('leaderboard')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                    >
                      <Trophy className="w-4 h-4" />
                      Exibir ranking
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => sendControl('next')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C5E5A0] text-[#102E24] text-xs font-bold hover:bg-white cursor-pointer"
                  >
                    {state.currentSlideIndex + 1 >= state.totalSlides
                      ? 'Ir para o pódio'
                      : 'Próximo slide'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
              {state.status === 'leaderboard' && (
                <button
                  type="button"
                  onClick={() => sendControl('next')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C5E5A0] text-[#102E24] text-xs font-bold hover:bg-white cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {state.currentSlideIndex + 1 >= state.totalSlides
                    ? 'Encerrar e ver pódio'
                    : 'Avançar'}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => sendControl('finish')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/20 text-xs font-semibold text-white/85 hover:bg-white/10 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              Encerrar sala
            </button>
          </div>
        </footer>
      )}
    </div>
  );
};
