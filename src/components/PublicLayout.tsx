import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from './BrandMark';
import { BAYOM_EASE, BAYOM_SNAPPY_SPRING, MotionReveal } from './MotionPrimitives';
import { PWAInstallButton } from './PWAInstallButton';
import { SoundToggleButton } from './SoundControls';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { to: '/#produto', label: 'Produto' },
    { to: '/recursos', label: 'Recursos' },
    { to: '/escolas', label: 'Para escolas' },
    { to: '/jogar', label: 'Participar' },
  ];

  return (
    <div className="min-h-screen flex flex-col bayom-studio-backdrop text-[#14251E]">
      <header className="sticky top-0 z-40 px-3 sm:px-6 lg:px-8 pt-2.5">
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 rounded-2xl bayom-glass flex items-center justify-between gap-6 transition-shadow duration-200 ${
            scrolled ? 'shadow-[0_16px_40px_-14px_rgba(16,46,36,0.2)]' : ''
          }`}
        >
          <Link
            to="/"
            aria-label="Página inicial Bayom"
            className="shrink-0 transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
          >
            <BrandMark variant="dark" size={26} />
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#14251E]/80"
          >
            {navLinks.map((item) => {
              const active =
                item.to === '/#produto'
                  ? location.pathname === '/' && location.hash === '#produto'
                  : location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#102E24] ${
                    active ? 'text-[#235C41] font-semibold' : ''
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="public-nav-underline"
                      transition={BAYOM_SNAPPY_SPRING}
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#235C41]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <SoundToggleButton variant="dark" />
            <PWAInstallButton variant="dark" />
            {user ? (
              <Link
                to="/app"
                className="px-4 py-2.5 rounded-full bg-[#090D0B] text-white text-sm font-semibold hover:bg-[#1A241F] transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 shadow-sm"
              >
                Abrir painel
              </Link>
            ) : (
              <>
                <Link
                  to="/entrar"
                  className="px-3.5 py-2 text-sm font-semibold text-[#090D0B] hover:text-[#235C41] transition-colors whitespace-nowrap shrink-0"
                >
                  Entrar
                </Link>
                <Link
                  to="/cadastro"
                  className="px-4 py-2.5 rounded-full bg-[#090D0B] text-white text-sm font-semibold hover:bg-[#1A241F] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] whitespace-nowrap shrink-0 shadow-sm"
                >
                  Começar gratuitamente
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/70 border border-white/80 text-[#14251E] active:scale-95 transition-transform cursor-pointer"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: BAYOM_EASE }}
              className="lg:hidden mt-2 max-w-7xl mx-auto rounded-2xl bayom-glass px-4 py-4 space-y-2 origin-top"
            >
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-[#14251E] hover:bg-white/70 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-2 border-t border-[#14251E]/10 flex flex-col gap-2">
                {user ? (
                  <Link
                    to="/app"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-full bg-[#090D0B] text-white text-sm font-semibold"
                  >
                    Abrir painel
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/entrar"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full text-center py-2.5 rounded-full bg-white/75 border border-[#14251E]/15 text-sm font-semibold text-[#14251E]"
                    >
                      Entrar
                    </Link>
                    <Link
                      to="/cadastro"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full text-center py-2.5 rounded-full bg-[#090D0B] text-white text-sm font-semibold"
                    >
                      Começar gratuitamente
                    </Link>
                  </>
                )}
                <div className="flex items-center justify-center gap-2.5 pt-1">
                  <SoundToggleButton variant="dark" />
                  <PWAInstallButton variant="dark" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#080B09] text-[#F5F5EB] border-t border-white/10">
        <MotionReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14" yOffset={14}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-4 space-y-4">
              <BrandMark variant="light" size={30} />
              <p className="text-sm text-[#F5F5EB]/75 leading-relaxed max-w-sm">
                Plataforma brasileira para apresentações interativas, desafios ao vivo e atividades colaborativas em escolas e turmas presenciais.
              </p>
              <p className="text-xs text-[#C5E5A0] font-medium">
                Operação completa em português brasileiro
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C5E5A0]">Plataforma</h3>
              <ul className="space-y-2 text-sm text-[#F5F5EB]/80">
                <li><Link to="/recursos" className="hover:text-white transition-colors">Recursos</Link></li>
                <li><Link to="/escolas" className="hover:text-white transition-colors">Para escolas</Link></li>
                <li><Link to="/jogar" className="hover:text-white transition-colors">Participar de atividade</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C5E5A0]">Acesso rápido</h3>
              <ul className="space-y-2 text-sm text-[#F5F5EB]/80">
                <li><Link to="/cadastro" className="hover:text-white transition-colors">Criar conta gratuitamente</Link></li>
                <li><Link to="/entrar" className="hover:text-white transition-colors">Entrar como aplicador</Link></li>
                <li><Link to="/recuperar-senha" className="hover:text-white transition-colors">Recuperar senha</Link></li>
                <li><Link to="/ajuda" className="hover:text-white transition-colors">Central de ajuda</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C5E5A0]">Privacidade e legal</h3>
              <ul className="space-y-2 text-sm text-[#F5F5EB]/80">
                <li><Link to="/privacidade" className="hover:text-white transition-colors">Política de Privacidade (LGPD)</Link></li>
                <li><Link to="/termos" className="hover:text-white transition-colors">Termos de Uso</Link></li>
                <li><span className="text-[#F5F5EB]/60">Sem coleta de dados pessoais de estudantes</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F5EB]/65">
            <p>© {new Date().getFullYear()} Bayom. Todos os direitos reservados.</p>
            <p>Desenvolvido com foco em acessibilidade móvel e privacidade escolar.</p>
          </div>
        </MotionReveal>
      </footer>
    </div>
  );
};
