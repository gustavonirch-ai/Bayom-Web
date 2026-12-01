import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  Layers,
  ListOrdered,
  MessageSquare,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { PublicLayout } from '../components/PublicLayout';
import { AVATAR_ANIMALS, BAYOM_AVATARS } from '../data/avatars';
import { BAYOM_PLANS } from '../data/plans';

const HERO_IMG = '/src/assets/images/hero_bayom_courtyard_1796134564940.jpg';
const CLASSROOM_IMG = '/src/assets/images/showcase_classroom_live_1796134565816.jpg';
const MOBILE_HOST_IMG = '/src/assets/images/showcase_mobile_host_1796134566459.jpg';
const PODIUM_IMG = '/images/cards/ranking.webp';

const ACTIVITY_FORMATS = [
  {
    name: 'Quiz de múltipla escolha',
    cover: '/images/cards/quiz.webp',
    desc: 'De 2 a 6 alternativas, temporizador configurável, pontuação e explicação educativa.',
    icon: Target,
  },
  {
    name: 'Verdadeiro ou falso',
    desc: 'Decisão rápida com dois controles distintos e validação imediata após revelação.',
    icon: Check,
  },
  {
    name: 'Enquete',
    desc: 'Votações sem resposta certa para mapear opiniões da turma em gráficos dinâmicos.',
    icon: BarChart3,
  },
  {
    name: 'Nuvem de palavras',
    desc: 'Receba termos curtos dos estudantes com filtro automático de moderação escolar.',
    icon: MessageSquare,
  },
  {
    name: 'Pergunta aberta',
    cover: '/images/cards/respostas.webp',
    desc: 'Respostas textuais breves com curadoria e controle de exibição pelo aplicador.',
    icon: Layers,
  },
  {
    name: 'Escala de avaliação',
    desc: 'Termômetro numérico configurável para check-ins de compreensão em sala.',
    icon: SlidersHorizontal,
  },
  {
    name: 'Slide informativo',
    cover: '/images/cards/anuncio.webp',
    desc: 'Introduza conceitos, imagens autorizadas e instruções antes dos desafios.',
    icon: Smartphone,
  },
  {
    name: 'Ordenação',
    desc: 'Organize eventos históricos, etapas científicas ou processos na ordem correta.',
    icon: ListOrdered,
  },
  {
    name: 'Associação',
    desc: 'Conecte conceitos correspondentes em pares com validação no servidor.',
    icon: Users,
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
  const [showcaseAnimal, setShowcaseAnimal] = useState<string>('Todos');

  const showcasedAvatars = BAYOM_AVATARS.filter((a) =>
    showcaseAnimal === 'Todos' ? true : a.animal === showcaseAnimal,
  ).slice(0, 10);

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
      {/* 1. HERO SECTION */}
      <section className="pt-10 pb-16 sm:pt-14 sm:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs font-semibold tracking-wide text-[#235C41]">
              Plataforma educativa em tempo real · bayom.site
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.06] text-[#102E24] text-balance">
              Aprender nunca foi tão interativo.
            </h1>
            <p className="text-base sm:text-lg text-[#14251E]/80 leading-relaxed max-w-xl">
              Transforme qualquer apresentação em uma experiência ao vivo. Crie desafios, conecte equipes e descubra uma nova maneira de aprender juntos.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                to="/cadastro"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#235C41] text-white font-semibold text-sm sm:text-base hover:bg-[#102E24] transition-colors whitespace-nowrap"
              >
                Começar gratuitamente
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/jogar"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-white border border-[#14251E]/20 text-[#14251E] font-semibold text-sm sm:text-base hover:border-[#235C41] transition-colors whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 text-[#235C41]" />
                Participar de uma atividade
              </Link>
            </div>
            <p className="text-xs text-[#14251E]/65">
              Sem necessidade de conta para estudantes · Operação completa pelo celular
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-2xl overflow-hidden border border-[#14251E]/15 bg-[#102E24] aspect-[16/9]">
              <img
                src={HERO_IMG}
                alt="Ilustração editorial de uma quadra poliesportiva escolar observada de perspectiva elevada com estudantes colaborando"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. INTERACTIVE PRODUCT DEMONSTRATION */}
      <section
        id="produto"
        className="py-16 sm:py-20 bg-white border-y border-[#14251E]/10 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">01. Demonstração interativa</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Experimente a dinâmica antes mesmo de abrir uma sala
            </h2>
            <p className="text-sm sm:text-base text-[#14251E]/75 leading-relaxed">
              Alterne entre os modos ao lado para testar como o participante interage no celular enquanto o aplicador acompanha os resultados instantaneamente.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setDemoTab('quiz');
                  setDemoSelected(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  demoTab === 'quiz'
                    ? 'bg-[#102E24] text-white'
                    : 'bg-[#F5F5EB] text-[#14251E] hover:bg-[#C5E5A0]/40'
                }`}
              >
                Quiz de múltipla escolha
              </button>
              <button
                type="button"
                onClick={() => setDemoTab('enquete')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  demoTab === 'enquete'
                    ? 'bg-[#102E24] text-white'
                    : 'bg-[#F5F5EB] text-[#14251E] hover:bg-[#C5E5A0]/40'
                }`}
              >
                Enquete em tempo real
              </button>
              <button
                type="button"
                onClick={() => setDemoTab('nuvem')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  demoTab === 'nuvem'
                    ? 'bg-[#102E24] text-white'
                    : 'bg-[#F5F5EB] text-[#14251E] hover:bg-[#C5E5A0]/40'
                }`}
              >
                Nuvem de palavras
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#F5F5EB] rounded-2xl border border-[#14251E]/15 p-5 sm:p-7">
            <div className="flex items-center justify-between pb-4 border-b border-[#14251E]/10 text-xs text-[#14251E]/70">
              <span>Exemplo interativo · PIN 482910</span>
              <span className="font-mono tabular-nums font-semibold text-[#235C41]">
                00:24
              </span>
            </div>

            {demoTab === 'quiz' && (
              <div className="pt-5 space-y-4">
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#102E24]">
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
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDemoSelected(opt.id)}
                        className={`min-h-[52px] px-4 py-3 rounded-xl border text-left text-sm font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                          showResult && opt.correct
                            ? 'bg-[#235C41] text-white border-[#102E24]'
                            : showResult && chosen && !opt.correct
                              ? 'bg-[#14251E] text-white border-[#14251E]'
                              : 'bg-white text-[#14251E] border-[#14251E]/15 hover:border-[#235C41]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {showResult && opt.correct && (
                          <span className="text-xs font-bold text-[#C5E5A0]">Correta</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {demoSelected && (
                  <p className="text-xs sm:text-sm text-[#14251E]/80 bg-white p-3.5 rounded-lg border border-[#14251E]/10">
                    Explicação educativa: A Amazônia representa aproximadamente 49% do território brasileiro e concentra a bacia do rio Amazonas.
                  </p>
                )}
              </div>
            )}

            {demoTab === 'enquete' && (
              <div className="pt-5 space-y-4">
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#102E24]">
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
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setDemoPollVotes((prev) => ({
                            ...prev,
                            [item.id]: prev[item.id] + 1,
                          }))
                        }
                        className="w-full text-left bg-white rounded-xl border border-[#14251E]/15 p-3.5 hover:border-[#235C41] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-[#14251E]">
                          <span>{item.label}</span>
                          <span className="font-mono tabular-nums text-[#235C41]">
                            {pct}% ({count})
                          </span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-[#F5F5EB] overflow-hidden">
                          <div
                            className="h-full bg-[#235C41] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {demoTab === 'nuvem' && (
              <div className="pt-5 space-y-4">
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#102E24]">
                  Escreva uma palavra que resume o trabalho em equipe de hoje:
                </h3>
                <form onSubmit={handleAddDemoWord} className="flex gap-2">
                  <input
                    type="text"
                    value={newDemoWord}
                    onChange={(e) => setNewDemoWord(e.target.value)}
                    placeholder="Digite uma palavra..."
                    maxLength={20}
                    className="flex-1 px-3.5 py-2.5 rounded-lg bg-white border border-[#14251E]/20 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] cursor-pointer"
                  >
                    Enviar
                  </button>
                </form>
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 p-4 bg-white rounded-xl border border-[#14251E]/10">
                  {demoWords.map((w) => (
                    <span
                      key={w.word}
                      className="font-display font-bold text-[#102E24]"
                      style={{ fontSize: `${Math.min(28, 13 + w.count * 2)}px` }}
                    >
                      {w.word}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. THREE STEPS */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-[#235C41]">02. Como funciona</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
            Da preparação ao pódio em três etapas diretas
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Crie ou adapte um modelo',
              text: 'Monte slides interativos no celular ou computador, escolha modos competitivos ou colaborativos e revise cada explicação.',
            },
            {
              step: '02',
              title: 'Abra a sala com PIN e QR Code',
              text: 'Os participantes apontam a câmera ou digitam os 6 dígitos em bayom.site/jogar sem precisar criar conta.',
            },
            {
              step: '03',
              title: 'Conduza e analise os resultados',
              text: 'Controle o ritmo em tempo real, revele gabaritos no momento certo e exporte relatórios por turma e questão.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-3"
            >
              <span className="font-mono text-sm font-bold text-[#235C41]">{item.step}.</span>
              <h3 className="font-display text-lg font-bold text-[#102E24]">{item.title}</h3>
              <p className="text-sm text-[#14251E]/75 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ACTIVITY FORMATS */}
      <section className="py-16 sm:py-20 bg-white border-y border-[#14251E]/10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#235C41]">03. Formatos de atividades</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Nove dinâmicas pedagógicas integradas no mesmo editor
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ACTIVITY_FORMATS.map((fmt) => {
              const Icon = fmt.icon;
              return (
                <div
                  key={fmt.name}
                  className="p-5 rounded-xl bg-[#F5F5EB]/60 border border-[#14251E]/10 space-y-2"
                >
                  {fmt.cover && <img src={fmt.cover} alt="" loading="lazy" className="w-full aspect-[3/1] object-cover rounded-lg" />}
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 text-[#235C41] shrink-0" />
                    <h3 className="font-display text-base font-bold text-[#102E24]">{fmt.name}</h3>
                  </div>
                  <p className="text-sm text-[#14251E]/75 leading-relaxed">{fmt.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. BENEFITS FOR TEACHERS & STUDENTS */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#14251E]/15 bg-[#102E24] aspect-[4/3]">
            <img
              src={MOBILE_HOST_IMG}
              alt="Educador controlando apresentação interativa pelo celular diante da turma"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">04. Para professores</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Controle completo na palma da mão, com ou sem projetor
            </h2>
            <ul className="space-y-3 text-sm sm:text-base text-[#14251E]/80">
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
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">05. Para estudantes</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Participação acolhedora, acessível e focada em aprender em equipe
            </h2>
            <ul className="space-y-3 text-sm sm:text-base text-[#14251E]/80">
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
          <div className="lg:col-span-6 order-1 lg:order-2 rounded-2xl overflow-hidden border border-[#14251E]/15 bg-[#102E24] aspect-[4/3]">
            <img
              src={CLASSROOM_IMG}
              alt="Estudantes colaborando em equipe com tablets e professores acompanhando a atividade"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>

      {/* 6. AVATAR LIBRARY SHOWCASE */}
      <section className="py-16 sm:py-20 bg-[#102E24] text-[#F5F5EB] px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-[#C5E5A0]">06. Biblioteca de mascotes</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                50 ilustrações originais para dar identidade a cada equipe
              </h2>
              <p className="text-sm text-[#F5F5EB]/75">
                Escolha entre doze animais nos temas Clássicos, Natal, Terror, Esportes e Aventura.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['Todos', ...AVATAR_ANIMALS].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setShowcaseAnimal(sp)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    showcaseAnimal === sp
                      ? 'bg-[#C5E5A0] text-[#102E24]'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
            {showcasedAvatars.map((av) => (
              <div
                key={av.id}
                className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col items-center text-center"
              >
                <AvatarIllustration avatarId={av.id} size={76} />
                <p className="mt-2.5 text-sm font-semibold text-white">{av.name}</p>
                <p className="text-xs text-[#C5E5A0]/90">
                  {av.style} · {av.theme}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. LIVE RANKING & PODIUM */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-[#235C41]">07. Ranking e pódio ao vivo</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102E24] text-balance">
              Competição saudável com leitura clara e zero exposição negativa
            </h2>
            <p className="text-sm sm:text-base text-[#14251E]/80 leading-relaxed">
              O ranking acompanha mudanças de posição a cada rodada e valoriza os três primeiros colocados no pódio final, sempre respeitando o modo escolhido pelo aplicador.
            </p>
            <div className="bg-white rounded-xl border border-[#14251E]/15 divide-y divide-[#14251E]/10">
              {[
                { pos: 1, name: 'Equipe Coruja Oráculo', av: 'classicos-coruja', score: 940, delta: '+2' },
                { pos: 2, name: 'Equipe Raposa Armadora', av: 'classicos-raposa', score: 880, delta: '0' },
                { pos: 3, name: 'Equipe Tigre Capitão', av: 'esportes-tigre', score: 820, delta: '+1' },
              ].map((row) => (
                <div key={row.pos} className="px-4 py-3 flex items-center justify-between gap-3">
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
                </div>
              ))}
            </div>
            <p className="text-xs text-[#14251E]/60">
              Exemplo ilustrativo de placar durante uma sessão de quiz.
            </p>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#14251E]/15 bg-[#102E24] aspect-[3/1]">
            <img
              src={PODIUM_IMG}
              alt="Competidor colocando seu robô no pódio"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>

      {/* 8. PLANS COMPARISON */}
      <section className="py-16 sm:py-20 bg-white border-y border-[#14251E]/10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#235C41]">08. Planos transparentes</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#102E24]">
              Comece gratuitamente e escale conforme sua escola precisar
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {BAYOM_PLANS.map((plan) => {
              const highlight = plan.id === 'pro';
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between border ${
                    highlight
                      ? 'bg-[#102E24] text-white border-[#102E24]'
                      : 'bg-[#F5F5EB]/50 text-[#14251E] border-[#14251E]/15'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        highlight ? 'text-[#C5E5A0]' : 'text-[#235C41]'
                      }`}
                    >
                      {plan.audience}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold">{plan.name}</h3>
                    <p className="mt-4 font-display text-3xl font-extrabold tabular-nums">
                      {plan.priceLabel}
                    </p>

                    <ul className="mt-6 space-y-2.5 text-sm">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              highlight ? 'text-[#C5E5A0]' : 'text-[#235C41]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to="/cadastro"
                    className={`mt-8 w-full text-center py-3 rounded-lg text-sm font-semibold transition-colors ${
                      highlight
                        ? 'bg-[#C5E5A0] text-[#102E24] hover:bg-white'
                        : 'bg-[#235C41] text-white hover:bg-[#102E24]'
                    }`}
                  >
                    Começar com {plan.name}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#235C41]">09. Perguntas frequentes</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#102E24]">
            Dúvidas comuns sobre uso escolar e privacidade
          </h2>
        </div>

        <div className="divide-y divide-[#14251E]/12 border-y border-[#14251E]/12">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-4">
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
                {isOpen && (
                  <p className="mt-3 text-sm sm:text-base text-[#14251E]/80 leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-2xl bg-[#235C41] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5E5A0]">
              <ShieldCheck className="w-4 h-4" />
              Pronto para testar na próxima aula
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-balance">
              Leve apresentações interativas e equipes conectadas para sua turma hoje.
            </h2>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <Link
              to="/cadastro"
              className="px-6 py-3.5 rounded-lg bg-[#C5E5A0] text-[#102E24] font-bold text-sm text-center hover:bg-white transition-colors whitespace-nowrap"
            >
              Começar gratuitamente
            </Link>
            <Link
              to="/jogar"
              className="px-6 py-3.5 rounded-lg border border-white/30 text-white font-semibold text-sm text-center hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Participar de uma atividade
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
