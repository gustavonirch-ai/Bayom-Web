import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  BarChart3,
  BookOpen,
  Copy,
  FilePlus2,
  FolderKanban,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { CardArtwork } from '../components/CardArtwork';
import {
  BAYOM_EASE,
  BAYOM_SNAPPY_SPRING,
  MotionCard,
  MotionStaggerGrid,
  MotionStaggerItem,
} from '../components/MotionPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { BAYOM_TEMPLATES } from '../data/templates';
import { apiRequest } from '../lib/api';
import type { Activity, PlanDefinition } from '../types/bayom';
import hdCardQuiz from '../assets/images/hd_card_quiz_multipla_1796142175181.jpg';
import hdCardMatching from '../assets/images/hd_card_associacao_1796142175832.jpg';

interface SessionRow {
  id: string;
  pin: string;
  activityId: string;
  activityTitle: string;
  status: string;
  participantsCount: number;
  startedAt: string;
  finishedAt: string | null;
}

export const DashboardHomePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [limits, setLimits] = useState<PlanDefinition | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ activities: Activity[]; limits: PlanDefinition }>('/api/activities'),
      apiRequest<{ sessions: SessionRow[] }>('/api/sessions'),
    ])
      .then(([actRes, sesRes]) => {
        setActivities(actRes.activities);
        setLimits(actRes.limits);
        setSessions(sesRes.sessions);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleStartSession = async (activityId: string) => {
    const res = await apiRequest<{ sessionId: string }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ activityId }),
    });
    navigate(`/app/apresentar/${res.sessionId}`);
  };

  return (
    <DashboardLayout
      title={`Olá, ${user?.name?.split(' ')[0] || 'Educador'}`}
      subtitle="Visão geral das suas atividades e sessões ao vivo"
      actions={
        <Link
          to="/app/atividades/nova"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs sm:text-sm font-semibold hover:bg-[#102E24] whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" />
          Criar atividade
        </Link>
      }
    >
      <div className="space-y-8">
        {/* Utilization Strip */}
        <MotionStaggerGrid className="grid grid-cols-1 sm:grid-cols-3 gap-4" stagger={0.05}>
          <MotionStaggerItem>
            <MotionCard className="bg-white rounded-xl border border-[#14251E]/12 p-5 h-full">
              <p className="text-xs font-semibold text-[#14251E]/65">Atividades criadas</p>
              <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {activities.length}
              </p>
            </MotionCard>
          </MotionStaggerItem>
          <MotionStaggerItem>
            <MotionCard className="bg-white rounded-xl border border-[#14251E]/12 p-5 h-full">
              <p className="text-xs font-semibold text-[#14251E]/65">Sessões realizadas</p>
              <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {sessions.length}
              </p>
            </MotionCard>
          </MotionStaggerItem>
          <MotionStaggerItem>
            <MotionCard className="bg-white rounded-xl border border-[#14251E]/12 p-5 h-full">
              <p className="text-xs font-semibold text-[#14251E]/65">Recursos básicos</p>
              <p className="mt-2 font-display text-2xl font-bold text-[#235C41]">
                {limits ? '100% gratuito' : '100% gratuito'}
              </p>
            </MotionCard>
          </MotionStaggerItem>
        </MotionStaggerGrid>

        {/* Quick Shortcuts */}
        <MotionStaggerGrid className="grid grid-cols-1 sm:grid-cols-3 gap-4" stagger={0.05}>
          <MotionStaggerItem>
            <Link
              to="/app/atividades/nova"
              className="p-4 rounded-xl bg-[#102E24] text-white flex items-center gap-3 hover:bg-[#235C41] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              <FilePlus2 className="w-5 h-5 text-[#C5E5A0] shrink-0" />
              <div>
                <p className="font-display font-bold text-sm">Nova atividade do zero</p>
                <p className="text-xs text-white/75">9 formatos e gerador por IA</p>
              </div>
            </Link>
          </MotionStaggerItem>
          <MotionStaggerItem>
            <Link
              to="/app/modelos"
              className="p-4 rounded-xl bg-white border border-[#14251E]/12 flex items-center gap-3 hover:border-[#235C41] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              <BookOpen className="w-5 h-5 text-[#235C41] shrink-0" />
              <div>
                <p className="font-display font-bold text-sm text-[#102E24]">Modelos prontos</p>
                <p className="text-xs text-[#14251E]/70">Clonar e aplicar em minutos</p>
              </div>
            </Link>
          </MotionStaggerItem>
          <MotionStaggerItem>
            <Link
              to="/app/relatorios"
              className="p-4 rounded-xl bg-white border border-[#14251E]/12 flex items-center gap-3 hover:border-[#235C41] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0"
            >
              <BarChart3 className="w-5 h-5 text-[#235C41] shrink-0" />
              <div>
                <p className="font-display font-bold text-sm text-[#102E24]">Relatórios e CSV</p>
                <p className="text-xs text-[#14251E]/70">Analise acertos por turma</p>
              </div>
            </Link>
          </MotionStaggerItem>
        </MotionStaggerGrid>

        {/* Recent Activities */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#102E24]">
              Atividades recentes
            </h2>
            <Link to="/app/atividades" className="text-xs font-semibold text-[#235C41] hover:underline">
              Ver todas
            </Link>
          </div>

          {loading ? (
            <div className="h-28 rounded-xl bg-white/70 border border-[#14251E]/10 animate-pulse" />
          ) : activities.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-8 text-center space-y-3">
              <FolderKanban className="w-8 h-8 text-[#235C41] mx-auto" />
              <h3 className="font-display text-base font-bold text-[#102E24]">
                Você ainda não criou nenhuma atividade
              </h3>
              <p className="text-sm text-[#14251E]/70 max-w-md mx-auto">
                Comece criando seu primeiro quiz interativo ou clone um dos modelos educacionais disponíveis.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <Link
                  to="/app/atividades/nova"
                  className="px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold"
                >
                  Criar atividade
                </Link>
                <Link
                  to="/app/modelos"
                  className="px-4 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold"
                >
                  Explorar modelos
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
              {activities.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/app/atividades/${act.id}/editor`}
                      className="font-display font-bold text-base text-[#102E24] hover:text-[#235C41] truncate block"
                    >
                      {act.title}
                    </Link>
                    <p className="text-xs text-[#14251E]/65">
                      {act.slidesCount || 0} slides · Modo {act.competitionMode} · Atualizada em{' '}
                      {new Date(act.updatedAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/app/atividades/${act.id}/editor`}
                      className="px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold hover:bg-[#F5F5EB]"
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleStartSession(act.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold hover:bg-[#102E24] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Aplicar ao vivo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Sessions */}
        {sessions.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#102E24]">Sessões recentes</h2>
            <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
              {sessions.slice(0, 5).map((ses) => (
                <div key={ses.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-[#102E24]">{ses.activityTitle}</p>
                    <p className="text-xs text-[#14251E]/65 font-mono tabular-nums">
                      PIN {ses.pin} · {ses.participantsCount} participantes · {ses.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {ses.status !== 'finished' && (
                      <Link
                        to={`/app/apresentar/${ses.id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#235C41] text-white text-xs font-semibold"
                      >
                        Retomar sala
                      </Link>
                    )}
                    <Link
                      to={`/app/relatorios/${ses.id}`}
                      className="px-3 py-1.5 rounded-lg border border-[#14251E]/20 text-xs font-semibold"
                    >
                      Relatório
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
};

export const ActivitiesListPage: React.FC = () => {
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [search, setSearch] = useState('');
  const [archivedTab, setArchivedTab] = useState(false);
  const [sort, setSort] = useState<'recent' | 'title'>('recent');
  const [confirmDelete, setConfirmDelete] = useState<Activity | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({
      q: search,
      archived: archivedTab ? '1' : '0',
      sort,
    });
    const res = await apiRequest<{ activities: Activity[] }>(`/api/activities?${qs.toString()}`);
    setActivities(res.activities);
  }, [search, archivedTab, sort]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDuplicate = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/api/activities/${id}/duplicate`, { method: 'POST' });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao duplicar.');
    }
  };

  const handleArchive = async (act: Activity) => {
    await apiRequest(`/api/activities/${act.id}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ archived: !act.archived }),
    });
    load();
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await apiRequest(`/api/activities/${confirmDelete.id}`, { method: 'DELETE' });
    setConfirmDelete(null);
    load();
  };

  const handlePresent = async (activityId: string) => {
    setError(null);
    try {
      const res = await apiRequest<{ sessionId: string }>('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({ activityId }),
      });
      navigate(`/app/apresentar/${res.sessionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível abrir a sala.');
    }
  };

  return (
    <DashboardLayout
      title="Minhas atividades"
      subtitle="Gerencie, duplique, arquive e inicie sessões ao vivo"
      actions={
        <Link
          to="/app/atividades/nova"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs sm:text-sm font-semibold"
        >
          <FilePlus2 className="w-4 h-4" />
          Nova atividade
        </Link>
      }
    >
      <div className="space-y-5">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-[#14251E]/15">
            {(
              [
                { archived: false, label: 'Ativas' },
                { archived: true, label: 'Arquivadas' },
              ] as const
            ).map((t) => {
              const active = archivedTab === t.archived;
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setArchivedTab(t.archived)}
                  className={`relative px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    active ? 'text-white' : 'text-[#14251E]/75 hover:text-[#102E24]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activities-tab-pill"
                      transition={BAYOM_SNAPPY_SPRING}
                      className="absolute inset-0 rounded-md bg-[#102E24]"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2.5 flex-1 sm:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#14251E]/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por título..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#14251E]/15 text-sm"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'recent' | 'title')}
              aria-label="Ordenar atividades"
              className="px-3 py-2 rounded-lg bg-white border border-[#14251E]/15 text-sm"
            >
              <option value="recent">Mais recentes</option>
              <option value="title">Ordem alfabética</option>
            </select>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={archivedTab ? 'archived' : 'active'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: BAYOM_EASE }}
          >
            {activities.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#14251E]/12 p-8 text-center">
                <p className="text-sm text-[#14251E]/75">Nenhuma atividade encontrada nesta visualização.</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
            {activities.map((act) => (
              <div
                key={act.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <Link
                    to={`/app/atividades/${act.id}/editor`}
                    className="font-display font-bold text-base text-[#102E24] hover:text-[#235C41]"
                  >
                    {act.title}
                  </Link>
                  <p className="text-xs text-[#14251E]/65">
                    {act.slidesCount || 0} slides · {act.competitionMode} · Tema {act.theme}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/app/atividades/${act.id}/editor`}
                    className="px-3 py-1.5 rounded-lg border border-[#14251E]/20 text-xs font-semibold hover:bg-[#F5F5EB]"
                  >
                    Editar
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(act.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#14251E]/20 text-xs font-semibold hover:bg-[#F5F5EB] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchive(act)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#14251E]/20 text-xs font-semibold hover:bg-[#F5F5EB] cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    {act.archived ? 'Restaurar' : 'Arquivar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(act)}
                    className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label="Excluir atividade"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {!act.archived && (
                    <button
                      type="button"
                      onClick={() => handlePresent(act.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#235C41] text-white text-xs font-semibold hover:bg-[#102E24] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Apresentar
                    </button>
                  )}
                </div>
              </div>
            ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/60 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18, ease: BAYOM_EASE }}
              className="w-full max-w-sm bg-white rounded-xl p-6 space-y-4 shadow-xl"
            >
              <h3 className="font-display text-lg font-bold text-[#102E24]">Confirmar exclusão</h3>
              <p className="text-sm text-[#14251E]/75">
                Deseja excluir permanentemente <strong>{confirmDelete.title}</strong>? Esta ação não pode ser desfeita.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 py-2.5 rounded-lg border border-[#14251E]/20 text-sm font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex-1 py-2.5 rounded-lg bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Excluir
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

export const TemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canPreview = user?.emailVerified && user?.email?.toLowerCase() === 'gustavonirch@gmail.com' && user?.canAccessPanel;
  const [showAnswers, setShowAnswers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roundCounts, setRoundCounts] = useState<Record<string, number>>({});
  const params=new URLSearchParams(window.location.search);
  const sharedToken=params.get('compartilhado');
  const featuredId=params.get('modelo');
  const [shared,setShared]=useState<{title:string;description:string;rounds:number}|null>(null);
  const [sharedBusy,setSharedBusy]=useState(false);
  const [shareLink,setShareLink]=useState('');
  useEffect(()=>{let active=true;setShared(null);if(sharedToken)apiRequest<{title:string;description:string;rounds:number}>(`/api/shared-models/${encodeURIComponent(sharedToken)}`).then(x=>{if(active)setShared(x)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[sharedToken]);
  const importShared=async()=>{if(!sharedToken||sharedBusy)return;setSharedBusy(true);try{const res=await apiRequest<{activity:Activity}>(`/api/shared-models/${encodeURIComponent(sharedToken)}`,{method:'POST',body:'{}'});navigate(`/app/atividades/${res.activity.id}/editor`);}catch(e){setError(e instanceof Error?e.message:'Não foi possível importar.');}finally{setSharedBusy(false);}};
  const copyModelLink=async(id:string)=>{const link=`${window.location.origin}/app/modelos?modelo=${encodeURIComponent(id)}`;setShareLink(link);try{await navigator.clipboard.writeText(link)}catch{}};
  const [shuffleKeys, setShuffleKeys] = useState<Record<string, number>>({});

  const cloneTemplate = async (templateId: string, defaultLength: number) => {
    setError(null);
    const count = roundCounts[templateId] || defaultLength;
    try {
      const template = BAYOM_TEMPLATES.find((item) => item.id === templateId);
      if (!template) throw new Error('Modelo não encontrado.');
      const slides = [...template.slides];
      if (shuffleKeys[templateId]) {
        for (let i = slides.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [slides[i], slides[j]] = [slides[j], slides[i]];
        }
      }
      const res = await apiRequest<{ activity: Activity }>('/api/activities', {
        method: 'POST',
        body: JSON.stringify({
          title: template.title, description: template.description,
          theme: template.theme, competitionMode: template.competitionMode,
          speedBonusEnabled: false, rankingEnabled: true,
          slides: slides.slice(0, Math.min(count, 20)).map((slide, orderIndex) => ({ ...slide, orderIndex })),
        }),
      });
      navigate(`/app/atividades/${res.activity.id}/editor`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao usar modelo.');
    }
  };

  return (
    <DashboardLayout
      title="Modelos educacionais"
      subtitle="Roteiros originais prontos para adaptar às suas turmas"
      actions={canPreview ? <button type="button" onClick={() => setShowAnswers(v => !v)} className="rounded-lg bg-[#235C41] px-3 py-2 text-xs font-semibold text-white" aria-pressed={showAnswers}>{showAnswers ? "Ocultar respostas" : "Mostrar respostas"}</button> : undefined}
    >
      <div className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        {shared&&<section className="bg-white rounded-2xl border p-5 space-y-3"><p className="text-xs font-semibold text-[#235C41]">Modelo compartilhado</p><h2 className="font-bold text-lg">{shared.title}</h2><p>{shared.description} · {shared.rounds} rodadas</p><button type="button" disabled={sharedBusy} onClick={()=>void importShared()} className="bg-[#235C41] text-white rounded-lg px-4 py-2 font-semibold">{sharedBusy?'Importando…':'Importar cópia para minhas atividades'}</button></section>}
        {shareLink&&<div className="bg-white border rounded-xl p-3"><label className="text-xs font-semibold">Link para compartilhar</label><input readOnly value={shareLink} onFocus={e=>e.target.select()} className="w-full p-2 text-xs border rounded"/></div>}
        <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...BAYOM_TEMPLATES].sort((a,b)=>Number(b.id===featuredId)-Number(a.id===featuredId)).map((tpl) => {
            const templateCoverMap: Record<string, { src: string; alt: string; bg: string }> = {
              'tpl-educacao-fisica-esportes': {
                src: hdCardQuiz,
                alt: 'Ilustração temática de esportes e educação física',
                bg: '#235C41',
              },
              'tpl-biomas-brasil': {
                src: hdCardMatching,
                alt: 'Ilustração de associação entre folha, água e sol para o modelo de biomas brasileiros',
                bg: '#5B7C5E',
              },
              'tpl-geometria-plana': {
                src: hdCardQuiz,
                alt: 'Ilustração de quadro com alternativas visuais para desafios em sala',
                bg: '#7FA37B',
              },
              'tpl-checkin-colaborativo': {
                src: '/assets/cards/nuvem_palavras.jpg',
                alt: 'Ilustração de painel colaborativo com nuvem de palavras e cartões da turma',
                bg: '#5B7C5E',
              },
              'tpl-sistema-solar': {
                src: '/assets/cards/ordenacao.jpg',
                alt: 'Ilustração de ordenação em sequência lógica de etapas educativas',
                bg: '#8CA874',
              },
            };
            const cover = templateCoverMap[tpl.id] || {src:hdCardQuiz,alt:'Ilustração de atividade educativa',bg:'#235C41'};
            const currentCount = roundCounts[tpl.id] || tpl.slides.length;
            return (
              <MotionStaggerItem key={tpl.id}>
                <MotionCard className="bayom-glass rounded-3xl overflow-hidden flex flex-col justify-between h-full">
                  {cover && (
                    <CardArtwork
                      src={cover.src}
                      alt={cover.alt}
                      bgColor={cover.bg}
                      className="aspect-[4/3] w-full border-b border-white/60"
                    />
                  )}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#235C41]">
                        {tpl.category} · {tpl.grade} · {tpl.slides.length} rodadas disponíveis
                      </p>
                      <h2 className="font-display text-lg font-bold text-[#102E24]">{tpl.title}</h2>
                      <p className="text-sm text-[#14251E]/80">{tpl.description}</p>
                      {canPreview && showAnswers && <div className="max-h-72 overflow-y-auto rounded-xl bg-[#F5F5EB] p-3 text-xs space-y-2"><p className="font-bold text-[#235C41]">Gabarito do modelo · preparação do aplicador</p>{tpl.slides.map((slide,index)=><div key={index} className="border-b border-[#14251E]/10 pb-2"><p className="font-semibold">{index+1}. {slide.title}</p><p>{slide.correctAnswer == null ? "Enquete — sem resposta correta" : slide.options.find(o=>o.id===slide.correctAnswer)?.text || "Consultar configuração da rodada"}</p></div>)}</div>}
                    </div>

                    <div className="p-3.5 rounded-xl bg-white border border-[#14251E]/10 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#102E24]">
                        <span>Quantidade de rodadas:</span>
                        <select
                          value={currentCount}
                          onChange={(e) =>
                            setRoundCounts((prev) => ({
                              ...prev,
                              [tpl.id]: Number(e.target.value),
                            }))
                          }
                          aria-label="Quantidade de rodadas para o modelo"
                          className="px-2.5 py-1 rounded-lg border border-[#14251E]/20 bg-[#F5F5EB] font-mono text-xs font-bold text-[#235C41]"
                        >
                          {Array.from({ length: tpl.slides.length }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'rodada' : 'rodadas'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setShuffleKeys((prev) => ({
                            ...prev,
                            [tpl.id]: (prev[tpl.id] || 0) + 1,
                          }))
                        }
                        className="w-full py-1.5 rounded-lg border border-[#235C41]/30 text-xs font-semibold text-[#235C41] hover:bg-[#C5E5A0]/20 transition-colors cursor-pointer"
                      >
                        Sortear novas perguntas aleatórias
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => cloneTemplate(tpl.id, tpl.slides.length)}
                      className="w-full py-3 rounded-xl bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] active:scale-[0.98] transition-all cursor-pointer shadow-md"
                    >
                      Usar este modelo ({currentCount} rodadas)
                    </button>
                    <button type="button" onClick={()=>void copyModelLink(tpl.id)} className="w-full py-2 rounded-lg border border-[#235C41]/30 text-sm font-semibold text-[#235C41]"><Copy className="inline w-4 h-4 mr-1"/>Compartilhar link</button>
                  </div>
                </MotionCard>
              </MotionStaggerItem>
            );
          })}
        </MotionStaggerGrid>
      </div>
    </DashboardLayout>
  );
};

export const SessionsListPage: React.FC = () => {
  const [sessions, setSessions] = useState<SessionRow[]>([]);

  useEffect(() => {
    apiRequest<{ sessions: SessionRow[] }>('/api/sessions').then((r) => setSessions(r.sessions));
  }, []);

  return (
    <DashboardLayout
      title="Sessões ao vivo"
      subtitle="Acompanhe salas abertas e histórico de aplicações"
    >
      {sessions.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#14251E]/12 p-8 text-center">
          <p className="text-sm text-[#14251E]/75">
            Nenhuma sessão iniciada até o momento. Abra uma atividade para gerar um PIN e QR Code.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
          {sessions.map((s) => (
            <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold text-base text-[#102E24]">{s.activityTitle}</p>
                <p className="text-xs font-mono text-[#14251E]/70 tabular-nums">
                  PIN {s.pin} · {s.participantsCount} equipes · Status: {s.status} ·{' '}
                  {new Date(s.startedAt).toLocaleString('pt-BR')}
                </p>
              </div>
              <div className="flex gap-2">
                {s.status === 'finished' && <Link to={`/app/apresentar/${s.id}`} className="px-3.5 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold">Feedback</Link>}
                {s.status !== 'finished' && (
                  <Link
                    to={`/app/apresentar/${s.id}`}
                    className="px-3.5 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold"
                  >
                    Controlar sala
                  </Link>
                )}
                <Link
                  to={`/app/relatorios/${s.id}`}
                  className="px-3.5 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold"
                >
                  Relatório
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
