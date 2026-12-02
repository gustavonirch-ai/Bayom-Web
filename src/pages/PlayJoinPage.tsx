import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { BAYOM_EASE, BAYOM_SNAPPY_SPRING, BAYOM_SPRING } from '../components/MotionPrimitives';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Clock,
  Lightbulb,
  PauseCircle,
  Shuffle,
  Trophy,
  Users,
  Wifi,
  XCircle,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { AvatarPickerModal } from '../components/AvatarPickerModal';
import { BrandMark } from '../components/BrandMark';
import { SoundToggleButton } from '../components/SoundControls';
import { WaitingRoundVideo, type WaitingVideoHandle } from '../components/WaitingRoundVideo';
import { BAYOM_AVATARS, canChooseExclusiveAvatars, getExclusiveAvatar } from '../data/avatars';
import { RoundLeaderboard } from '../components/RoundLeaderboard';
import { useSessionSocket } from '../hooks/useSessionSocket';
import { apiRequest } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { playCorrect, playWrong } from '../lib/sound';
import type { LiveSessionPublicState } from '../types/bayom';

const TEAM_NAME_IDEAS = [
  'Esquadrão Cometa',
  'Falcões do Saber',
  'Guardiões da Mata',
  'Mentes Curiosas',
  'Turma Relâmpago',
  'Lince Estratégico',
  'Tropa Estelar',
  'Feras da Lógica',
  'Navegadores do Sul',
  'Estrelas do Norte',
  'Pioneiros do Cerrado',
  'Brigada Solar',
  'Exploradores Ágeis',
  'Clube da Bússola',
  'Equipe Horizonte',
  'Dragões de Papel',
  'Alcateia Criativa',
  'Corujas Noturnas',
  'Raio Verde',
  'Núcleo Alfa',
  'Vento Leste',
  'Fênix Dourada',
  'Maré Brava',
  'Tribo Sabedoria',
];


export const PlayJoinPage: React.FC = () => {
  const { pin: paramPin } = useParams<{ pin?: string }>();
  const navigate = useNavigate();
  const {user} = useAuth();

  const [pinInput, setPinInput] = useState(paramPin || '');
  const [lookupInfo, setLookupInfo] = useState<{
    sessionId: string;
    pin: string;
    activityTitle: string;
    competitionMode: string;
    locked: boolean;
    usedAvatarIds?: string[];
    usedNicknames?: string[];
  } | null>(null);

  const [nickname, setNickname] = useState('');
  const [avatarId,setAvatarId]=useState('');
  const [avatarPickerOpen,setAvatarPickerOpen]=useState(false);
  const [customPhoto,setCustomPhoto]=useState<string|null>(null);
  const allowExclusive=canChooseExclusiveAvatars(user);
  const exclusiveAvatar=allowExclusive?getExclusiveAvatar(avatarId):undefined;
  useEffect(()=>{if(!allowExclusive)setAvatarId(prev=>getExclusiveAvatar(prev)?'':prev);},[allowExclusive]);
  const [specialToken,setSpecialToken]=useState('');
  const [specialLoading,setSpecialLoading]=useState(false);
  const unlockPhoto=async()=>{setSpecialLoading(true);setError(null);try{const result=await apiRequest<{accessToken:string}>('/api/avatar-access',{method:'POST',body:JSON.stringify({})});setSpecialToken(result.accessToken);}catch(err){setError(err instanceof Error?err.message:'Acesso indisponível.');}finally{setSpecialLoading(false);}};
  const choosePhoto=async(file?:File)=>{if(!file||!specialToken||!user?.canUploadCustomAvatar)return;setError(null);try{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw new Error('Selecione PNG, JPEG ou WebP de até 8 MB.');const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Não foi possível processar a imagem.');const side=Math.min(bitmap.width,bitmap.height);ctx.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,256,256);bitmap.close();const data=canvas.toDataURL('image/jpeg',0.78);if(data.length>180000)throw new Error('Imagem muito grande.');setCustomPhoto(data);setAvatarId('custom');}catch(err){setError(err instanceof Error?err.message:'Imagem inválida.');}};
  useEffect(()=>{if(!user?.canUploadCustomAvatar){setSpecialToken('');setCustomPhoto(null);setAvatarId(prev=>prev==='custom'?'':prev);}},[user?.id,user?.canUploadCustomAvatar]);
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [ideasSeed, setIdeasSeed] = useState(0);
  const [ideaPulse, setIdeaPulse] = useState(false);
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
  const lastRevealSoundKey = useRef<string | null>(null);
  const waitingVideo = useRef<WaitingVideoHandle>(null);
  const sendingAnswer = useRef(false);

  const { state, setState, connectionState, refresh } = useSessionSocket({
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
          usedAvatarIds?: string[];
          usedNicknames?: string[];
        }>(`/api/sessions/lookup/${paramPin}`);
        setLookupInfo(info);
        setAvatarId(''); setCustomPhoto(null);

        if (saved?.participantToken) {
          try {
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
          } catch {
            try {
              sessionStorage.removeItem(savedKey);
            } catch {
              // ignore
            }
          }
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
  const previewKey = `${user?.id || ''}:${sessionId || ''}:${activeSlide?.id || ''}:${state?.currentSlideIndex ?? -1}`;
  const canPreview = Boolean(user?.emailVerified && user.email.toLowerCase() === 'gustavonirch@gmail.com' &&
    state?.demoMode && state.status === 'question' && sessionId && participantToken && activeSlide && activeSlide.type !== 'info');
  const [preview, setPreview] = useState<{key:string;label?:string;error?:string;loading?:boolean}|null>(null);
  const visiblePreview = canPreview && preview?.key === previewKey ? preview : null;
  useEffect(() => { setPreview(null); }, [previewKey, canPreview]);
  const togglePreview = async () => {
    if (!canPreview || !sessionId || !participantToken || !activeSlide || visiblePreview?.loading) return;
    if (visiblePreview?.label) { setPreview(null); return; }
    const key=previewKey;
    setPreview({key,loading:true});
    try {
      const data=await apiRequest<{slideId:string;label:string}>(`/api/sessions/${sessionId}/preview-answer`,{
        method:'POST',body:JSON.stringify({slideId:activeSlide.id,participantToken}),
      });
      setPreview(old=>old?.key===key && data.slideId===activeSlide.id?{key,label:data.label}:old);
    } catch(err) {
      setPreview(old=>old?.key===key?{key,error:err instanceof Error?err.message:'Prévia indisponível.'}:old);
    }
  };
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

  const lookupPinAndOpen = async (rawPin: string) => {
    setError(null);
    const cleanPin = rawPin.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(cleanPin)) {
      setError('Digite o PIN numérico de 6 dígitos fornecido pelo aplicador.');
      return;
    }
    setPinInput(cleanPin);
    setLoading(true);
    try {
      const info = await apiRequest<{
        sessionId: string;
        pin: string;
        activityTitle: string;
        competitionMode: string;
        locked: boolean;
        usedAvatarIds?: string[];
        usedNicknames?: string[];
      }>(`/api/sessions/lookup/${cleanPin}`);
      setLookupInfo(info);
      setAvatarId(''); setCustomPhoto(null);
      navigate(`/jogar/${cleanPin}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN inválido.');
    } finally {
      setLoading(false);
    }
  };

  const handleLookupPin = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupPinAndOpen(pinInput);
  };

  const handleJoinSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInfo) return;
    if (!avatarId) {setError('Escolha uma foto na biblioteca.');return;}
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
          nickname: exclusiveAvatar?.name ?? nickname.trim(),
          avatarId,
          ...(customPhoto ? {customAvatarDataUrl:customPhoto,customAvatarAccessToken:specialToken}:{}),
          teamAction: exclusiveAvatar ? 'create' : teamAction,
          teamCode: !exclusiveAvatar && teamAction === 'join' ? teamCodeInput.trim().toUpperCase() : undefined,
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
    if (submittedAnswers[activeSlide.id] !== undefined || sendingAnswer.current) return;
    sendingAnswer.current=true;
    setError(null);
    // Preserve the user's tap as a playback gesture. The video remains hidden until the server accepts the answer.
    waitingVideo.current?.play();
    try {
      await apiRequest(`/api/sessions/${sessionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({
          participantToken,
          slideId: activeSlide.id,
          answer: answerValue,
        }),
      });
      setSubmittedAnswers((prev) => ({ ...prev, [activeSlide.id]: answerValue }));
      void refresh();
      window.setTimeout(() => {
        void refresh();
      }, 1900);
    } catch (err) {
      waitingVideo.current?.stop();
      setSubmittedAnswers((prev) => {
        const copy = { ...prev };
        delete copy[activeSlide.id];
        return copy;
      });
      setError(err instanceof Error ? err.message : 'Falha ao enviar resposta.');
    } finally {
      sendingAnswer.current=false;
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

  const hasAnsweredCurrent = activeSlide
    ? submittedAnswers[activeSlide.id] !== undefined
    : false;

  const isAnswerCorrectOnReveal = useMemo(() => {
    if (!state || !activeSlide || !state.revealData || !hasAnsweredCurrent) return null;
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
  }, [state, activeSlide, hasAnsweredCurrent, submittedAnswers]);

  useEffect(() => {
    if (!state || state.status !== 'reveal' || !activeSlide) return;
    if (isAnswerCorrectOnReveal === null) return;
    const key = `${activeSlide.id}-${state.currentSlideIndex}`;
    if (lastRevealSoundKey.current === key) return;
    lastRevealSoundKey.current = key;
    if (isAnswerCorrectOnReveal) {
      playCorrect();
    } else {
      playWrong();
    }
  }, [state, activeSlide, isAnswerCorrectOnReveal]);

  const suggestedNames = useMemo(() => {
    const taken = new Set((lookupInfo?.usedNicknames || []).map((n) => n.trim().toLowerCase()));
    const available = TEAM_NAME_IDEAS.filter((n) => !taken.has(n.toLowerCase()));
    const pool = available.length > 0 ? available : TEAM_NAME_IDEAS;
    const offset = (ideasSeed * 6) % pool.length;
    const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
    return rotated.slice(0, 6);
  }, [lookupInfo?.usedNicknames, ideasSeed]);

  // ========== NOT JOINED YET ==========
  if (!sessionId || !state) {
    return (
      <div className="min-h-screen bayom-meadow-canvas text-[#14251E] flex flex-col">
        <header className="px-4 sm:px-6 pt-3">
          <div className="max-w-3xl mx-auto px-4 h-14 rounded-full bayom-glass flex items-center justify-between">
            <Link to="/">
              <BrandMark variant="dark" size={24} />
            </Link>
            <div className="flex items-center gap-2.5">
              <SoundToggleButton variant="dark" />
              <Link to={user ? "/app" : "/"} className="text-xs font-semibold text-[#235C41] hover:underline">
                {user ? "Voltar ao painel" : "Voltar ao início"}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.28, ease: BAYOM_EASE }}
            className="w-full max-w-md bayom-glass rounded-3xl p-6 sm:p-8 space-y-6"
          >
            <AnimatePresence mode="wait">
              {!lookupInfo ? (
                <motion.form
                  key="pin-step"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: BAYOM_EASE }}
                  onSubmit={handleLookupPin}
                  className="space-y-5"
                >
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
                  className="w-full py-3.5 rounded-xl bg-[#090D0B] text-white font-bold text-base hover:bg-[#1A241F] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Buscando sala...' : 'Continuar'}
                </button>

                </motion.form>
              ) : (
                <motion.form
                  key="join-step"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: BAYOM_EASE }}
                  onSubmit={handleJoinSession}
                  className="space-y-5"
                >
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

                <div className="space-y-3 p-3.5 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10">
                  <div className="flex gap-4 items-center"><AvatarIllustration avatarId={avatarId} customDataUrl={customPhoto} size={64}/><div><p className="text-sm font-bold">{customPhoto?'Foto personalizada':exclusiveAvatar?.name||BAYOM_AVATARS.find(a=>a.id===avatarId)?.name||'Escolha a foto da equipe'}</p><button type="button" className="text-sm font-semibold text-[#235C41] underline" onClick={()=>setAvatarPickerOpen(true)}>Abrir biblioteca Bayom</button></div></div>
                  <AvatarPickerModal open={avatarPickerOpen} selectedId={avatarId} allowExclusive={allowExclusive} onClose={()=>setAvatarPickerOpen(false)} onSelect={id=>{const special=allowExclusive?getExclusiveAvatar(id):undefined;setAvatarId(id);setCustomPhoto(null);if(special){setNickname(special.name);setIdeasOpen(false);setTeamAction('create');}}}/>
                  {user?.canUploadCustomAvatar && (!specialToken ? <button type="button" disabled={specialLoading} className="text-xs font-semibold text-[#235C41] underline" onClick={unlockPhoto}>{specialLoading?'Validando…':'Ativar foto personalizada'}</button> : <label className="block text-sm font-semibold text-[#235C41]">Enviar imagem do dispositivo<input type="file" accept="image/png,image/jpeg,image/webp" className="block w-full mt-2 text-xs" onChange={e=>void choosePhoto(e.target.files?.[0])}/></label>)}
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="nickname-input" className="block text-sm font-semibold text-[#14251E]">
                      Nome fictício da equipe ou apelido
                    </label>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      disabled={!!exclusiveAvatar}
                      onClick={() => {
                        setIdeasOpen((prev) => !prev);
                        if (!ideasOpen) setIdeasSeed((s) => s + 1);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C5E5A0]/55 border border-[#235C41]/25 text-xs font-bold text-[#102E24] hover:bg-[#C5E5A0] transition-colors cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#235C41]" />
                      Sem ideias?
                    </motion.button>
                  </div>
                  <motion.div
                    animate={
                      ideaPulse
                        ? { scale: [1, 1.015, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.25, ease: BAYOM_EASE }}
                  >
                    <input
                      id="nickname-input"
                      type="text"
                      required
                      minLength={2}
                      maxLength={28}
                      value={exclusiveAvatar?.name ?? nickname}
                      readOnly={!!exclusiveAvatar}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="Ex.: Esquadrão Cometa"
                      className={`w-full px-3.5 py-3 rounded-xl border text-base transition-colors ${
                        ideaPulse
                          ? 'border-[#235C41] ring-2 ring-[#C5E5A0] bg-[#F5F5EB]/60'
                          : 'border-[#14251E]/20 bg-white'
                      }`}
                    />
                  </motion.div>

                  <AnimatePresence initial={false}>
                    {ideasOpen && !exclusiveAvatar && (
                      <motion.div
                        key="ideas-drawer"
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.2, ease: BAYOM_EASE }}
                        className="mt-2.5 p-3.5 rounded-xl bg-[#F5F5EB] border border-[#235C41]/20 space-y-2.5 overflow-hidden"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#235C41]">
                            Toque em uma sugestão para usar:
                          </span>
                          <button
                            type="button"
                            onClick={() => setIdeasSeed((s) => s + 1)}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#102E24] hover:text-[#235C41] cursor-pointer"
                          >
                            <motion.span
                              animate={{ rotate: ideasSeed * 180 }}
                              transition={BAYOM_SNAPPY_SPRING}
                              className="inline-flex"
                            >
                              <Shuffle className="w-3 h-3" />
                            </motion.span>
                            Outras ideias
                          </button>
                        </div>
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={ideasSeed}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            variants={{
                              hidden: {},
                              visible: {
                                transition: { staggerChildren: 0.035 },
                              },
                              exit: {
                                opacity: 0,
                                y: -4,
                                transition: { duration: 0.12, ease: BAYOM_EASE },
                              },
                            }}
                            className="flex flex-wrap gap-1.5"
                          >
                            {suggestedNames.map((idea) => (
                              <motion.button
                                key={idea}
                                type="button"
                                variants={{
                                  hidden: { opacity: 0, y: 8, scale: 0.92 },
                                  visible: {
                                    opacity: 1,
                                    y: 0,
                                    scale: 1,
                                    transition: BAYOM_SNAPPY_SPRING,
                                  },
                                }}
                                whileHover={{ y: -2, scale: 1.03 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => {
                                  setNickname(idea);
                                  setIdeasOpen(false);
                                  setIdeaPulse(true);
                                  window.setTimeout(() => setIdeaPulse(false), 550);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#14251E]/15 text-xs font-semibold text-[#102E24] hover:border-[#235C41] hover:bg-[#C5E5A0]/40 transition-colors cursor-pointer"
                              >
                                {idea}
                              </motion.button>
                            ))}
                          </motion.div>
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {lookupInfo.competitionMode === 'multidevice_team' && (
                  <div className="p-3.5 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10 space-y-3">
                    <p className="text-xs font-semibold text-[#102E24]">
                      Modo equipe multidispositivo
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-[#14251E]/12">
                      {(
                        [
                          { id: 'create', label: 'Criar nova equipe' },
                          { id: 'join', label: 'Entrar por código' },
                        ] as const
                      ).map((tab) => {
                        const active = teamAction === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTeamAction(tab.id)}
                            className={`relative py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                              active ? 'text-white' : 'text-[#14251E]/75 hover:text-[#102E24]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="join-team-tab"
                                transition={BAYOM_SNAPPY_SPRING}
                                className="absolute inset-0 rounded-lg bg-[#235C41]"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <AnimatePresence>
                      {teamAction === 'join' && (
                        <motion.input
                          key="team-code-field"
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16, ease: BAYOM_EASE }}
                          type="text"
                          value={teamCodeInput}
                          onChange={(e) => setTeamCodeInput(e.target.value.toUpperCase())}
                          placeholder="Código da equipe (ex.: A4F9)"
                          maxLength={8}
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#14251E]/20 font-mono text-sm uppercase"
                        />
                      )}
                    </AnimatePresence>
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
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </main>

      </div>
    );
  }

  // ========== CONNECTED TO LIVE SESSION ==========
  return (
    <div className="min-h-screen bayom-mobile-sky text-[#14251E] flex flex-col">
      {/* Compact Participant Floating Capsule Bar (Reference 2 style) */}
      <header className="px-3 sm:px-6 pt-3">
        <div className="max-w-2xl mx-auto px-3.5 py-2 rounded-full bg-white/92 backdrop-blur-xl border border-white shadow-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {me && <AvatarIllustration avatarId={me.avatarId} customDataUrl={me.customAvatarDataUrl} size={34} />}
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#102E24] truncate">
                {me?.nickname || nickname}
              </p>
              <p className="text-[11px] text-[#235C41] font-mono tabular-nums">
                PIN {state.pin}
                {myTeamCode ? ` · Equipe ${myTeamCode}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SoundToggleButton variant="dark" className="w-8 h-8" />
            <span className="inline-flex items-center gap-1 text-xs text-[#14251E]/75 font-medium">
              <Wifi className="w-3.5 h-3.5 text-[#235C41]" />
              {connectionState === 'connected' ? 'Ao vivo' : 'Reconectando'}
            </span>
            {state.rankingEnabled && (
              <div className="px-3 py-1 rounded-full bg-[#102E24] text-white font-mono tabular-nums text-xs sm:text-sm font-bold">
                {me?.score ?? 0} pts
              </div>
            )}
          </div>
        </div>
        {canPreview && (
          <div className="max-w-2xl mx-auto mt-2 flex flex-col items-end gap-2">
            <button type="button" aria-expanded={Boolean(visiblePreview?.label)} disabled={visiblePreview?.loading}
              onClick={()=>void togglePreview()}
              className="inline-flex items-center gap-2 rounded-full bg-white/95 text-[#102E24] px-4 py-2 text-xs sm:text-sm font-bold shadow-sm border border-white focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60">
              {visiblePreview?.label ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
              {visiblePreview?.loading ? 'Consultando…' : visiblePreview?.label ? 'Ocultar resposta' : 'Mostrar resposta'}
            </button>
            {(visiblePreview?.label || visiblePreview?.error) && (
              <div role="status" className="w-full rounded-xl bg-white/95 border border-white px-4 py-3 text-sm text-[#102E24] shadow-sm">
                <p className="text-xs font-semibold text-[#235C41] mb-1">Prévia privada · Modo teste</p>
                <p className="font-semibold">{visiblePreview.label || visiblePreview.error}</p>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col justify-center p-4 sm:p-6 max-w-2xl w-full mx-auto">
        {error && (
          <div role="alert" className="mb-4 p-3 rounded-xl bg-red-950 border border-red-400/50 text-sm text-red-100">
            {error}
          </div>
        )}

        <AnimatePresence mode="wait">
        {/* LOBBY */}
        {state.status === 'lobby' && (
          <motion.div
            key="session-lobby"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: BAYOM_EASE }}
            className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 text-center space-y-5"
          >
            <div className="inline-flex p-3 rounded-2xl bg-[#F5F5EB]">
              <AvatarIllustration avatarId={me?.avatarId || avatarId} customDataUrl={me?.customAvatarDataUrl || customPhoto} size={96} />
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

        {/* Countdown remains a normal transition, without video. */}
        {state.status === 'countdown' && (
          <motion.div
            key={`countdown-${state.sessionId}-${state.currentSlideIndex}`}
            initial={{opacity:0,scale:0.96}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:0.97}}
            className="bg-white text-[#14251E] rounded-2xl p-8 text-center space-y-2"
          >
            <p className="font-display text-xl font-bold text-[#102E24]">Próxima pergunta chegando</p>
            <p className="text-sm text-[#14251E]/70">Prepare-se para responder.</p>
          </motion.div>
        )}

        {/* PAUSED */}
        {state.status === 'paused' && (
          <motion.div
            key="session-paused"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={BAYOM_SPRING}
            className="bg-white text-[#14251E] rounded-2xl p-8 text-center space-y-3"
          >
            <PauseCircle className="w-10 h-10 text-[#235C41] mx-auto" />
            <h2 className="font-display text-2xl font-bold text-[#102E24]">Atividade pausada</h2>
            <p className="text-sm text-[#14251E]/75">
              O aplicador pausou o temporizador temporariamente.
            </p>
          </motion.div>
        )}

        {/* Preload during the question; display only after an accepted answer. */}
        {state.status === 'question' && activeSlide && activeSlide.type !== 'info' && (
          <WaitingRoundVideo
            ref={waitingVideo}
            key={`post-answer-${state.sessionId}-${activeSlide.id}`}
            roundKey={`post-answer-${state.sessionId}-${activeSlide.id}`}
            active={hasAnsweredCurrent}
          />
        )}
        {/* ACTIVE QUESTION */}
        {state.status === 'question' && activeSlide && (
          <motion.div
            key={`question-${activeSlide.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: BAYOM_EASE }}
            className="space-y-5"
          >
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

              {['poll','word_cloud','open_question','scale'].includes(activeSlide.type)&&<p className="text-xs font-semibold text-[#235C41]">Feedback privado para o aplicador · sem pontuação. Não informe dados pessoais.</p>}
              {activeSlide.type === 'info' ? (
                <p className="text-xs font-semibold text-[#235C41]">
                  Slide informativo · Aguarde o próximo passo do aplicador.
                </p>
              ) : hasAnsweredCurrent ? (
                <p className="text-sm font-semibold text-[#235C41]">Resposta enviada. Aguarde a próxima etapa.</p>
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
          </motion.div>
        )}

        {/* REVEAL */}
        {state.status === 'reveal' && activeSlide && (
          <motion.div
            key={`reveal-${activeSlide.id}`}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: BAYOM_EASE }}
            className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 space-y-5"
          >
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
            {state.rankingEnabled && state.leaderboard.length > 0 && <RoundLeaderboard entries={state.leaderboard} round={state.currentSlideIndex+1} mine={me?.teamId || participantId || undefined}/>}
          </motion.div>
        )}

        {/* LEADERBOARD OR FINISHED */}
        {(state.status === 'leaderboard' || state.status === 'finished') && (
          <motion.div
            key={`board-${state.status}-${state.currentSlideIndex}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: BAYOM_EASE }}
            className="bg-white text-[#14251E] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-6 h-6 text-[#235C41]" />
                <h2 className="font-display text-2xl font-extrabold text-[#102E24]">
                  {state.status === 'finished' ? 'Atividade encerrada' : 'Classificação parcial'}
                </h2>
              </div>
            </div>

            {state.rankingEnabled && state.leaderboard.length > 0 ? (
              <RoundLeaderboard entries={state.leaderboard} round={state.currentSlideIndex+1} mine={me?.teamId || participantId || undefined} final={state.status==='finished'}/>
            ) : (
              <p className="text-sm text-[#14251E]/75">
                Obrigado por participar desta atividade colaborativa no Bayom.
              </p>
            )}

            {state.status==='finished'&&state.feedbackDelivery&&state.feedbackDelivery!=='none'&&<div role="status" className="rounded-xl bg-[#F5F5EB] border border-[#235C41]/20 p-4 text-sm text-[#102E24]"><p className="font-bold">{state.feedbackDelivery==='sent'?'Relatório de feedback enviado ao aplicador.':'Feedback registrado para o aplicador.'}</p><p className="text-xs mt-1">{state.feedbackDelivery==='sent'?'As respostas de opinião não contam pontos.':'O envio por e-mail ainda não foi confirmado.'}</p></div>}
            {state.status === 'finished' && (
              <Link
                to="/jogar"
                onClick={() => {
                  try {
                    sessionStorage.removeItem(`bayom_session_${state.pin}`);
                  } catch {
                    // ignore
                  }
                  setSubmittedAnswers({});
                  setLookupInfo(null);
                  setSessionId(null);
                  setParticipantId(null);
                  setParticipantToken(null);
                  setState(null);
                }}
                className="block w-full text-center py-3 rounded-xl bg-[#090D0B] text-white font-semibold text-sm hover:bg-[#1A241F] transition-colors"
              >
                Participar de outra atividade
              </Link>
            )}
          </motion.div>
        )}
        </AnimatePresence>
      </main>
    </div>
  );
};
