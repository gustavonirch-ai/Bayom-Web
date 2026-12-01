import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  PauseCircle,
  Trophy,
  Users,
  Wifi,
  XCircle,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { AvatarPickerModal } from '../components/AvatarPickerModal';
import { BrandMark } from '../components/BrandMark';
import { BAYOM_AVATARS } from '../data/avatars';
import { useSessionSocket } from '../hooks/useSessionSocket';
import { apiRequest } from '../lib/api';
import type { LiveSessionPublicState } from '../types/bayom';

export const PlayJoinPage: React.FC = () => {
  const { pin: paramPin } = useParams<{ pin?: string }>();
  const navigate = useNavigate();

  const [pinInput, setPinInput] = useState(paramPin || '');
  const [lookupInfo, setLookupInfo] = useState<{
    sessionId: string;
    pin: string;
    activityTitle: string;
    competitionMode: string;
    locked: boolean;
  } | null>(null);

  const [nickname, setNickname] = useState('');
  const [avatarId, setAvatarId] = useState(BAYOM_AVATARS[0].id);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [teamAction, setTeamAction] = useState<'create' | 'join'>('create');
  const [teamCodeInput, setTeamCodeInput] = useState('');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [participantToken, setParticipantToken] = useState<string | null>(null);
  const [myTeamCode, setMyTeamCode] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Answer state per slide
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, unknown>>({});
  const [draftOrdering, setDraftOrdering] = useState<string[]>([]);
  const [draftMatching, setDraftMatching] = useState<Record<string, string>>({});
  const [draftText, setDraftText] = useState('');
  const [draftScale, setDraftScale] = useState<number>(3);
  const [nowMs, setNowMs] = useState(Date.now());

  const { state, setState, connectionState } = useSessionSocket({
    sessionId,
    role: 'participant',
    token: participantToken,
  });

  // Live timer tick
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Automatic lookup and reconnection if PIN is in URL
  useEffect(() => {
    if (!paramPin || !/^\d{6}$/.test(paramPin)) return;
    setPinInput(paramPin);

    const savedKey = `bayom_session_${paramPin}`;
    let saved: { participantToken: string } | null = null;
    try {
      const raw = sessionStorage.getItem(savedKey);
      if (raw) saved = JSON.parse(raw);
    } catch {
      // ignore
    }

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const info = await apiRequest<{
          sessionId: string;
          pin: string;
          activityTitle: string;
          competitionMode: string;
          locked: boolean;
        }>(`/api/sessions/lookup/${paramPin}`);
        setLookupInfo(info);

        if (saved?.participantToken) {
          const rejoined = await apiRequest<{
            sessionId: string;
            participantId: string;
            participantToken: string;
            teamCode: string | null;
            state: LiveSessionPublicState;
          }>('/api/sessions/join', {
            method: 'POST',
            body: JSON.stringify({
              pin: paramPin,
              nickname: 'Reconexao',
              avatarId: BAYOM_AVATARS[0].id,
              participantToken: saved.participantToken,
            }),
          });
          setSessionId(rejoined.sessionId);
          setParticipantId(rejoined.participantId);
          setParticipantToken(rejoined.participantToken);
          setMyTeamCode(rejoined.teamCode);
          setState(rejoined.state);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Sala não encontrada.');
      } finally {
        setLoading(false);
      }
    })();
  }, [paramPin, setState]);

  // Reset slide-local interactive drafts when slide changes
  const activeSlide = state?.currentSlide || null;
  useEffect(() => {
    if (!activeSlide) return;
    if (activeSlide.type === 'ordering') {
      setDraftOrdering(activeSlide.options.map((o) => o.id));
    } else if (activeSlide.type === 'matching') {
      setDraftMatching({});
    } else if (activeSlide.type === 'scale') {
      setDraftScale(Math.ceil((activeSlide.scaleMin + activeSlide.scaleMax) / 2));
    } else {
      setDraftText('');
    }
  }, [activeSlide?.id, activeSlide?.type]);

  const handleLookupPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPin = pinInput.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleanPin)) {
      setError('Digite o PIN numérico de 6 dígitos fornecido pelo aplicador.');
      return;
    }
    setLoading(true);
    try {
      const info = await apiRequest<{
        sessionId: string;
        pin: string;
        activityTitle: string;
        competitionMode: string;
        locked: boolean;
      }>(`/api/sessions/lookup/${cleanPin}`);
      setLookupInfo(info);
      navigate(`/jogar/${cleanPin}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN inválido.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInfo) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{
        sessionId: string;
        participantId: string;
        participantToken: string;
        teamCode: string | null;
        state: LiveSessionPublicState;
      }>('/api/sessions/join', {
        method: 'POST',
        body: JSON.stringify({
          pin: lookupInfo.pin,
          nickname: nickname.trim(),
          avatarId,
          teamAction,
          teamCode: teamAction === 'join' ? teamCodeInput.trim().toUpperCase() : undefined,
        }),
      });
      try {
        sessionStorage.setItem(
          `bayom_session_${lookupInfo.pin}`,
          JSON.stringify({ participantToken: res.participantToken }),
        );
      } catch {
        // ignore storage restrictions
      }
      setSessionId(res.sessionId);
      setParticipantId(res.participantId);
      setParticipantToken(res.participantToken);
      setMyTeamCode(res.teamCode);
      setState(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível ingressar na sala.');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (answerValue: unknown) => {
    if (!sessionId || !participantToken || !activeSlide) return;
    if (submittedAnswers[activeSlide.id] !== undefined) return;
    setError(null);
    setSubmittedAnswers((prev) => ({ ...prev, [activeSlide.id]: answerValue }));
    try {
      await apiRequest(`/api/sessions/${sessionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({
          participantToken,
          slideId: activeSlide.id,
          answer: answerValue,
        }),
      });
    } catch (err) {
      setSubmittedAnswers((prev) => {
        const copy = { ...prev };
        delete copy[activeSlide.id];
        return copy;
      });
      setError(err instanceof Error ? err.message : 'Falha ao enviar resposta.');
    }
  };

  const me = useMemo(
    () => state?.participants.find((p) => p.id === participantId) || null,
    [state?.participants, participantId],
  );

  const remainingSeconds = useMemo(() => {
    if (!state?.questionEndsAt) return null;
    if (state.status === 'paused' && state.remainingMsWhenPaused) {
      return Math.ceil(state.remainingMsWhenPaused / 1000);
    }
    return Math.max(0, Math.ceil((state.questionEndsAt - nowMs) / 1000));
  }, [state?.questionEndsAt, state?.status, state?.remainingMsWhenPaused, nowMs]);

  // ========== NOT JOINED YET ==========
  if (!sessionId || !state) {
    return (
      <div className="min-h-screen bg-[#F5F5EB] text-[#14251E] flex flex-col">
        <header className="px-4 sm:px-6 h-16 flex items-center justify-between border-b border-[#14251E]/10 bg-white">
          <Link to="/">
            <BrandMark variant="dark" size={26} />
          </Link>
          <Link to="/" className="text-xs font-semibold text-[#235C41] hover:underline">
            Voltar ao início
          </Link>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#14251E]/15 p-6 sm:p-8 space-y-6">
            {!lookupInfo ? (
              <form onSubmit={handleLookupPin} className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-[#102E24]">
                    Participar de uma atividade
                  </h1>
                  <p className="mt-1 text-sm text-[#14251E]/75">
                    Digite o PIN de 6 dígitos informado pelo aplicador. Não é necessário cadastro.
                  </p>
                </div>

                {error && (
                  <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="pin-input" className="block text-xs font-semibold text-[#14251E] mb-1.5">
                    PIN da sala
                  </label>
                  <input
                    id="pin-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full text-center font-mono text-3xl tracking-[0.25em] font-bold py-4 rounded-xl border border-[#14251E]/25 bg-[#F5F5EB]/50 focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-[#235C41] text-white font-bold text-base hover:bg-[#102E24] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Buscando sala...' : 'Continuar'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinSession} className="space-y-5">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#235C41]">
                    Sala {lookupInfo.pin}
                  </p>
                  <h1 className="font-display text-xl font-extrabold text-[#102E24] mt-1">
                    {lookupInfo.activityTitle}
                  </h1>
                </div>

                {error && (
                  <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                    {error}
                  </div>
                )}

                <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10">
                  <AvatarIllustration avatarId={avatarId} size={64} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#14251E]/70">Mascote selecionado</p>
                    <p className="text-sm font-bold text-[#102E24] truncate">
                      {BAYOM_AVATARS.find((a) => a.id === avatarId)?.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setAvatarModalOpen(true)}
                      className="mt-1 text-xs font-semibold text-[#235C41] hover:underline cursor-pointer"
                    >
                      Escolher entre 50 mascotes
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="nickname-input" className="block text-sm font-semibold text-[#14251E] mb-1.5">
                    Nome fictício da equipe ou apelido
                  </label>
                  <input
                    id="nickname-input"
                    type="text"
                    required
                    minLength={2}
                    maxLength={28}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Ex.: Equipe Águia Sul"
                    className="w-full px-3.5 py-3 rounded-xl border border-[#14251E]/20 text-base"
                  />
                </div>

                {lookupInfo.competitionMode === 'multidevice_team' && (
                  <div className="p-3.5 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10 space-y-3">
                    <p className="text-xs font-semibold text-[#102E24]">
                      Modo equipe multidispositivo
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTeamAction('create')}
                        className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                          teamAction === 'create'
                            ? 'bg-[#235C41] text-white'
                            : 'bg-white border border-[#14251E]/15'
                        }`}
                      >
                        Criar nova equipe
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeamAction('join')}
                        className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                          teamAction === 'join'
                            ? 'bg-[#235C41] text-white'
                            : 'bg-white border border-[#14251E]/15'
                        }`}
                      >
                        Entrar por código
                      </button>
                    </div>
                    {teamAction === 'join' && (
                      <input
                        type="text"
                        value={teamCodeInput}
                        onChange={(e) => setTeamCodeInput(e.target.value.toUpperCase())}
                        placeholder="Código da equipe (ex.: A4F9)"
                        maxLength={8}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#14251E]/20 font-mono text-sm uppercase"
                      />
                    )}
                  </div>
                )}

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLookupInfo(null);
                      navigate('/jogar');
                    }}
                    className="px-4 py-3 rounded-xl border border-[#14251E]/20 text-sm font-semibold"
                  >
                    Trocar PIN
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 rounded-xl bg-[#235C41] text-white font-bold text-base hover:bg-[#102E24] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Entrando...' : 'Entrar na sala'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>

        <AvatarPickerModal
          open={avatarModalOpen}
          selectedId={avatarId}
          onSelect={(id) => setAvatarId(id)}
          onClose={() => setAvatarModalOpen(false)}
        />
      </div>
    );
  }

  // ========== CONNECTED TO LIVE SESSION ==========
  const hasAnsweredCurrent = activeSlide
    ? submittedAnswers[activeSlide.id] !== undefined
    : false;

  const isAnswerCorrectOnReveal = (() => {
    if (!activeSlide || !state.revealData || !hasAnsweredCurrent) return null;
    const ans = submittedAnswers[activeSlide.id];
    const corr = state.revealData.correctAnswer;
    if (corr === null || corr === undefined) return null;
    if (activeSlide.type === 'multiple_choice' || activeSlide.type === 'true_false') {
      return String(ans) === String(corr);
    }
    if (activeSlide.type === 'ordering' && Array.isArray(corr) && Array.isArray(ans)) {
      return corr.length === ans.length && corr.every((v, i) => String(v) === String(ans[i]));
    }
    if (activeSlide.type === 'matching' && Array.isArray(corr) && typeof ans === 'object' && ans) {
      return (corr as Array<{ id: string; right: string }>).every(
        (p) => (ans as Record<string, string>)[p.id] === p.right,
      );
    }
    return null;
  })();

  return (
    <div className="min-h-screen bg-[#102E24] text-[#F5F5EB] flex flex-col">
      {/* Compact Participant Top Bar */}
      <header className="px-4 py-3 bg-[#14251E] border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {me && <AvatarIllustration avatarId={me.avatarId} size={36} />}
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">
              {me?.nickname || nickname}
            </p>
            <p className="text-[11px] text-[#C5E5A0] font-mono tabular-nums">
              PIN {state.pin}
              {myTeamCode ? ` · Equipe ${myTeamCode}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="inline-flex items-center gap-1 text-xs text-white/75">
            <Wifi className="w-3.5 h-3.5 text-[#C5E5A0]" />
            {connectionState === 'connected' ? 'Ao vivo' : 'Reconectando'}
          </span>
          {state.rankingEnabled && (
            <div className="px-3 py-1 rounded-lg bg-[#235C41] text-white font-mono tabular-nums text-sm font-bold">
              {me?.score ?? 0} pts
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-center p-4 sm:p-6 max-w-2xl w-full mx-auto">
        {error && (
          <div role="alert" className="mb-4 p-3 rounded-xl bg-red-950 border border-red-400/50 text-sm text-red-100">
            {error}
          </div>
        )}

        {/* LOBBY */}
        {state.status === 'lobby' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 text-center space-y-5"
          >
            <div className="inline-flex p-3 rounded-2xl bg-[#F5F5EB]">
              <AvatarIllustration avatarId={me?.avatarId || avatarId} size={96} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#235C41]">Você está na sala de espera</p>
              <h1 className="mt-1 font-display text-2xl font-extrabold text-[#102E24]">
                {state.activityTitle}
              </h1>
              <p className="mt-2 text-sm text-[#14251E]/75">
                Aguarde o aplicador iniciar a atividade.
              </p>
            </div>
            {myTeamCode && (
              <div className="p-3 rounded-xl bg-[#F5F5EB] border border-[#235C41]/25">
                <p className="text-xs text-[#14251E]/75">Compartilhe com colegas da mesma equipe:</p>
                <p className="font-mono text-xl font-bold text-[#102E24] tracking-widest mt-1">
                  {myTeamCode}
                </p>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#14251E]/70">
              <Users className="w-4 h-4 text-[#235C41]" />
              <span className="tabular-nums">{state.participants.length} participantes conectados</span>
            </div>
          </motion.div>
        )}

        {/* COUNTDOWN */}
        {state.status === 'countdown' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-4 py-12"
          >
            <p className="text-sm font-semibold text-[#C5E5A0]">
              Pergunta {state.currentSlideIndex + 1} de {state.totalSlides}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              Prepare-se para responder
            </h2>
          </motion.div>
        )}

        {/* PAUSED */}
        {state.status === 'paused' && (
          <div className="bg-white text-[#14251E] rounded-2xl p-8 text-center space-y-3">
            <PauseCircle className="w-10 h-10 text-[#235C41] mx-auto" />
            <h2 className="font-display text-2xl font-bold text-[#102E24]">Atividade pausada</h2>
            <p className="text-sm text-[#14251E]/75">
              O aplicador pausou o temporizador temporariamente.
            </p>
          </div>
        )}

        {/* ACTIVE QUESTION */}
        {state.status === 'question' && activeSlide && (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#C5E5A0]">
              <span>
                Slide {state.currentSlideIndex + 1} de {state.totalSlides}
              </span>
              {remainingSeconds !== null && activeSlide.type !== 'info' && (
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-sm bg-[#235C41] text-white px-3 py-1 rounded-lg">
                  <Clock className="w-3.5 h-3.5" />
                  {remainingSeconds}s
                </span>
              )}
            </div>

            <div className="bg-white text-[#14251E] rounded-2xl p-5 sm:p-7 space-y-5">
              <div className="space-y-2">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102E24] leading-snug">
                  {activeSlide.title}
                </h2>
                {activeSlide.body && (
                  <p className="text-sm text-[#14251E]/75">{activeSlide.body}</p>
                )}
                {activeSlide.imageUrl && (
                  <img
                    src={activeSlide.imageUrl}
                    alt="Imagem do slide"
                    className="w-full max-h-60 object-contain rounded-xl bg-[#F5F5EB]"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              {activeSlide.type === 'info' ? (
                <p className="text-xs font-semibold text-[#235C41]">
                  Slide informativo · Aguarde o próximo passo do aplicador.
                </p>
              ) : hasAnsweredCurrent ? (
                <div className="p-6 rounded-xl bg-[#F5F5EB] border border-[#235C41]/25 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-[#235C41] mx-auto" />
                  <p className="font-display font-bold text-lg text-[#102E24]">
                    Resposta registrada
                  </p>
                  <p className="text-xs text-[#14251E]/75">
                    Aguarde a revelação autorizada pelo aplicador.
                  </p>
                </div>
              ) : (
                <>
                  {/* Multiple choice & Poll */}
                  {(activeSlide.type === 'multiple_choice' || activeSlide.type === 'poll') && (
                    <div className="grid grid-cols-1 gap-3">
                      {activeSlide.options.map((opt, idx) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => submitAnswer(opt.id)}
                          className="min-h-[56px] w-full text-left px-4 py-3.5 rounded-xl border-2 border-[#14251E]/15 bg-[#F5F5EB]/50 hover:border-[#235C41] hover:bg-[#C5E5A0]/25 active:scale-[0.99] transition-all flex items-center gap-3 cursor-pointer"
                        >
                          <span className="w-8 h-8 rounded-lg bg-[#102E24] text-white font-mono text-sm font-bold flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-sm sm:text-base font-semibold text-[#102E24]">
                            {opt.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* True / False */}
                  {activeSlide.type === 'true_false' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => submitAnswer('true')}
                        className="min-h-[72px] rounded-xl bg-[#235C41] text-white font-display text-lg font-bold flex items-center justify-center gap-2 hover:bg-[#102E24] cursor-pointer"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        Verdadeiro
                      </button>
                      <button
                        type="button"
                        onClick={() => submitAnswer('false')}
                        className="min-h-[72px] rounded-xl bg-[#14251E] text-white font-display text-lg font-bold flex items-center justify-center gap-2 hover:bg-black cursor-pointer"
                      >
                        <XCircle className="w-5 h-5" />
                        Falso
                      </button>
                    </div>
                  )}

                  {/* Word cloud / Open question */}
                  {(activeSlide.type === 'word_cloud' || activeSlide.type === 'open_question') && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (draftText.trim()) submitAnswer(draftText.trim());
                      }}
                      className="space-y-3"
                    >
                      <textarea
                        rows={activeSlide.type === 'word_cloud' ? 1 : 3}
                        maxLength={activeSlide.type === 'word_cloud' ? 32 : 180}
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder={
                          activeSlide.type === 'word_cloud'
                            ? 'Digite uma palavra curta...'
                            : 'Escreva sua resposta...'
                        }
                        className="w-full px-3.5 py-3 rounded-xl border border-[#14251E]/25 text-base"
                      />
                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-[#235C41] text-white font-bold text-sm hover:bg-[#102E24] cursor-pointer"
                      >
                        Enviar resposta
                      </button>
                    </form>
                  )}

                  {/* Scale */}
                  {activeSlide.type === 'scale' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-5 gap-2">
                        {Array.from(
                          { length: activeSlide.scaleMax - activeSlide.scaleMin + 1 },
                          (_, i) => activeSlide.scaleMin + i,
                        ).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setDraftScale(val)}
                            className={`min-h-[52px] rounded-xl font-mono text-lg font-bold border transition-colors cursor-pointer ${
                              draftScale === val
                                ? 'bg-[#235C41] text-white border-[#102E24]'
                                : 'bg-[#F5F5EB] text-[#102E24] border-[#14251E]/15'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => submitAnswer(draftScale)}
                        className="w-full py-3.5 rounded-xl bg-[#235C41] text-white font-bold text-sm hover:bg-[#102E24] cursor-pointer"
                      >
                        Confirmar avaliação ({draftScale})
                      </button>
                    </div>
                  )}

                  {/* Ordering */}
                  {activeSlide.type === 'ordering' && (
                    <div className="space-y-3">
                      {draftOrdering.map((optId, idx) => {
                        const opt = activeSlide.options.find((o) => o.id === optId);
                        if (!opt) return null;
                        return (
                          <div
                            key={opt.id}
                            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F5F5EB] border border-[#14251E]/15"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs font-bold text-[#235C41] w-5">
                                {idx + 1}.
                              </span>
                              <span className="text-sm font-semibold">{opt.text}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [...draftOrdering];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  setDraftOrdering(next);
                                }}
                                className="p-2 rounded-lg bg-white border border-[#14251E]/15 disabled:opacity-40"
                                aria-label="Mover para cima"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draftOrdering.length - 1}
                                onClick={() => {
                                  const next = [...draftOrdering];
                                  [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                  setDraftOrdering(next);
                                }}
                                className="p-2 rounded-lg bg-white border border-[#14251E]/15 disabled:opacity-40"
                                aria-label="Mover para baixo"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => submitAnswer(draftOrdering)}
                        className="w-full py-3.5 rounded-xl bg-[#235C41] text-white font-bold text-sm hover:bg-[#102E24] cursor-pointer"
                      >
                        Confirmar sequência
                      </button>
                    </div>
                  )}

                  {/* Matching */}
                  {activeSlide.type === 'matching' && (
                    <div className="space-y-3">
                      {activeSlide.options.map((leftOpt) => (
                        <div
                          key={leftOpt.id}
                          className="p-3 rounded-xl bg-[#F5F5EB] border border-[#14251E]/15 space-y-2"
                        >
                          <p className="text-sm font-bold text-[#102E24]">{leftOpt.text}</p>
                          <select
                            value={draftMatching[leftOpt.id] || ''}
                            onChange={(e) =>
                              setDraftMatching((prev) => ({
                                ...prev,
                                [leftOpt.id]: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2.5 rounded-lg bg-white border border-[#14251E]/20 text-sm"
                          >
                            <option value="">Selecione a correspondência...</option>
                            {(activeSlide.matchingRightPool || []).map((rText) => (
                              <option key={rText} value={rText}>
                                {rText}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => submitAnswer(draftMatching)}
                        disabled={
                          Object.keys(draftMatching).length < activeSlide.options.length
                        }
                        className="w-full py-3.5 rounded-xl bg-[#235C41] text-white font-bold text-sm hover:bg-[#102E24] disabled:opacity-50 cursor-pointer"
                      >
                        Confirmar associações
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* REVEAL */}
        {state.status === 'reveal' && activeSlide && (
          <div className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 space-y-5">
            {isAnswerCorrectOnReveal === true && (
              <div className="p-4 rounded-xl bg-[#235C41] text-white flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#C5E5A0] shrink-0" />
                <div>
                  <p className="font-display font-bold text-lg">Resposta correta</p>
                  <p className="text-xs text-[#C5E5A0]">Pontuação contabilizada no placar.</p>
                </div>
              </div>
            )}
            {isAnswerCorrectOnReveal === false && (
              <div className="p-4 rounded-xl bg-[#14251E] text-white flex items-center gap-3">
                <XCircle className="w-7 h-7 text-white/80 shrink-0" />
                <div>
                  <p className="font-display font-bold text-lg">Não foi desta vez</p>
                  <p className="text-xs text-white/75">
                    Confira a explicação abaixo para revisar o conceito.
                  </p>
                </div>
              </div>
            )}
            {isAnswerCorrectOnReveal === null && (
              <div className="p-4 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10 flex items-center gap-3">
                <Check className="w-6 h-6 text-[#235C41] shrink-0" />
                <p className="font-display font-bold text-base text-[#102E24]">
                  Resultados revelados pelo aplicador
                </p>
              </div>
            )}

            <h2 className="font-display text-lg font-bold text-[#102E24]">
              {activeSlide.title}
            </h2>

            {state.revealData?.explanation && (
              <div className="p-4 rounded-xl bg-[#F5F5EB] text-sm text-[#14251E]/85">
                <strong className="text-[#102E24]">Explicação: </strong>
                {state.revealData.explanation}
              </div>
            )}
          </div>
        )}

        {/* LEADERBOARD OR FINISHED */}
        {(state.status === 'leaderboard' || state.status === 'finished') && (
          <div className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-6 h-6 text-[#235C41]" />
                <h2 className="font-display text-2xl font-extrabold text-[#102E24]">
                  {state.status === 'finished' ? 'Atividade encerrada' : 'Classificação parcial'}
                </h2>
              </div>
            </div>

            {state.rankingEnabled && state.leaderboard.length > 0 ? (
              <div className="divide-y divide-[#14251E]/10 border-y border-[#14251E]/10">
                {state.leaderboard.slice(0, 10).map((entry) => (
                  <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono font-bold text-sm w-6 text-[#235C41]">
                        #{entry.rank}
                      </span>
                      <AvatarIllustration avatarId={entry.avatarId} size={36} />
                      <span className="font-semibold text-sm truncate">{entry.name}</span>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-sm text-[#102E24]">
                      {entry.score} pts
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#14251E]/75">
                Obrigado por participar desta atividade colaborativa no Bayom.
              </p>
            )}

            {state.status === 'finished' && (
              <Link
                to="/jogar"
                onClick={() => {
                  setSessionId(null);
                  setState(null);
                }}
                className="block w-full text-center py-3 rounded-xl bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24]"
              >
                Participar de outra atividade
              </Link>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
