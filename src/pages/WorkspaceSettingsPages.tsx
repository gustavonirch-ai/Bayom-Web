import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  KeyRound,
  MailCheck,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { DashboardLayout } from '../components/DashboardLayout';
import { BAYOM_EASE, BAYOM_SPRING } from '../components/MotionPrimitives';
import { useAuth } from '../contexts/AuthContext';
import {
  AVATAR_ANIMALS,
  AVATAR_CATEGORIES,
  AVATAR_POSES,
  AVATAR_STYLES,
  AVATAR_THEMES,
  BAYOM_AVATARS,
  type AnimalSpecies,
  type AvatarCategory,
  type AvatarPose,
  type AvatarStyle,
  type AvatarTheme,
  type BayomAvatar,
} from '../data/avatars';
import { apiRequest } from '../lib/api';
import type { Organization, UserProfile } from '../types/bayom';

export const LibraryPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [animal, setAnimal] = useState<AnimalSpecies | 'Todos'>('Todos');
  const [style, setStyle] = useState<AvatarStyle | 'Todos'>('Todos');
  const [theme, setTheme] = useState<AvatarTheme | 'Todos'>('Todos');
  const [pose, setPose] = useState<AvatarPose | 'Todas'>('Todas');
  const [category, setCategory] = useState<AvatarCategory | 'Todas'>('Todas');
  const [selected, setSelected] = useState<BayomAvatar>(BAYOM_AVATARS[50] || BAYOM_AVATARS[0]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BAYOM_AVATARS.filter((av) => {
      if (animal !== 'Todos' && av.animal !== animal) return false;
      if (style !== 'Todos' && av.style !== style) return false;
      if (theme !== 'Todos' && av.theme !== theme) return false;
      if (pose !== 'Todas' && av.pose !== pose) return false;
      if (category !== 'Todas' && av.category !== category) return false;
      if (
        q &&
        !av.name.toLowerCase().includes(q) &&
        !av.style.toLowerCase().includes(q) &&
        !av.theme.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, animal, style, theme, pose, category]);

  return (
    <DashboardLayout
      title="Biblioteca de avatares"
      subtitle="60 mascotes ilustrados em estilo cartum com poses, 12 espécies e temas como Natal, Terror e Espacial"
    >
      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-[#14251E]/12 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#14251E]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar mascote..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/50 focus:bg-white"
            />
          </div>
          <select
            value={animal}
            onChange={(e) => setAnimal(e.target.value as AnimalSpecies | 'Todos')}
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todos">Todos os animais</option>
            {AVATAR_ANIMALS.map((an) => (
              <option key={an} value={an}>
                {an}
              </option>
            ))}
          </select>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as AvatarTheme | 'Todos')}
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todos">Todos os temas</option>
            {AVATAR_THEMES.map((th) => (
              <option key={th} value={th}>
                {th}
              </option>
            ))}
          </select>
          <select
            value={pose}
            onChange={(e) => setPose(e.target.value as AvatarPose | 'Todas')}
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todas">Todas as poses</option>
            {AVATAR_POSES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value as AvatarStyle | 'Todos')}
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todos">Todos os estilos</option>
            {AVATAR_STYLES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AvatarCategory | 'Todas')}
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todas">Todas categorias</option>
            {AVATAR_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {filtered.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => setSelected(av)}
                className={`p-3 rounded-xl border text-center flex flex-col items-center transition-colors cursor-pointer ${
                  selected.id === av.id
                    ? 'bg-white border-[#235C41] ring-2 ring-[#235C41]'
                    : 'bg-white border-[#14251E]/12 hover:border-[#235C41]/50'
                }`}
              >
                <AvatarIllustration avatarId={av.id} size={64} />
                <span className="mt-2 text-xs font-bold text-[#102E24] line-clamp-1">
                  {av.name}
                </span>
                <span className="text-[11px] text-[#14251E]/60">
                  {av.theme} · {AVATAR_POSES.find((p) => p.id === av.pose)?.label || av.pose}
                </span>
              </button>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white rounded-xl border border-[#14251E]/12 p-6 text-center space-y-3 lg:sticky lg:top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, scale: 0.92, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -4 }}
                transition={{ duration: 0.16, ease: BAYOM_EASE }}
                className="space-y-3"
              >
                <div className="p-5 rounded-xl bg-[#F5F5EB] inline-block">
                  <AvatarIllustration avatarId={selected.id} size={156} />
                </div>
                <h2 className="font-display text-xl font-bold text-[#102E24]">{selected.name}</h2>
                <p className="text-xs text-[#14251E]/75">
                  {selected.animal} · {selected.style} · Tema {selected.theme}
                </p>
                <p className="text-xs text-[#14251E]/65">
                  Pose: {AVATAR_POSES.find((p) => p.id === selected.pose)?.label || selected.pose} · Expressão{' '}
                  {selected.expression}
                </p>
              </motion.div>
            </AnimatePresence>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
};

interface SchoolMember {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export const SchoolPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [members, setMembers] = useState<SchoolMember[]>([]);
  const [stats, setStats] = useState({ activities_count: 0, sessions_count: 0 });
  const [schoolName, setSchoolName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSchool = useCallback(async () => {
    try {
      const res = await apiRequest<{
        organization: Organization | null;
        members: SchoolMember[];
        stats?: { activities_count: number; sessions_count: number };
      }>('/api/school');
      setOrganization(res.organization);
      setMembers(res.members || []);
      if (res.stats) setStats(res.stats);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchool();
  }, [loadSchool]);

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/school', {
        method: 'POST',
        body: JSON.stringify({ name: schoolName }),
      });
      await refreshUser();
      await loadSchool();
      setSchoolName('');
      setMessage('Ambiente institucional criado com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar escola.');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/school/members', {
        method: 'POST',
        body: JSON.stringify({ email: memberEmail }),
      });
      setMemberEmail('');
      setMessage('Educador vinculado à escola.');
      await loadSchool();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível adicionar o educador.');
    }
  };

  return (
    <DashboardLayout
      title="Minha escola"
      subtitle="Ambiente institucional, equipe de aplicadores e estatísticas compartilhadas"
    >
      <div className="max-w-4xl space-y-6">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-lg bg-[#C5E5A0]/40 border border-[#235C41]/25 text-sm text-[#102E24]">
            {message}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-[#14251E]/12 p-6 text-sm text-[#14251E]/70">
            Carregando dados da instituição...
          </div>
        ) : !organization ? (
          <form
            onSubmit={handleCreateSchool}
            className="bg-white rounded-xl border border-[#14251E]/12 p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-center gap-2.5 text-[#235C41]">
              <Building2 className="w-5 h-5" />
              <h2 className="font-display text-xl font-bold text-[#102E24]">
                Criar ambiente institucional
              </h2>
            </div>
            <p className="text-sm text-[#14251E]/75">
              Centralize até 10 aplicadores, compartilhe a organização das turmas e habilite relatórios institucionais.
            </p>
            <div>
              <label className="block text-sm font-semibold mb-1.5">Nome da escola ou rede</label>
              <input
                type="text"
                required
                minLength={3}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Ex.: Colégio Horizonte"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] cursor-pointer"
            >
              Criar instituição
            </button>
          </form>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#235C41]">Instituição ativa</p>
                  <h2 className="font-display text-2xl font-bold text-[#102E24]">
                    {organization.name}
                  </h2>
                  <p className="text-xs font-mono text-[#14251E]/65">
                    Slug: {organization.slug} · Limite de aplicadores: {members.length} /{' '}
                    {organization.maxHosts}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-4 rounded-xl bg-[#F5F5EB]">
                  <p className="text-xs text-[#14251E]/70">Aplicadores</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-[#102E24]">
                    {members.length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F5EB]">
                  <p className="text-xs text-[#14251E]/70">Atividades vinculadas</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-[#102E24]">
                    {stats.activities_count}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F5F5EB]">
                  <p className="text-xs text-[#14251E]/70">Sessões executadas</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-[#102E24]">
                    {stats.sessions_count}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[#102E24]">
                Vincular novo educador
              </h3>
              <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="email@escola.edu.br (precisa ter conta no Bayom)"
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Adicionar aplicador
                </button>
              </form>

              <div className="divide-y divide-[#14251E]/10 pt-2">
                {members.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#102E24]">{m.name}</p>
                      <p className="text-xs text-[#14251E]/65">{m.email}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#235C41]">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export const SettingsPage: React.FC = () => {
  const { user, refreshUser, logout, setUserDirect } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [verifyCode, setVerifyCode] = useState('');
  const [passcode, setPasscode] = useState('');
  const [adminStatus, setAdminStatus] = useState<{
    adminClaimed: boolean;
    passcodeConfigured: boolean;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    apiRequest<{ adminClaimed: boolean; passcodeConfigured: boolean }>(
      '/api/auth/admin-bootstrap-status',
    )
      .then(setAdminStatus)
      .catch(() => {});
  }, [user?.name]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      });
      setUserDirect(res.user);
      setMessage('Perfil atualizado com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    }
  };

  const handleResendVerify = async () => {
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ verificationCode: string }>('/api/auth/resend-verification', {
        method: 'POST',
      });
      setVerifyCode(res.verificationCode);
      setMessage('Novo código de verificação gerado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar código.');
    }
  };

  const handleConfirmVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token: verifyCode }),
      });
      await refreshUser();
      setMessage('E-mail verificado com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido.');
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/bootstrap-admin', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      setUserDirect(res.user);
      setMessage('Acesso administrativo ativado para esta conta.');
      setPasscode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na validação administrativa.');
    }
  };

  const handleDeleteAccount = async () => {
    await apiRequest('/api/auth/account', { method: 'DELETE' });
    await logout();
    navigate('/');
  };

  return (
    <DashboardLayout
      title="Configurações da conta"
      subtitle="Dados pessoais, verificação de e-mail e segurança da conta"
    >
      <div className="max-w-2xl space-y-6">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-lg bg-[#C5E5A0]/40 border border-[#235C41]/25 text-sm text-[#102E24]">
            {message}
          </div>
        )}

        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#102E24]">Dados do educador</h2>
          <div>
            <label className="block text-sm font-semibold mb-1.5">Nome exibido</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1.5">E-mail</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/10 bg-[#F5F5EB] text-sm text-[#14251E]/70"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] cursor-pointer"
          >
            Salvar alterações
          </button>
        </form>

        <div className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#102E24]">
              <MailCheck className="w-5 h-5 text-[#235C41]" />
              <h2 className="font-display text-lg font-bold">Verificação de e-mail</h2>
            </div>
            <span className="text-xs font-semibold text-[#235C41]">
              {user?.emailVerified ? 'Verificado' : 'Pendente'}
            </span>
          </div>

          {!user?.emailVerified && (
            <form onSubmit={handleConfirmVerify} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="Cole o código de verificação"
                  className="flex-1 px-3.5 py-2 rounded-lg border border-[#14251E]/20 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handleResendVerify}
                  className="px-4 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold"
                >
                  Gerar código
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold"
                >
                  Confirmar
                </button>
              </div>
            </form>
          )}
        </div>

        {user?.role !== 'admin' &&
          adminStatus &&
          (!adminStatus.adminClaimed || adminStatus.passcodeConfigured) && (
            <form
              onSubmit={handleBootstrapAdmin}
              className="bg-white rounded-xl border border-[#14251E]/12 p-6 space-y-3"
            >
              <div className="flex items-center gap-2 text-[#102E24]">
                <ShieldCheck className="w-5 h-5 text-[#235C41]" />
                <h2 className="font-display text-lg font-bold">
                  Ativação administrativa inicial
                </h2>
              </div>
              <p className="text-xs text-[#14251E]/75">
                {adminStatus.passcodeConfigured
                  ? 'Informe a senha de administrador configurada em ADMIN_PASSCODE para assumir o painel administrativo.'
                  : 'Nenhum administrador principal foi reivindicado ainda. Você pode inicializar o primeiro perfil administrativo para esta instalação.'}
              </p>
              {adminStatus.passcodeConfigured && (
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#14251E]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Código administrativo"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                  />
                </div>
              )}
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#102E24] text-white text-xs font-semibold hover:bg-[#235C41] cursor-pointer"
              >
                Ativar perfil administrativo
              </button>
            </form>
          )}

        <div className="bg-white rounded-xl border border-red-200 p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-red-900">Exclusão de conta (LGPD)</h2>
          <p className="text-xs text-[#14251E]/75">
            Remove definitivamente seus dados cadastrais, atividades e histórico de sessões deste servidor.
          </p>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Excluir minha conta
          </button>
        </div>
      </div>

      <AnimatePresence>
        {confirmDeleteOpen && (
          <motion.div
            key="delete-account-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: BAYOM_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/60 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={BAYOM_SPRING}
              className="w-full max-w-sm bg-white rounded-xl p-6 space-y-4 shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-[#102E24]">
                Confirmar exclusão definitiva
              </h3>
              <p className="text-sm text-[#14251E]/75">
                Todas as suas atividades, sessões e relatórios serão apagados permanentemente.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="flex-1 py-2.5 rounded-lg border border-[#14251E]/20 text-sm font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="flex-1 py-2.5 rounded-lg bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Excluir conta
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};
