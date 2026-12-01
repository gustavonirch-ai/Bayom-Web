import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BAYOM_EASE,
  BAYOM_SNAPPY_SPRING,
  BAYOM_SPRING,
  MotionCard,
  MotionReveal,
  MotionStaggerGrid,
  MotionStaggerItem,
} from '../components/MotionPrimitives';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Home,
  Layers,
  ListOrdered,
  MessageSquare,
  Play,
  QrCode,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { BrandWordmark } from '../components/BrandMark';
import { PublicLayout } from '../components/PublicLayout';
import { AVATAR_POSES, BAYOM_AVATARS } from '../data/avatars';
import { useAuth } from '../contexts/AuthContext';
import { playCorrect, playWrong } from '../lib/sound';

import { CardArtwork } from '../components/CardArtwork';
import hdCardQuiz from '../assets/images/hd_card_quiz_multipla_1796142175181.jpg';
import hdCardPoll from '../assets/images/hd_card_enquete_1796142176106.jpg';
import hdCardInfoSlide from '../assets/images/hd_card_slide_info_1796142175150.jpg';
import hdCardTeamWork from '../assets/images/hd_card_colaboracao_1796142174373.jpg';
import hdCardPodium from '../assets/images/hd_card_ranking_podio_1796142176600.jpg';
import hdCardMatching from '../assets/images/hd_card_associacao_1796142175832.jpg';

const CARD_ART = {
  quiz: hdCardQuiz,
  trueFalse: '/assets/cards/verdadeiro_falso.jpg',
  poll: hdCardPoll,
  wordCloud: '/assets/cards/nuvem_palavras.jpg',
  openQuestion: '/assets/cards/pergunta_aberta.jpg',
  scale: '/assets/cards/escala_avaliacao.jpg',
  infoSlide: hdCardInfoSlide,
  ordering: '/assets/cards/ordenacao.jpg',
  matching: hdCardMatching,
  teamWork: hdCardTeamWork,
  podium: hdCardPodium,
};

const MOBILE_DECK_CARDS = [
  {
    id: 'quiz',
    label: 'Quiz ao vivo',
    meta: '32 equipes',
    score: '1.420',
    unit: 'pts acumulados',
    image: CARD_ART.quiz,
    bgColor: '#7FA37B',
  },
  {
    id: 'enquete',
    label: 'Enquete rápida',
    meta: '94% respostas',
    score: '752 840',
    unit: 'PIN da sala ativa',
    image: CARD_ART.poll,
    bgColor: '#7FA37B',
  },
  {
    id: 'equipe',
    label: 'Modo equipes',
    meta: '8 grupos',
    score: '12 / 15',
    unit: 'rodadas concluídas',
    image: CARD_ART.teamWork,
    bgColor: '#8CA874',
  },
];

const ACTIVITY_FORMATS = [
  {
    name: 'Quiz de múltipla escolha',
    category: 'Quiz',
    desc: 'De 2 a 6 alternativas, temporizador configurável, pontuação e explicação educativa.',
    icon: Target,
    image: CARD_ART.quiz,
  },
  {
    name: 'Verdadeiro ou falso',
    category: 'Quiz',
    desc: 'Decisão rápida com dois controles distintos e validação imediata após revelação.',
    icon: Check,
    image: CARD_ART.trueFalse,
  },
  {
    name: 'Enquete',
    category: 'Enquete',
    desc: 'Votações sem resposta certa para mapear opiniões da turma em gráficos dinâmicos.',
    icon: BarChart3,
    image: CARD_ART.poll,
  },
  {
    name: 'Nuvem de palavras',
    category: 'Nuvem',
    desc: 'Receba termos curtos dos estudantes com filtro automático de moderação escolar.',
    icon: MessageSquare,
    image: CARD_ART.wordCloud,
  },
  {
    name: 'Pergunta aberta',
    category: 'Nuvem',
    desc: 'Respostas textuais breves com curadoria e controle de exibição pelo aplicador.',
    icon: Layers,
    image: CARD_ART.openQuestion,
  },
  {
    name: 'Escala de avaliação',
    category: 'Escala',
    desc: 'Termômetro numérico configurável para check-ins de compreensão em sala.',
    icon: SlidersHorizontal,
    image: CARD_ART.scale,
  },
  {
    name: 'Slide informativo',
    category: 'Quiz',
    desc: 'Introduza conceitos, imagens autorizadas e instruções antes dos desafios.',
    icon: Smartphone,
    image: CARD_ART.infoSlide,
  },
  {
    name: 'Ordenação',
    category: 'Escala',
    desc: 'Organize eventos históricos, etapas científicas ou processos na ordem correta.',
    icon: ListOrdered,
    image: CARD_ART.ordering,
  },
  {
    name: 'Associação',
    category: 'Escala',
    desc: 'Conecte conceitos correspondentes em pares com validação no servidor.',
    icon: Users,
    image: CARD_ART.matching,
  },
];

const FAQS = [
  {
    q: 'Os estudantes precisam criar conta ou informar e-mail para participar?',
    a: 'Não. Os estudantes entram apenas com o PIN de 6 dígitos ou QR Code, escolhem um nome fictício para a equipe e selecionam um mascote ilustrado.',
  },
  {
    q: 'O professor consegue aplicar toda a atividade usando apenas o celular?',
    a: 'Sim. Todo o fluxo — criação, edição, abertura da sala, exibição de QR Code, controle de slides, pausas, revelação de respostas e relatórios — foi projetado para operar integralmente em celulares.',
  },
  {
    q: 'Como funciona o modo colaborativo sem competição?',
    a: 'Ao selecionar o modo colaborativo nas configurações da atividade, o Bayom desativa rankings, temporizadores de pressão e bônus de velocidade.',
  },
  {
    q: 'Os resultados ficam salvos para consulta depois da aula?',
    a: 'Sim. Cada sessão gera um histórico persistente com taxa de acertos por pergunta, desempenho por equipe, distribuição de respostas e exportação em CSV.',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [heroPin, setHeroPin] = useState('');
  const [activeDeckIdx, setActiveDeckIdx] = useState(1);
  const [mobileDockTab, setMobileDockTab] = useState<'inicio' | 'jogar' | 'podio' | 'grupos'>('inicio');
  const [mobileFormatFilter, setMobileFormatFilter] = useState<string>('Todos');
  const [mobileFormatQuery, setMobileFormatQuery] = useState('');

  const [demoTab, setDemoTab] = useState<'quiz' | 'enquete' | 'nuvem'>('quiz');
  const [demoSelected, setDemoSelected] = useState<string | null>(null);
  const [demoPollVotes, setDemoPollVotes] = useState<Record<string, number>>({
    a: 11,
    b: 7,
    c: 14,
  });
  const [demoWords, setDemoWords] = useState([
    { word: 'estratégia', count: 6 },
    { word: 'equipe', count: 5 },
    { word: 'descoberta', count: 4 },
    { word: 'geometria', count: 3 },
  ]);
  const [newDemoWord, setNewDemoWord] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showcaseFilter, setShowcaseFilter] = useState<string>('Todos');

  const activeDeckCard = MOBILE_DECK_CARDS[activeDeckIdx];
  const prevDeckCard = MOBILE_DECK_CARDS[(activeDeckIdx + 2) % 3];
  const nextDeckCard = MOBILE_DECK_CARDS[(activeDeckIdx + 1) % 3];

  const showcasedAvatars =
    showcaseFilter === 'Todos'
      ? [
          'av-51-dinossauro-1',
          'av-52-dinossauro-2',
          'av-53-dinossauro-3',
          'av-54-dinossauro-4',
          'av-56-pato-1',
          'av-02-raposa-2',
          'av-07-lobo-2',
          'av-28-panda-3',
          'av-38-coelho-3',
          'av-44-coruja-4',
        ]
          .map((id) => BAYOM_AVATARS.find((a) => a.id === id))
          .filter((a): a is NonNullable<typeof a> => Boolean(a))
      : BAYOM_AVATARS.filter(
          (a) => a.animal === showcaseFilter || a.theme === showcaseFilter,
        ).slice(0, 10);

  const filteredMobileFormats = ACTIVITY_FORMATS.filter((f) => {
    const matchCategory = mobileFormatFilter === 'Todos' || f.category === mobileFormatFilter;
    const q = mobileFormatQuery.trim().toLowerCase();
    const matchQuery = !q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q);
    return matchCategory && matchQuery;
  });

  const handleHeroPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = heroPin.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length === 6) {
      navigate(`/jogar/${cleaned}`);
    } else {
      navigate('/jogar');
    }
  };

  const handleAddDemoWord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDemoWord.trim().toLowerCase().slice(0, 20);
    if (!cleaned) return;
    setDemoWords((prev) => {
      const idx = prev.findIndex((item) => item.word === cleaned);
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? { ...item, count: item.count + 1 } : item));
      }
      return [{ word: cleaned, count: 2 }, ...prev.slice(0, 7)];
    });
    setNewDemoWord('');
  };

  return (
    <PublicLayout>
      {/* 1. SUNLIT MEADOW HERO WITH GLASSMORPHISM + MOBILE DECK */}
      <section className="pt-5 pb-14 sm:pt-7 sm:pb-20 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="relative rounded-[28px] overflow-hidden bayom-meadow-canvas border border-white/55 shadow-[0_28px_70px_-28px_rgba(16,46,36,0.28)] p-5 sm:p-8 lg:p-10 min-h-[560px] flex flex-col justify-between gap-8">
          {/* Organic canopy foliage & sunlit lawn silhouettes echoing reference 1 */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 700"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none opacity-60"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Sunlit dappled leaf shadows on bottom-right & top-right */}
            <g fill="#6E8B2B" opacity="0.55">
              <ellipse cx="1040" cy="40" rx="140" ry="60" />
              <ellipse cx="1140" cy="95" rx="90" ry="42" />
              <ellipse cx="960" cy="560" rx="220" ry="70" />
              <ellipse cx="780" cy="610" rx="190" ry="52" />
              <ellipse cx="620" cy="645" rx="145" ry="38" />
              <ellipse cx="1080" cy="470" rx="150" ry="55" />
              <ellipse cx="910" cy="500" rx="110" ry="35" />
              <ellipse cx="1120" cy="635" rx="180" ry="60" />
            </g>
            {/* Subtle top-down collaborative courtyard figures */}
            <g opacity="0.38">
              <ellipse cx="265" cy="185" rx="26" ry="8" fill="#5D7724" />
              <circle cx="255" cy="175" r="10" fill="#102E24" />
              <rect x="248" y="185" width="14" height="28" rx="6" fill="#FFFFFF" />
              <ellipse cx="640" cy="535" rx="44" ry="12" fill="#5D7724" />
              <circle cx="628" cy="518" r="11" fill="#14251E" />
              <rect x="620" y="529" width="16" height="32" rx="7" fill="#FDE047" />
              <circle cx="662" cy="524" r="10" fill="#14251E" />
              <rect x="653" y="534" width="16" height="28" rx="7" fill="#FFFFFF" />
              <ellipse cx="980" cy="300" rx="34" ry="11" fill="#5D7724" />
              <circle cx="972" cy="285" r="12" fill="#FACC15" />
              <rect x="965" y="297" width="15" height="30" rx="6" fill="#FFFFFF" />
            </g>
          </svg>

          {/* Editorial Floating Top Bar inside Meadow Canvas (Reference 1 style) */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: BAYOM_EASE }}
            className="relative z-10 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-4 sm:gap-7 text-xs sm:text-sm font-medium text-white/90">
              <BrandWordmark variant="light" height={22} />
              <button
                type="button"
                onClick={() => {
                  setActiveDeckIdx(0);
                  setDemoTab('quiz');
                }}
                className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                Quizzes
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDeckIdx(1);
                  setDemoTab('enquete');
                }}
                className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                Enquetes
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDeckIdx(2);
                  setDemoTab('nuvem');
                }}
                className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                Equipes
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <Link
                to="/jogar"
                className="px-4 py-2 rounded-full bg-white text-[#235C41] text-xs font-bold shadow-sm hover:bg-[#F5F5EB] transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0"
              >
                Sala ao vivo
              </Link>
              <form
                onSubmit={handleHeroPinSubmit}
                className="flex-1 sm:w-64 flex items-center bg-white/92 backdrop-blur-md rounded-full px-3.5 py-1.5 border border-white shadow-sm focus-within:ring-2 focus-within:ring-[#102E24]/30 transition-shadow"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={heroPin}
                  onChange={(e) => setHeroPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Entrar com PIN de 6 dígitos"
                  aria-label="Entrar com PIN de 6 dígitos"
                  className="w-full bg-transparent text-xs font-medium text-[#14251E] placeholder:text-[#14251E]/50 focus:outline-none tabular-nums"
                />
                <button
                  type="submit"
                  aria-label="Buscar sala pelo PIN"
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#235C41] hover:bg-[#EDF1EA] active:scale-90 transition-all shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </motion.div>

          {/* Center Split: Glassmorphism Value Card + Reference-2 Tactile Mobile Preview */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center my-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.04, ease: BAYOM_EASE }}
              className="lg:col-span-6 bayom-glass rounded-3xl p-6 sm:p-8 space-y-5"
            >
              <p className="text-xs font-semibold tracking-wide text-[#235C41]">
                Plataforma educativa em tempo real
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-[#102E24] text-balance">
                Aprender nunca foi tão interativo.
              </h1>
              <p className="text-sm sm:text-base text-[#14251E]/85 leading-relaxed">
                Transforme apresentações em dinâmicas ao vivo. Crie quizzes, enquetes e desafios em equipe com controle total direto pelo celular.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                {user ? (
                  <Link
                    to="/app"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#090D0B] text-white font-semibold text-sm hover:bg-[#19231E] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] whitespace-nowrap shadow-md"
                  >
                    Abrir painel
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/cadastro"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#090D0B] text-white font-semibold text-sm hover:bg-[#19231E] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] whitespace-nowrap shadow-md"
                  >
                    Começar gratuitamente
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/jogar"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/85 border border-[#090D0B]/15 text-[#090D0B] font-semibold text-sm hover:bg-white transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 text-[#235C41]" />
                  Participar de uma atividade
                </Link>
              </div>
              <p className="text-xs text-[#14251E]/70">
                Sem cadastro para estudantes · Operação completa pelo celular
              </p>
            </motion.div>

            {/* Reference 2 Inspired Interactive Phone Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.42, delay: 0.08, ease: BAYOM_EASE }}
              className="lg:col-span-6 flex justify-center"
            >
              <div className="w-full max-w-[340px] rounded-[38px] p-2.5 bg-[#090D0B] shadow-[0_32px_70px_-16px_rgba(0,0,0,0.62)] border border-white/25">
                <div className="bayom-mobile-sky rounded-[30px] p-4 flex flex-col justify-between min-h-[450px] text-white relative overflow-hidden">
                  {/* Top Floating Pill Header (Reference 2 style) */}
                  <div className="flex items-center justify-between gap-2 bg-white/95 backdrop-blur-md text-[#14251E] rounded-full px-2.5 py-1.5 shadow-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <AvatarIllustration avatarId="av-51-dinossauro-1" size={28} />
                      <div className="min-w-0 leading-tight">
                        <p className="text-[10px] text-[#14251E]/60">Sala ativa</p>
                        <p className="text-xs font-bold truncate">Turma 8º Ano B</p>
                      </div>
                    </div>
                    <Link
                      to="/jogar"
                      aria-label="Abrir entrada com QR Code"
                      className="w-7 h-7 rounded-full bg-[#EFF2EC] flex items-center justify-center text-[#235C41] hover:bg-[#C5E5A0] transition-colors shrink-0"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {/* Hero Tabular Metric */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeDeckCard.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.18, ease: BAYOM_EASE }}
                      className="text-center pt-3 pb-2"
                    >
                      <p className="text-[11px] font-medium text-white/85">{activeDeckCard.unit}</p>
                      <p className="font-display text-4xl font-extrabold tracking-tight tabular-nums leading-none mt-1">
                        {activeDeckCard.score}
                      </p>
                      <p className="text-[11px] font-semibold text-[#E8F8D0] mt-1">
                        {activeDeckCard.label} · {activeDeckCard.meta}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  {/* Fanned 3-Card Interactive Carousel (Reference 2) */}
                  <div className="relative h-44 flex items-center justify-center my-1">
                    <motion.button
                      key={`prev-${prevDeckCard.id}`}
                      type="button"
                      onClick={() => setActiveDeckIdx((activeDeckIdx + 2) % 3)}
                      aria-label={`Ver ${prevDeckCard.label}`}
                      initial={{ opacity: 0.7, scale: 0.94 }}
                      animate={{ opacity: 0.85, rotate: -12, x: -64, scale: 1 }}
                      whileHover={{ scale: 1.06, x: -70 }}
                      whileTap={{ scale: 0.97 }}
                      transition={BAYOM_SPRING}
                      className="w-28 h-36 rounded-2xl overflow-hidden border border-white/40 shadow-lg cursor-pointer relative"
                      style={{ backgroundColor: prevDeckCard.bgColor }}
                    >
                      <img
                        src={prevDeckCard.image}
                        alt={prevDeckCard.label}
                        className="w-full h-full object-cover object-center"
                        referrerPolicy="no-referrer"
                      />
                    </motion.button>

                    <AnimatePresence mode="popLayout">
                      <motion.div
                        key={activeDeckCard.id}
                        initial={{ opacity: 0, scale: 0.9, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: -6 }}
                        transition={BAYOM_SPRING}
                        className="w-36 h-44 rounded-3xl overflow-hidden border-2 border-white/80 shadow-2xl z-10 flex flex-col justify-end relative"
                        style={{ backgroundColor: activeDeckCard.bgColor }}
                      >
                        <img
                          src={activeDeckCard.image}
                          alt={activeDeckCard.label}
                          className="absolute inset-0 w-full h-full object-cover object-center"
                          referrerPolicy="no-referrer"
                        />
                        <div className="relative z-10 px-2.5 py-2 bg-[#102E24]/55 backdrop-blur-md border-t border-white/30 text-center">
                          <p className="text-xs font-bold text-white leading-tight">
                            {activeDeckCard.label}
                          </p>
                          <p className="text-[10px] text-[#C5E5A0]">{activeDeckCard.meta}</p>
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    <motion.button
                      key={`next-${nextDeckCard.id}`}
                      type="button"
                      onClick={() => setActiveDeckIdx((activeDeckIdx + 1) % 3)}
                      aria-label={`Ver ${nextDeckCard.label}`}
                      initial={{ opacity: 0.7, scale: 0.94 }}
                      animate={{ opacity: 0.85, rotate: 12, x: 64, scale: 1 }}
                      whileHover={{ scale: 1.06, x: 70 }}
                      whileTap={{ scale: 0.97 }}
                      transition={BAYOM_SPRING}
                      className="w-28 h-36 rounded-2xl overflow-hidden border border-white/40 shadow-lg cursor-pointer relative"
                      style={{ backgroundColor: nextDeckCard.bgColor }}
                    >
                      <img
                        src={nextDeckCard.image}
                        alt={nextDeckCard.label}
                        className="w-full h-full object-cover object-center"
                        referrerPolicy="no-referrer"
                      />
                    </motion.button>
                  </div>

                  {/* Pagination Dots + Primary Pill CTA */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex justify-center gap-1.5">
                      {MOBILE_DECK_CARDS.map((card, idx) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => setActiveDeckIdx(idx)}
                          aria-label={`Selecionar cartão ${card.label}`}
                          className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                            idx === activeDeckIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/70'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex justify-center">
                      <Link
                        to="/jogar"
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#090D0B] text-white text-xs font-bold shadow-md hover:bg-[#1A241F] active:scale-[0.97] transition-all border border-white/15"
                      >
                        Entrar na atividade
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* Floating Pill Bottom Navigation Dock (Reference 2) */}
                    <div className="bg-white/95 backdrop-blur-xl rounded-full px-3 py-1.5 grid grid-cols-4 gap-1 text-[#14251E] shadow-lg">
                      {[
                        { id: 'inicio', label: 'Início', icon: Home, idx: 0 },
                        { id: 'jogar', label: 'Jogar', icon: Play, idx: 1 },
                        { id: 'podio', label: 'Pódio', icon: Trophy, idx: 2 },
                        { id: 'grupos', label: 'Grupos', icon: Users, idx: 0 },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = mobileDockTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setMobileDockTab(tab.id as typeof mobileDockTab);
                              setActiveDeckIdx(tab.idx);
                            }}
                            className={`relative flex flex-col items-center py-1 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                              active ? 'text-[#235C41]' : 'text-[#14251E]/55 hover:text-[#14251E]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="hero-phone-dock"
                                transition={BAYOM_SNAPPY_SPRING}
                                className="absolute inset-0 rounded-full bg-[#C5E5A0]/55"
                              />
                            )}
                            <Icon className="w-3.5 h-3.5 relative z-10" />
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Editorial Corner Captions echoing Reference 1 */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 text-[11px] font-medium text-white/85 pt-2">
            <span>modo sala ao vivo · pin e qr code</span>
            <span>bayom. · ensino interativo</span>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE PRODUCT DEMONSTRATION IN OBSIDIAN BLACK GLASS */}
      <section
        id="produto"
        className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <MotionReveal className="bayom-obsidian-canvas text-white rounded-3xl p-6 sm:p-10 border border-white/12 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)] grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-[#C5E5A0]">01. Demonstração interativa</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
              Experimente a dinâmica antes mesmo de abrir uma sala
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              Alterne entre os modos ao lado para testar como o participante interage no celular enquanto o aplicador acompanha os resultados instantaneamente.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'quiz' as const, label: 'Quiz de múltipla escolha' },
                { id: 'enquete' as const, label: 'Enquete em tempo real' },
                { id: 'nuvem' as const, label: 'Nuvem de palavras' },
              ].map((tab) => {
                const active = demoTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setDemoTab(tab.id);
                      if (tab.id === 'quiz') setDemoSelected(null);
                    }}
                    className={`relative px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'text-[#090D0B]'
                        : 'bg-white/8 text-white/85 border border-white/15 hover:bg-white/14'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="demo-tab-pill"
                        transition={BAYOM_SNAPPY_SPRING}
                        className="absolute inset-0 rounded-full bg-[#C5E5A0]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bayom-glass-dark rounded-2xl p-5 sm:p-7">
            <div className="flex items-center justify-between pb-4 border-b border-white/12 text-xs text-white/65">
              <span>Exemplo interativo · PIN 752840</span>
              <span className="font-mono tabular-nums font-semibold text-[#C5E5A0]">00:24</span>
            </div>

            <AnimatePresence mode="wait">
              {demoTab === 'quiz' && (
                <motion.div
                  key="demo-quiz"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: BAYOM_EASE }}
                  className="pt-5 space-y-4"
                >
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    Qual bioma brasileiro cobre cerca de metade do território nacional e abriga a maior bacia hidrográfica do planeta?
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: 'a', label: 'Cerrado', correct: false },
                      { id: 'b', label: 'Amazônia', correct: true },
                      { id: 'c', label: 'Caatinga', correct: false },
                      { id: 'd', label: 'Pantanal', correct: false },
                    ].map((opt) => {
                      const chosen = demoSelected === opt.id;
                      const showResult = demoSelected !== null;
                      return (
                        <motion.button
                          key={opt.id}
                          type="button"
                          data-sound="answer"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ duration: 0.14 }}
                          onClick={() => {
                            setDemoSelected(opt.id);
                            if (opt.correct) {
                              playCorrect();
                            } else {
                              playWrong();
                            }
                          }}
                          className={`min-h-[52px] px-4 py-3 rounded-xl border text-left text-sm font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                            showResult && opt.correct
                              ? 'bg-[#235C41] text-white border-[#C5E5A0]/60'
                              : showResult && chosen && !opt.correct
                                ? 'bg-white/15 text-white border-white/30'
                                : 'bg-white/6 text-white border-white/12 hover:border-[#C5E5A0]/60 hover:bg-white/10'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {showResult && opt.correct && (
                            <span className="text-xs font-bold text-[#C5E5A0]">Correta</span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                  <AnimatePresence>
                    {demoSelected && (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: BAYOM_EASE }}
                        className="text-xs sm:text-sm text-white/85 bg-white/6 p-3.5 rounded-lg border border-white/12"
                      >
                        Explicação educativa: A Amazônia representa aproximadamente 49% do território brasileiro e concentra a bacia do rio Amazonas.
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}

              {demoTab === 'enquete' && (
                <motion.div
                  key="demo-enquete"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: BAYOM_EASE }}
                  className="pt-5 space-y-4"
                >
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    Qual formato de revisão sua turma prefere antes das avaliações?
                  </h3>
                  <div className="space-y-2.5">
                    {[
                      { id: 'a', label: 'Desafios curtos em dupla' },
                      { id: 'b', label: 'Quiz individual sem tempo limite' },
                      { id: 'c', label: 'Torneio entre equipes da sala' },
                    ].map((item) => {
                      const total = demoPollVotes.a + demoPollVotes.b + demoPollVotes.c;
                      const count = demoPollVotes[item.id];
                      const pct = Math.round((count / total) * 100);
                      return (
                        <motion.button
                          key={item.id}
                          type="button"
                          whileTap={{ scale: 0.99 }}
                          onClick={() =>
                            setDemoPollVotes((prev) => ({
                              ...prev,
                              [item.id]: prev[item.id] + 1,
                            }))
                          }
                          className="w-full text-left bg-white/6 rounded-xl border border-white/12 p-3.5 hover:border-[#C5E5A0]/50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-sm font-semibold text-white">
                            <span>{item.label}</span>
                            <span className="font-mono tabular-nums text-[#C5E5A0]">
                              {pct}% ({count})
                            </span>
                          </div>
                          <div className="mt-2 h-2 rounded-full bg-white/12 overflow-hidden">
                            <motion.div
                              className="h-full bg-[#C5E5A0] origin-left rounded-full"
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: pct / 100 }}
                              transition={{ duration: 0.35, ease: BAYOM_EASE }}
                            />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {demoTab === 'nuvem' && (
                <motion.div
                  key="demo-nuvem"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: BAYOM_EASE }}
                  className="pt-5 space-y-4"
                >
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    Escreva uma palavra que resume o trabalho em equipe de hoje:
                  </h3>
                  <form onSubmit={handleAddDemoWord} className="flex gap-2">
                    <input
                      type="text"
                      value={newDemoWord}
                      onChange={(e) => setNewDemoWord(e.target.value)}
                      placeholder="Digite uma palavra..."
                      maxLength={20}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/8 border border-white/15 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#C5E5A0]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-[#C5E5A0] text-[#090D0B] text-sm font-bold hover:bg-white active:scale-[0.97] transition-all cursor-pointer"
                    >
                      Enviar
                    </button>
                  </form>
                  <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 p-4 bg-white/5 rounded-xl border border-white/12">
                    <AnimatePresence>
                      {demoWords.map((w) => (
                        <motion.span
                          key={w.word}
                          layout
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={BAYOM_SPRING}
                          className="font-display font-bold text-[#C5E5A0]"
                          style={{ fontSize: `${Math.min(28, 13 + w.count * 2)}px` }}
                        >
                          {w.word}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MotionReveal>
      </section>

      {/* 3. THREE STEPS (DUCK EDITORIAL CARDS + GLASS BODY) */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <MotionReveal className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#235C41]">02. Como funciona</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
            Da preparação ao pódio em três etapas diretas
          </h2>
        </MotionReveal>

        <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Crie ou adapte um modelo',
              text: 'Monte slides interativos no celular ou computador, escolha modos competitivos ou colaborativos e revise cada explicação.',
              image: CARD_ART.infoSlide,
              imageAlt: 'Ilustração de educador apresentando slide informativo para turma ao ar livre',
              bgColor: '#7FA37B',
            },
            {
              step: '02',
              title: 'Abra a sala com PIN e QR Code',
              text: 'Os participantes apontam a câmera ou digitam o código de 6 dígitos na página de entrada, sem precisar criar conta.',
              image: CARD_ART.poll,
              imageAlt: 'Ilustração de estudantes participando de votação interativa com cartões coloridos',
              bgColor: '#7FA37B',
            },
            {
              step: '03',
              title: 'Conduza e analise os resultados',
              text: 'Controle o ritmo em tempo real, revele gabaritos no momento certo e exporte relatórios por turma e questão.',
              image: CARD_ART.matching,
              imageAlt: 'Ilustração de análise e associação de conceitos em painel educativo',
              bgColor: '#5B7C5E',
            },
          ].map((item) => (
            <MotionStaggerItem key={item.step}>
              <MotionCard className="bayom-glass rounded-3xl overflow-hidden flex flex-col h-full">
                <CardArtwork
                  src={item.image}
                  alt={item.imageAlt}
                  bgColor={item.bgColor}
                  className="aspect-[4/3] w-full border-b border-white/60"
                />
                <div className="p-6 space-y-2.5 flex-1">
                  <span className="font-mono text-sm font-bold text-[#235C41]">{item.step}.</span>
                  <h3 className="font-display text-lg font-bold text-[#102E24]">{item.title}</h3>
                  <p className="text-sm text-[#14251E]/80 leading-relaxed">{item.text}</p>
                </div>
              </MotionCard>
            </MotionStaggerItem>
          ))}
        </MotionStaggerGrid>
      </section>

      {/* 4. MOBILE-FIRST ACTIVITY BROWSER (OBSIDIAN BLACK STAGE + 9 FORMATS) */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <MotionReveal className="bayom-obsidian-canvas rounded-[32px] p-6 sm:p-10 text-white shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)] border border-white/12 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[#C5E5A0]">03. Experiência móvel completa</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                Nove dinâmicas pedagógicas com filtros táteis no mesmo aplicativo
              </h2>
            </div>

            <div className="w-full lg:w-80 flex items-center gap-2 rounded-full bg-white/8 backdrop-blur-md border border-white/16 px-4 py-2.5 focus-within:bg-white/12 transition-colors">
              <Search className="w-4 h-4 text-white/70 shrink-0" />
              <input
                type="text"
                value={mobileFormatQuery}
                onChange={(e) => setMobileFormatQuery(e.target.value)}
                placeholder="Buscar formato de atividade..."
                aria-label="Buscar formato de atividade"
                className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-white/55 focus:outline-none"
              />
            </div>
          </div>

          {/* Horizontal Frosted Glass Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['Todos', 'Quiz', 'Enquete', 'Nuvem', 'Escala'].map((cat) => {
              const active = mobileFormatFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMobileFormatFilter(cat)}
                  className={`relative px-4 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#090D0B]'
                      : 'bg-white/8 backdrop-blur-md text-white/85 border border-white/15 hover:bg-white/14'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-format-pill"
                      transition={BAYOM_SNAPPY_SPRING}
                      className="absolute inset-0 rounded-full bg-[#C5E5A0] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          {/* Featured Spotlight Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-[#060907] via-[#101814] to-[#1A2921] border border-white/15 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#C5E5A0]">Destaque para salas presenciais</p>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                Modo Equipe Multidispositivo + Gabarito Protegido
              </h3>
              <p className="text-xs sm:text-sm text-white/75">
                Cada grupo escolhe um mascote em estilo cartum e envia respostas sincronizadas em tempo real.
              </p>
            </div>
            <Link
              to="/cadastro"
              className="px-5 py-2.5 rounded-full bg-[#C5E5A0] text-[#090D0B] text-xs font-bold hover:bg-white active:scale-[0.97] transition-all whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Testar agora
            </Link>
          </div>

          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnimatePresence mode="popLayout">
              {filteredMobileFormats.map((fmt) => {
                const Icon = fmt.icon;
                return (
                  <motion.div
                    layout
                    key={fmt.name}
                    initial={{ opacity: 0, scale: 0.96, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.22, ease: BAYOM_EASE }}
                    className="bayom-glass-dark rounded-2xl overflow-hidden flex flex-col text-white"
                  >
                    <CardArtwork
                      src={fmt.image}
                      alt={`Ilustração da dinâmica ${fmt.name}`}
                      bgColor="#121815"
                      className="aspect-[4/3] w-full border-b border-white/12"
                    />
                    <div className="p-5 space-y-2 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-[#C5E5A0] shrink-0" />
                          <h3 className="font-display text-base font-bold text-white">{fmt.name}</h3>
                        </div>
                        <span className="text-[11px] text-[#C5E5A0]/90 font-medium">{fmt.category}</span>
                      </div>
                      <p className="text-sm text-white/75 leading-relaxed">{fmt.desc}</p>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </MotionReveal>
      </section>

      {/* 5. BENEFITS FOR TEACHERS & STUDENTS */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
        <MotionReveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <CardArtwork
            src={CARD_ART.infoSlide}
            alt="Educador conduzindo apresentação interativa para estudantes em atividade presencial"
            bgColor="#7FA37B"
            className="lg:col-span-6 rounded-3xl border border-white/70 aspect-[4/3] shadow-sm"
          />
          <div className="lg:col-span-6 bayom-glass rounded-3xl p-6 sm:p-8 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">04. Para professores</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Controle completo na palma da mão, com ou sem projetor
            </h2>
            <ul className="space-y-3 text-sm sm:text-base text-[#14251E]/85">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#235C41] mt-1 shrink-0" />
                <span>Pausa imediata, bloqueio de entradas e remoção de nomes inadequados em um toque.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#235C41] mt-1 shrink-0" />
                <span>Gabaritos protegidos no servidor até o momento autorizado de revelação.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#235C41] mt-1 shrink-0" />
                <span>Relatórios por questão identificando exatamente onde a turma teve maior dificuldade.</span>
              </li>
            </ul>
          </div>
        </MotionReveal>

        <MotionReveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 bayom-glass rounded-3xl p-6 sm:p-8 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">05. Para estudantes</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Participação acolhedora, acessível e focada em aprender em equipe
            </h2>
            <ul className="space-y-3 text-sm sm:text-base text-[#14251E]/85">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#235C41] mt-1 shrink-0" />
                <span>Entrada sem cadastro, sem solicitação de telefone, e-mail ou dados pessoais.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#235C41] mt-1 shrink-0" />
                <span>Modos individual, equipe no mesmo aparelho, equipe multidispositivo ou colaborativo sem ranking.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#235C41] mt-1 shrink-0" />
                <span>Reconhecimento imediato por ícones, textos claros e contraste acessível sem depender apenas de cores.</span>
              </li>
            </ul>
          </div>
          <CardArtwork
            src={CARD_ART.teamWork}
            alt="Estudantes colaborando em grupo em volta de mesa de trabalho"
            bgColor="#8CA874"
            className="lg:col-span-6 order-1 lg:order-2 rounded-3xl border border-white/70 aspect-[4/3] shadow-sm"
          />
        </MotionReveal>
      </section>

      {/* 6. AVATAR LIBRARY SHOWCASE (DARK OBSIDIAN CANVAS + DINOSAUR CARTOON STYLE) */}
      <section className="py-16 sm:py-20 bg-[#090D0B] text-[#F5F5EB] px-4 sm:px-6 lg:px-8 relative overflow-hidden border-y border-white/10">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#95B246]/18 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#235C41]/25 blur-3xl pointer-events-none"
        />
        <MotionReveal className="max-w-7xl mx-auto space-y-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[#C5E5A0]">06. Fotos e mascotes de grupos</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                60 ilustrações em estilo cartum para dar identidade a cada equipe
              </h2>
              <p className="text-sm text-[#F5F5EB]/75">
                Doze animais com variações de poses, expressões e temas especiais: Natal, Terror, Espacial, Esportivo, Escolar e Pop.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Todos', 'Dinossauro', 'Natal', 'Terror', 'Espacial', 'Pato'].map((sp) => {
                const active = showcaseFilter === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setShowcaseFilter(sp)}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'text-[#102E24]'
                        : 'bg-white/10 text-white border border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="avatar-showcase-pill"
                        transition={BAYOM_SNAPPY_SPRING}
                        className="absolute inset-0 rounded-full bg-[#C5E5A0]"
                      />
                    )}
                    <span className="relative z-10">{sp}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <motion.div layout className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
            <AnimatePresence mode="popLayout">
              {showcasedAvatars.map((av) => {
                const poseLabel = AVATAR_POSES.find((p) => p.id === av.pose)?.label || av.pose;
                return (
                  <motion.div
                    layout
                    key={av.id}
                    initial={{ opacity: 0, scale: 0.92, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    whileHover={{ y: -4, scale: 1.03 }}
                    transition={{ duration: 0.2, ease: BAYOM_EASE }}
                    className="bayom-glass-dark rounded-2xl p-4 flex flex-col items-center text-center"
                  >
                    <AvatarIllustration avatarId={av.id} size={82} />
                    <p className="mt-2.5 text-sm font-semibold text-white">{av.name}</p>
                    <p className="text-xs text-[#C5E5A0]/90">
                      {av.theme} · {poseLabel}
                    </p>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </MotionReveal>
      </section>

      {/* 7. LIVE RANKING & PODIUM */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <MotionReveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">07. Ranking e pódio ao vivo</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Competição saudável com leitura clara e zero exposição negativa
            </h2>
            <p className="text-sm sm:text-base text-[#14251E]/80 leading-relaxed">
              O ranking acompanha mudanças de posição a cada rodada e valoriza os três primeiros colocados no pódio final, sempre respeitando o modo escolhido pelo aplicador.
            </p>
            <div className="bayom-glass rounded-2xl divide-y divide-[#14251E]/10">
              {[
                { pos: 1, name: 'Equipe Dinossauro Clássico', av: 'av-51-dinossauro-1', score: 940, delta: '+2' },
                { pos: 2, name: 'Equipe Pato Estiloso', av: 'av-56-pato-1', score: 880, delta: '0' },
                { pos: 3, name: 'Equipe Lobo Capitão', av: 'av-06-lobo-1', score: 820, delta: '+1' },
              ].map((row, idx) => (
                <motion.div
                  key={row.pos}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.3, delay: idx * 0.06, ease: BAYOM_EASE }}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono tabular-nums font-bold text-sm w-5 text-[#235C41]">
                      #{row.pos}
                    </span>
                    <AvatarIllustration avatarId={row.av} size={36} />
                    <span className="text-sm font-semibold text-[#14251E] truncate">
                      {row.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-xs font-mono tabular-nums">
                    <span className="text-[#377653]">{row.delta} pos</span>
                    <span className="font-bold text-sm text-[#102E24]">{row.score} pts</span>
                  </div>
                </motion.div>
              ))}
            </div>
            <p className="text-xs text-[#14251E]/60">
              Exemplo ilustrativo de placar durante uma sessão de quiz.
            </p>
          </div>

          <CardArtwork
            src={CARD_ART.podium}
            alt="Estudantes celebrando no pódio de competição saudável ao ar livre"
            bgColor="#8CA874"
            className="lg:col-span-6 rounded-3xl border border-white/70 aspect-[4/3] shadow-sm"
          />
        </MotionReveal>
      </section>

      {/* 8. FAQ */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <MotionReveal className="mb-8">
          <p className="text-xs font-semibold text-[#235C41]">08. Perguntas frequentes</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#102E24]">
            Dúvidas comuns sobre uso escolar e privacidade
          </h2>
        </MotionReveal>

        <MotionReveal className="bayom-glass rounded-3xl px-6 sm:px-8 divide-y divide-[#14251E]/10">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left font-display text-base sm:text-lg font-bold text-[#102E24] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: BAYOM_EASE }}
                    >
                      <p className="mt-3 text-sm sm:text-base text-[#14251E]/80 leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </MotionReveal>
      </section>

      {/* 10. FINAL CTA (OBSIDIAN BLACK GLASS BANNER) */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <MotionReveal className="rounded-3xl bayom-obsidian-canvas border border-white/15 text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.65)]">
          <div className="max-w-2xl space-y-3 bayom-glass-dark rounded-2xl p-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5E5A0]">
              <ShieldCheck className="w-4 h-4" />
              Pronto para testar na próxima aula
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-balance text-white">
              Leve apresentações interativas e equipes conectadas para sua turma hoje.
            </h2>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <Link
              to="/cadastro"
              className="px-6 py-3.5 rounded-full bg-[#C5E5A0] text-[#090D0B] font-bold text-sm text-center hover:bg-white transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] whitespace-nowrap"
            >
              Começar gratuitamente
            </Link>
            <Link
              to="/jogar"
              className="px-6 py-3.5 rounded-full bg-white/10 border border-white/20 text-white font-semibold text-sm text-center hover:bg-white/18 transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] whitespace-nowrap"
            >
              Participar de uma atividade
            </Link>
          </div>
        </MotionReveal>
      </section>
    </PublicLayout>
  );
};
