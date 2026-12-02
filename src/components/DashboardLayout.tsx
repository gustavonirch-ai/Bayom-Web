import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  BookOpen,
  Building2,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Play,
  Settings,
  ShieldAlert,
  X,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from './BrandMark';
import { BAYOM_EASE, BAYOM_SNAPPY_SPRING } from './MotionPrimitives';
import { PWAInstallButton } from './PWAInstallButton';
import { SoundToggleButton } from './SoundControls';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/app', label: 'Visão geral', icon: LayoutDashboard },
    { to: '/app/atividades', label: 'Minhas atividades', icon: FolderKanban },
    { to: '/app/atividades/nova', label: 'Criar atividade', icon: FilePlus2 },
    { to: '/app/modelos', label: 'Modelos', icon: BookOpen },
    { to: '/app/sessoes', label: 'Sessões', icon: Play },
    { to: '/jogar', label: 'Participar de atividade', icon: Users },
    { to: '/app/relatorios', label: 'Relatórios', icon: BarChart3 },
    { to: '/app/biblioteca', label: 'Biblioteca', icon: Palette },
    { to: '/app/escola', label: 'Minha escola', icon: Building2 },
    { to: '/app/configuracoes', label: 'Configurações', icon: Settings },
    { to: '/ajuda', label: 'Ajuda', icon: HelpCircle },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/entrar');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#102E24] text-[#F5F5EB]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link to="/" className="shrink-0">
          <BrandMark variant="light" size={26} />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-2 rounded-lg hover:bg-white/10 cursor-pointer"
          aria-label="Fechar menu lateral"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu do aplicador">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/app'
              ? location.pathname === '/app'
              : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'text-white'
                  : 'text-[#F5F5EB]/75 hover:bg-white/5 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dash-sidebar-pill"
                  transition={BAYOM_SNAPPY_SPRING}
                  className="absolute inset-0 rounded-lg bg-[#235C41]"
                />
              )}
              <Icon className="w-4 h-4 shrink-0 relative z-10" />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}

        {user?.role === 'admin' && (
          <div className="pt-3 mt-3 border-t border-white/10">
            <Link
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                location.pathname.startsWith('/admin')
                  ? 'bg-[#C5E5A0] text-[#102E24]'
                  : 'text-[#C5E5A0] hover:bg-white/5'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Administração</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="text-xs">
          <p className="font-semibold text-white truncate">{user?.name}</p>
          <p className="text-[#F5F5EB]/65 truncate">{user?.email}</p>
          <p className="mt-1 text-[#C5E5A0] font-medium">
            Acesso gratuito · {user?.role}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors active:scale-[0.98] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair da conta
        </button>
      </div>
    </div>
  );

  const mobileDockItems = [
    { to: '/app', label: 'Início', icon: LayoutDashboard },
    { to: '/app/atividades', label: 'Atividades', icon: FolderKanban },
    { to: '/app/sessoes', label: 'Sessões', icon: Play },
    { to: '/jogar', label: 'Participar', icon: Users },
  ];

  return (
    <div className="min-h-screen bayom-studio-backdrop text-[#14251E] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: BAYOM_EASE }}
              className="w-72 max-w-[85vw] h-full relative z-10 shadow-2xl"
            >
              {sidebarContent}
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 bg-black/50 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/75 backdrop-blur-xl border-b border-white/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-white/80 border border-[#14251E]/12 text-[#14251E] active:scale-95 transition-transform cursor-pointer"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#14251E] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#14251E]/65 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <SoundToggleButton variant="dark" />
            <div className="hidden sm:block">
              <PWAInstallButton variant="dark" />
            </div>
            {actions}
          </div>
        </header>

        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: BAYOM_EASE }}
          className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 max-w-7xl w-full mx-auto"
        >
          {children}
        </motion.main>

        {/* Mobile Floating Bottom Navigation Dock (Reference 2 style) */}
        <nav
          aria-label="Navegação rápida móvel"
          className="lg:hidden fixed bottom-2.5 left-4 right-4 z-40 rounded-full bg-white/92 backdrop-blur-xl border border-white shadow-[0_12px_32px_rgba(16,46,36,0.16)] px-2 py-1 grid grid-cols-4 gap-1"
        >
          {mobileDockItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/app'
                ? location.pathname === '/app'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative flex flex-col items-center justify-center py-1 rounded-full text-[10px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#235C41]'
                    : 'text-[#14251E]/60 hover:text-[#14251E]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-dock-pill"
                    transition={BAYOM_SNAPPY_SPRING}
                    className="absolute inset-0 rounded-full bg-[#C5E5A0]/55"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="mt-0.5 relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
