import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Building2,
  CreditCard,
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
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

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
    { to: '/app/relatorios', label: 'Relatórios', icon: BarChart3 },
    { to: '/app/biblioteca', label: 'Biblioteca', icon: Palette },
    { to: '/app/escola', label: 'Minha escola', icon: Building2 },
    { to: '/app/assinatura', label: 'Assinatura', icon: CreditCard },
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
          className="lg:hidden p-2 rounded-lg hover:bg-white/10"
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
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#235C41] text-white'
                  : 'text-[#F5F5EB]/75 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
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
            Plano {user?.plan?.toUpperCase()} · {user?.role}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair da conta
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F5EB] text-[#14251E] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#14251E]/10 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#14251E]/15 text-[#14251E]"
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
            <div className="hidden sm:block">
              <PWAInstallButton variant="dark" />
            </div>
            {actions}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
