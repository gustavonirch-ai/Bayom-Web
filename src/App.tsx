import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import { BAYOM_EASE, ScrollManager, forceScrollTop } from './components/MotionPrimitives';
import { SoundEffectsController } from './components/SoundControls';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ActivityEditorPage } from './pages/ActivityEditorPage';
import { AdminPanelPage } from './pages/AdminPages';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import {
  ActivitiesListPage,
  DashboardHomePage,
  SessionsListPage,
  TemplatesPage,
} from './pages/DashboardPages';
import { HostPresentPage } from './pages/HostPresentPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PlayJoinPage } from './pages/PlayJoinPage';
import {
  FeaturesPage,
  HelpPage,
  PrivacyPage,
  SchoolsPage,
  TermsPage,
} from './pages/PublicInfoPages';
import { ReportDetailPage, ReportsListPage } from './pages/ReportsPages';
import {
  LibraryPage,
  SchoolPage,
  SettingsPage,
} from './pages/WorkspaceSettingsPages';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Erro inesperado de interface.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F5EB] text-[#14251E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#14251E]/15 p-8 space-y-4 text-center">
            <h1 className="font-display text-2xl font-bold text-[#102E24]">
              Algo deu errado na tela
            </h1>
            <p className="text-sm text-[#14251E]/75">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const OfflineBanner: React.FC = () => {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online) return null;
  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#102E24] text-[#F5F5EB] text-xs font-semibold flex items-center gap-2 shadow-lg border border-white/15"
    >
      <WifiOff className="w-4 h-4 text-[#C5E5A0]" />
      Sem conexão com a internet. Algumas ações aguardam reconexão.
    </div>
  );
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F5EB] flex items-center justify-center text-sm font-medium text-[#102E24]">
        Carregando ambiente Bayom...
      </div>
    );
  }
  if (!user) {
    const next=window.location.pathname+window.location.search;
    return <Navigate to={next.startsWith('/app/modelos')?'/entrar?next='+encodeURIComponent(next):'/entrar'} replace />;
  }
  return <>{children}</>;
};

const NotFoundPage: React.FC = () => (
  <div className="min-h-screen bg-[#F5F5EB] text-[#14251E] flex items-center justify-center p-6">
    <div className="max-w-md w-full bg-white rounded-2xl border border-[#14251E]/15 p-8 text-center space-y-4">
      <p className="font-mono text-xs font-bold text-[#235C41]">404</p>
      <h1 className="font-display text-2xl font-bold text-[#102E24]">Página não encontrada</h1>
      <p className="text-sm text-[#14251E]/75">
        O endereço acessado não existe ou foi movido dentro do Bayom.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link
          to="/"
          className="px-4 py-2.5 rounded-lg bg-[#235C41] text-white text-xs font-semibold"
        >
          Página inicial
        </Link>
        <Link
          to="/jogar"
          className="px-4 py-2.5 rounded-lg border border-[#14251E]/20 text-xs font-semibold"
        >
          Entrar com PIN
        </Link>
      </div>
    </div>
  </div>
);

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={() => {
        if (!window.location.hash) {
          forceScrollTop();
        }
      }}
    >
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12, scale: 0.994 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.996 }}
        transition={{ duration: 0.22, ease: BAYOM_EASE }}
      >
        <Routes location={location}>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/cadastro" element={<RegisterPage />} />
          <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
          <Route path="/esqueci-senha" element={<Navigate to="/recuperar-senha" replace />} />
          <Route path="/jogar" element={<PlayJoinPage />} />
          <Route path="/jogar/:pin" element={<PlayJoinPage />} />
          <Route path="/planos" element={<Navigate to="/" replace />} />
          <Route path="/recursos" element={<FeaturesPage />} />
          <Route path="/escolas" element={<SchoolsPage />} />
          <Route path="/privacidade" element={<PrivacyPage />} />
          <Route path="/termos" element={<TermsPage />} />
          <Route path="/ajuda" element={<HelpPage />} />

            {/* Authenticated educator workspace */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <DashboardHomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/atividades"
              element={
                <ProtectedRoute>
                  <ActivitiesListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/atividades/nova"
              element={
                <ProtectedRoute>
                  <ActivityEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/atividades/:id/editor"
              element={
                <ProtectedRoute>
                  <ActivityEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/modelos"
              element={
                <ProtectedRoute>
                  <TemplatesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/sessoes"
              element={
                <ProtectedRoute>
                  <SessionsListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/sessoes/:id"
              element={
                <ProtectedRoute>
                  <HostPresentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/apresentar/:id"
              element={
                <ProtectedRoute>
                  <HostPresentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/relatorios"
              element={
                <ProtectedRoute>
                  <ReportsListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/relatorios/:id"
              element={
                <ProtectedRoute>
                  <ReportDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/biblioteca"
              element={
                <ProtectedRoute>
                  <LibraryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/escola"
              element={
                <ProtectedRoute>
                  <SchoolPage />
                </ProtectedRoute>
              }
            />
            <Route path="/app/assinatura" element={<Navigate to="/app" replace />} />
            <Route
              path="/app/configuracoes"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin routes (server + client RBAC protected) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/usuarios"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/escolas"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/planos" element={<Navigate to="/admin" replace />} />
            <Route path="/admin/assinaturas" element={<Navigate to="/admin" replace />} />
            <Route
              path="/admin/avatares"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/moderacao"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/auditoria"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/configuracoes"
              element={
                <ProtectedRoute>
                  <AdminPanelPage />
                </ProtectedRoute>
              }
            />

          {/* Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <BrowserRouter>
            <ScrollManager />
            <SoundEffectsController />
            <OfflineBanner />
            <AnimatedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </MotionConfig>
    </AppErrorBoundary>
  );
}
