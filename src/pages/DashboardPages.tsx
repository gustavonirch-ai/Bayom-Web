import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { useAuth } from '../contexts/AuthContext';
import { BAYOM_TEMPLATES } from '../data/templates';
import { apiRequest } from '../lib/api';
import type { Activity, PlanDefinition } from '../types/bayom';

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
      subtitle="Visão geral das suas atividades, sessões e limites do plano"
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
        {/* Utilization & Plan Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
            <p className="text-xs font-semibold text-[#14251E]/65">Atividades ativas</p>
            <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
              {activities.length}
              {limits ? ` / ${limits.maxActiveActivities}` : ''}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
            <p className="text-xs font-semibold text-[#14251E]/65">Sessões realizadas</p>
            <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
              {sessions.length}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
            <p className="text-xs font-semibold text-[#14251E]/65">Capacidade por sala</p>
            <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#235C41]">
              {limits ? `${limits.maxTeamsPerSession} equipes` : '—'}
            </p>
          </div>
        </div>

        {/* Quick Shortcuts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/app/atividades/nova"
            className="p-4 rounded-xl bg-[#102E24] text-white flex items-center gap-3 hover:bg-[#235C41] transition-colors"
          >
            <FilePlus2 className="w-5 h-5 text-[#C5E5A0] shrink-0" />
            <div>
              <p className="font-display font-bold text-sm">Nova atividade do zero</p>
              <p className="text-xs text-white/75">9 formatos e gerador por IA</p>
            </div>
          </Link>
          <Link
            to="/app/modelos"
            className="p-4 rounded-xl bg-white border border-[#14251E]/12 flex items-center gap-3 hover:border-[#235C41] transition-colors"
          >
            <BookOpen className="w-5 h-5 text-[#235C41] shrink-0" />
            <div>
              <p className="font-display font-bold text-sm text-[#102E24]">Modelos prontos</p>
              <p className="text-xs text-[#14251E]/70">Clonar e aplicar em minutos</p>
            </div>
          </Link>
          <Link
            to="/app/relatorios"
            className="p-4 rounded-xl bg-white border border-[#14251E]/12 flex items-center gap-3 hover:border-[#235C41] transition-colors"
          >
            <BarChart3 className="w-5 h-5 text-[#235C41] shrink-0" />
            <div>
              <p className="font-display font-bold text-sm text-[#102E24]">Relatórios e CSV</p>
              <p className="text-xs text-[#14251E]/70">Analise acertos por turma</p>
            </div>
          </Link>
        </div>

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
            <button
              type="button"
              onClick={() => setArchivedTab(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                !archivedTab ? 'bg-[#102E24] text-white' : 'text-[#14251E]/75'
              }`}
            >
              Ativas
            </button>
            <button
              type="button"
              onClick={() => setArchivedTab(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                archivedTab ? 'bg-[#102E24] text-white' : 'text-[#14251E]/75'
              }`}
            >
              Arquivadas
            </button>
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
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/60 p-4">
          <div className="w-full max-w-sm bg-white rounded-xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#102E24]">Confirmar exclusão</h3>
            <p className="text-sm text-[#14251E]/75">
              Deseja excluir permanentemente <strong>{confirmDelete.title}</strong>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2.5 rounded-lg border border-[#14251E]/20 text-sm font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 py-2.5 rounded-lg bg-red-700 text-white text-sm font-semibold"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export const TemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  const cloneTemplate = async (templateId: string) => {
    setError(null);
    try {
      const res = await apiRequest<{ activity: Activity }>(
        `/api/templates/${templateId}/clone`,
        { method: 'POST' },
      );
      navigate(`/app/atividades/${res.activity.id}/editor`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao usar modelo.');
    }
  };

  return (
    <DashboardLayout
      title="Modelos educacionais"
      subtitle="Roteiros originais prontos para adaptar às suas turmas"
    >
      <div className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {BAYOM_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white rounded-xl border border-[#14251E]/12 p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#235C41]">
                  {tpl.category} · {tpl.grade} · {tpl.slides.length} slides
                </p>
                <h2 className="font-display text-lg font-bold text-[#102E24]">{tpl.title}</h2>
                <p className="text-sm text-[#14251E]/75">{tpl.description}</p>
              </div>
              <button
                type="button"
                onClick={() => cloneTemplate(tpl.id)}
                className="w-full py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] cursor-pointer"
              >
                Usar este modelo
              </button>
            </div>
          ))}
        </div>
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
