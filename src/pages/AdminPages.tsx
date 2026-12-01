import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity as ActivityIcon,
  Building2,
  CheckCircle2,
  FileText,
  Palette,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { DashboardLayout } from '../components/DashboardLayout';
import { BAYOM_EASE, BAYOM_SNAPPY_SPRING } from '../components/MotionPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { BAYOM_AVATARS } from '../data/avatars';
import { apiRequest } from '../lib/api';

interface AdminOverview {
  counts: {
    users_count: number;
    schools_count: number;
    activities_count: number;
    sessions_count: number;
    active_sessions_count: number;
    moderation_count: number;
  };
  users: Array<{
    id: string;
    name: string;
    email: string;
    email_verified: number;
    role: string;
    plan: string;
    created_at: string;
  }>;
  schools: Array<{
    id: string;
    name: string;
    slug: string;
    plan: string;
    max_hosts: number;
    created_at: string;
  }>;
  plans: Array<{
    id: string;
    name: string;
    price_monthly_cents: number;
    max_active_activities: number;
    max_teams_per_session: number;
    max_questions_per_activity: number;
    ai_monthly_limit: number;
  }>;
  subscriptions: Array<{
    id: string;
    user_id: string;
    plan_id: string;
    status: string;
    created_at: string;
  }>;
  moderation: Array<{
    id: string;
    session_id: string | null;
    content_type: string;
    content_text: string;
    status: string;
    created_at: string;
  }>;
  auditLogs: Array<{
    id: string;
    actor_user_id: string | null;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }>;
  activities: Array<{
    id: string;
    title: string;
    owner_email: string;
    competition_mode: string;
    created_at: string;
  }>;
}

const ADMIN_TABS = [
  { to: '/admin', label: 'Visão geral', icon: ActivityIcon },
  { to: '/admin/usuarios', label: 'Usuários', icon: Users },
  { to: '/admin/escolas', label: 'Escolas', icon: Building2 },
  { to: '/admin/avatares', label: 'Avatares', icon: Palette },
  { to: '/admin/moderacao', label: 'Moderação', icon: ShieldAlert },
  { to: '/admin/auditoria', label: 'Auditoria', icon: FileText },
  { to: '/admin/configuracoes', label: 'Configurações', icon: Settings },
];

export const AdminPanelPage: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar painel administrativo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (user?.role !== 'admin') {
    return (
      <DashboardLayout title="Acesso restrito" subtitle="Área exclusiva para administradores">
        <div role="alert" className="bg-white rounded-xl border border-red-200 p-8 space-y-3">
          <h2 className="font-display text-xl font-bold text-red-900">
            Permissão administrativa necessária
          </h2>
          <p className="text-sm text-[#14251E]/80">
            Esta área é protegida no servidor apenas para contas com papel administrativo.
          </p>
          <Link
            to="/app/configuracoes"
            className="inline-block px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold"
          >
            Ir para configurações
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const updateUser = async (id: string, role: string, plan: string) => {
    setNotice(null);
    await apiRequest(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role, plan }),
    });
    setNotice('Permissões do usuário atualizadas.');
    await loadOverview();
  };

  const resolveModeration = async (id: string, status: 'resolvido' | 'arquivado') => {
    setNotice(null);
    await apiRequest(`/api/admin/moderation/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setNotice('Registro de moderação atualizado.');
    await loadOverview();
  };

  const tab = location.pathname;

  return (
    <DashboardLayout
      title="Administração do Bayom"
      subtitle="Governança, moderação e logs de auditoria"
    >
      <div className="space-y-6">
        <nav className="flex flex-wrap gap-1.5 bg-white p-2 rounded-xl border border-[#14251E]/12">
          {ADMIN_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active ? 'text-white' : 'text-[#14251E]/75 hover:bg-[#F5F5EB]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab-pill"
                    transition={BAYOM_SNAPPY_SPRING}
                    className="absolute inset-0 rounded-lg bg-[#102E24]"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3 rounded-lg bg-[#C5E5A0]/40 border border-[#235C41]/25 text-sm text-[#102E24]">
            {notice}
          </div>
        )}

        {loading || !data ? (
          <div className="bg-white rounded-xl border border-[#14251E]/12 p-8 text-sm text-[#14251E]/70">
            Carregando indicadores administrativos...
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: BAYOM_EASE }}
            >
            {tab === '/admin' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Usuários', val: data.counts.users_count },
                    { label: 'Escolas', val: data.counts.schools_count },
                    { label: 'Atividades', val: data.counts.activities_count },
                    { label: 'Sessões totais', val: data.counts.sessions_count },
                    { label: 'Salas ativas', val: data.counts.active_sessions_count },
                    { label: 'Moderação', val: data.counts.moderation_count },
                  ].map((kpi) => (
                    <div key={kpi.label} className="bg-white rounded-xl border border-[#14251E]/12 p-4">
                      <p className="text-xs text-[#14251E]/65">{kpi.label}</p>
                      <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-xl border border-[#14251E]/12 p-5 space-y-3">
                  <h2 className="font-display text-lg font-bold text-[#102E24]">
                    Atividades recentes na plataforma
                  </h2>
                  <div className="divide-y divide-[#14251E]/10">
                    {data.activities.slice(0, 12).map((act) => (
                      <div key={act.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-[#102E24]">{act.title}</p>
                          <p className="text-[#14251E]/65">{act.owner_email}</p>
                        </div>
                        <span className="font-mono text-[#235C41]">{act.competition_mode}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === '/admin/usuarios' && (
              <div className="bg-white rounded-xl border border-[#14251E]/12 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F5EB] font-semibold text-[#14251E]/75">
                    <tr>
                      <th className="px-4 py-3">Nome</th>
                      <th className="px-4 py-3">E-mail</th>
                      <th className="px-4 py-3">Papel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#14251E]/10">
                    {data.users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-semibold text-[#102E24]">{u.name}</td>
                        <td className="px-4 py-3 text-[#14251E]/75">{u.email}</td>
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            onChange={(e) => updateUser(u.id, e.target.value, u.plan)}
                            className="px-2 py-1 rounded border border-[#14251E]/20 bg-white"
                          >
                            <option value="aplicador">aplicador</option>
                            <option value="gestor">gestor</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === '/admin/escolas' && (
              <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
                {data.schools.length === 0 ? (
                  <p className="p-6 text-sm text-[#14251E]/70">Nenhuma instituição cadastrada ainda.</p>
                ) : (
                  data.schools.map((sc) => (
                    <div key={sc.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-bold text-[#102E24]">{sc.name}</p>
                        <p className="text-xs font-mono text-[#14251E]/65">
                          {sc.slug} · Limite {sc.max_hosts} aplicadores
                        </p>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#235C41]">Gratuito</span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === '/admin/avatares' && (
              <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-8 gap-3">
                {BAYOM_AVATARS.map((av) => (
                  <div
                    key={av.id}
                    className="bg-white rounded-xl border border-[#14251E]/12 p-3 flex flex-col items-center text-center"
                  >
                    <AvatarIllustration avatarId={av.id} size={52} />
                    <p className="mt-1.5 text-[11px] font-semibold text-[#102E24] line-clamp-1">
                      {av.name}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {tab === '/admin/moderacao' && (
              <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
                {data.moderation.length === 0 ? (
                  <p className="p-6 text-sm text-[#14251E]/70">
                    Nenhum incidente bloqueado pelo filtro escolar.
                  </p>
                ) : (
                  data.moderation.map((m) => (
                    <div key={m.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs">
                        <p className="font-semibold text-[#102E24]">
                          [{m.content_type}] {m.content_text}
                        </p>
                        <p className="text-[#14251E]/65">
                          Status: {m.status} · {new Date(m.created_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      {m.status !== 'resolvido' && (
                        <button
                          type="button"
                          onClick={() => resolveModeration(m.id, 'resolvido')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#235C41] text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Marcar resolvido
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === '/admin/auditoria' && (
              <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
                {data.auditLogs.map((log) => (
                  <div key={log.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#102E24]">{log.action}</span>{' '}
                      <span className="text-[#14251E]/70">
                        ({log.target_type}: {log.target_id})
                      </span>
                    </div>
                    <span className="font-mono text-[#14251E]/60">
                      {new Date(log.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {tab === '/admin/configuracoes' && (
              <div className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-3 text-sm text-[#14251E]/80">
                <h2 className="font-display text-lg font-bold text-[#102E24]">
                  Configurações operacionais
                </h2>
                <p>
                  Idioma padrão da plataforma: Português Brasileiro (<code>pt-BR</code>).
                </p>
                <p>
                  Moderação automática escolar ativa em apelidos, nuvens de palavras e respostas abertas.
                </p>
                <p>
                  Retenção de banco local em <code>data/bayom.db</code> com modo WAL e chaves estrangeiras ativadas.
                </p>
              </div>
            )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </DashboardLayout>
  );
};
