import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface PublicLayoutProps {
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  const navLinks = [
    { to: '/#produto', label: 'Produto' },
    { to: '/recursos', label: 'Recursos' },
    { to: '/escolas', label: 'Para escolas' },
    { to: '/planos', label: 'Planos' },
    { to: '/jogar', label: 'Participar' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5EB] text-[#14251E]">
      <header className="sticky top-0 z-40 bg-[#F5F5EB]/95 backdrop-blur-sm border-b border-[#14251E]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" aria-label="Página inicial Bayom" className="shrink-0">
            <BrandMark variant="dark" size={28} />
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#14251E]/80"
          >
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#102E24] ${
                    active ? 'text-[#235C41] font-semibold' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <PWAInstallButton variant="dark" />
            {user ? (
              <Link
                to="/app"
                className="px-4 py-2 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] transition-colors whitespace-nowrap shrink-0"
              >
                Abrir painel
              </Link>
            ) : (
              <>
                <Link
                  to="/entrar"
                  className="px-3.5 py-2 text-sm font-semibold text-[#14251E] hover:text-[#235C41] whitespace-nowrap shrink-0"
                >
                  Entrar
                </Link>
                <Link
                  to="/cadastro"
                  className="px-4 py-2 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24] transition-colors whitespace-nowrap shrink-0"
                >
                  Criar conta gratuitamente
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[#14251E]/15 bg-white text-[#14251E]"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#14251E]/10 px-4 py-4 space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-[#14251E] hover:bg-[#F5F5EB]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#14251E]/10 flex flex-col gap-2">
              {user ? (
                <Link
                  to="/app"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold"
                >
                  Abrir painel
                </Link>
              ) : (
                <>
                  <Link
                    to="/entrar"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-lg border border-[#14251E]/20 text-sm font-semibold text-[#14251E]"
                  >
                    Entrar
                  </Link>
                  <Link
                    to="/cadastro"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold"
                  >
                    Criar conta gratuitamente
                  </Link>
                </>
              )}
              <div className="flex justify-center pt-1">
                <PWAInstallButton variant="dark" />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#102E24] text-[#F5F5EB] border-t border-[#14251E]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-4 space-y-4">
              <BrandMark variant="light" size={30} />
              <p className="text-sm text-[#F5F5EB]/75 leading-relaxed max-w-sm">
                Plataforma brasileira para apresentações interativas, desafios ao vivo e atividades colaborativas em escolas e turmas presenciais.
              </p>
              <p className="text-xs text-[#C5E5A0] font-medium">
                bayom.site · Operação em português brasileiro
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C5E5A0]">Plataforma</h3>
              <ul className="space-y-2 text-sm text-[#F5F5EB]/80">
                <li><Link to="/recursos" className="hover:text-white">Recursos</Link></li>
                <li><Link to="/escolas" className="hover:text-white">Para escolas</Link></li>
                <li><Link to="/planos" className="hover:text-white">Planos</Link></li>
                <li><Link to="/jogar" className="hover:text-white">Participar de atividade</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C5E5A0]">Acesso rápido</h3>
              <ul className="space-y-2 text-sm text-[#F5F5EB]/80">
                <li><Link to="/cadastro" className="hover:text-white">Criar conta gratuitamente</Link></li>
                <li><Link to="/entrar" className="hover:text-white">Entrar como aplicador</Link></li>
                <li><Link to="/recuperar-senha" className="hover:text-white">Recuperar senha</Link></li>
                <li><Link to="/ajuda" className="hover:text-white">Central de ajuda</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#C5E5A0]">Privacidade e legal</h3>
              <ul className="space-y-2 text-sm text-[#F5F5EB]/80">
                <li><Link to="/privacidade" className="hover:text-white">Política de Privacidade (LGPD)</Link></li>
                <li><Link to="/termos" className="hover:text-white">Termos de Uso</Link></li>
                <li><span className="text-[#F5F5EB]/60">Sem coleta de dados pessoais de estudantes</span></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F5EB]/65">
            <p>© {new Date().getFullYear()} Bayom. Todos os direitos reservados.</p>
            <p>Desenvolvido com foco em acessibilidade móvel e privacidade escolar.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
