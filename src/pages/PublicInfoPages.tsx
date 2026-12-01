import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, ShieldCheck, Smartphone, Users } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { BAYOM_PLANS } from '../data/plans';

export const PlansPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold text-[#235C41]">Modelo comercial freemium</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#102E24]">
          Planos do Bayom para professores e escolas
        </h1>
        <p className="text-base text-[#14251E]/80">
          Nenhum estudante precisa contratar assinatura para participar de atividades.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {BAYOM_PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-2xl p-7 border flex flex-col justify-between ${
              plan.id === 'pro'
                ? 'bg-[#102E24] text-white border-[#102E24]'
                : 'bg-white text-[#14251E] border-[#14251E]/15'
            }`}
          >
            <div>
              <p className={`text-xs font-semibold ${plan.id === 'pro' ? 'text-[#C5E5A0]' : 'text-[#235C41]'}`}>
                {plan.audience}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold">{plan.name}</h2>
              <p className="mt-4 font-display text-3xl font-extrabold tabular-nums">
                {plan.priceLabel}
              </p>
              <ul className="mt-6 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className={`w-4 h-4 mt-0.5 shrink-0 ${plan.id === 'pro' ? 'text-[#C5E5A0]' : 'text-[#235C41]'}`} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              to="/cadastro"
              className={`mt-8 w-full text-center py-3 rounded-lg text-sm font-semibold ${
                plan.id === 'pro'
                  ? 'bg-[#C5E5A0] text-[#102E24] hover:bg-white'
                  : 'bg-[#235C41] text-white hover:bg-[#102E24]'
              }`}
            >
              Selecionar {plan.name}
            </Link>
          </div>
        ))}
      </div>
    </section>
  </PublicLayout>
);

export const FeaturesPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold text-[#235C41]">Recursos da plataforma</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#102E24]">
          Projetado para aulas presenciais e participação exclusivamente móvel
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            icon: Smartphone,
            title: 'Editor e apresentação 100% móveis',
            text: 'Crie slides, reorganize perguntas, abra o QR Code e conduza toda a sessão direto do smartphone.',
          },
          {
            icon: Users,
            title: 'Quatro modos de participação',
            text: 'Individual, equipe no mesmo aparelho, equipe multidispositivo por código e modo colaborativo sem ranking.',
          },
          {
            icon: Lock,
            title: 'Gabarito protegido no servidor',
            text: 'As respostas corretas nunca trafegam para o dispositivo dos alunos antes da revelação autorizada.',
          },
          {
            icon: ShieldCheck,
            title: 'Moderação escolar integrada',
            text: 'Filtro de termos inadequados para nomes de equipes, nuvem de palavras e perguntas abertas.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="bg-white rounded-2xl border border-[#14251E]/15 p-6 space-y-3">
              <Icon className="w-5 h-5 text-[#235C41]" />
              <h2 className="font-display text-xl font-bold text-[#102E24]">{card.title}</h2>
              <p className="text-sm text-[#14251E]/80 leading-relaxed">{card.text}</p>
            </div>
          );
        })}
      </div>
    </section>
  </PublicLayout>
);

export const SchoolsPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-semibold text-[#235C41]">Para escolas e redes de ensino</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#102E24]">
          Gestão institucional com privacidade de estudantes em primeiro lugar
        </h1>
        <p className="text-base text-[#14251E]/80 leading-relaxed">
          O ambiente escolar do Bayom permite reunir até 10 aplicadores em uma única organização com isolamento de atividades, relatórios consolidados e controle de permissões.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#14251E]/15 p-6 sm:p-8 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#102E24]">
          Princípios para ambiente escolar (LGPD e ECA)
        </h2>
        <ul className="space-y-2.5 text-sm text-[#14251E]/80">
          <li>1. Participantes usam apenas apelidos fictícios e mascotes ilustrados.</li>
          <li>2. Zero publicidade direcionada, zero rastreamento comportamental de menores.</li>
          <li>3. Relatórios escolares permanecem privados dentro da conta e da instituição.</li>
        </ul>
        <div className="pt-2">
          <Link
            to="/cadastro"
            className="inline-block px-6 py-3 rounded-lg bg-[#235C41] text-white text-sm font-semibold hover:bg-[#102E24]"
          >
            Criar conta institucional
          </Link>
        </div>
      </div>
    </section>
  </PublicLayout>
);

export const PrivacyPage: React.FC = () => (
  <PublicLayout>
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <div className="p-4 rounded-xl bg-white border border-[#235C41]/25 text-xs text-[#14251E]/80">
        Minuta informativa para revisão jurídica antes do lançamento comercial definitivo.
      </div>
      <h1 className="font-display text-3xl font-extrabold text-[#102E24]">
        Política de Privacidade — Bayom (LGPD)
      </h1>
      <p className="text-sm text-[#14251E]/80 leading-relaxed">
        O Bayom aplica os princípios de minimização de dados e privacidade desde a concepção (Privacy by Design), em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e diretrizes de proteção a crianças e adolescentes.
      </p>
      <h2 className="font-display text-xl font-bold text-[#102E24]">1. Dados de estudantes participantes</h2>
      <p className="text-sm text-[#14251E]/80 leading-relaxed">
        Não exigimos cadastro, CPF, telefone, e-mail ou nome civil de estudantes para ingresso em salas por PIN ou QR Code. Os registros de sessão utilizam apelido fictício escolhido para a atividade e token técnico restrito à sessão.
      </p>
      <h2 className="font-display text-xl font-bold text-[#102E24]">2. Dados de aplicadores e gestores</h2>
      <p className="text-sm text-[#14251E]/80 leading-relaxed">
        Coletamos nome, e-mail e credenciais criptografadas exclusivamente para autenticação, criação de atividades, geração de relatórios pedagógicos e gestão de assinatura. O titular pode solicitar exclusão definitiva da conta nas configurações.
      </p>
    </article>
  </PublicLayout>
);

export const TermsPage: React.FC = () => (
  <PublicLayout>
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <div className="p-4 rounded-xl bg-white border border-[#235C41]/25 text-xs text-[#14251E]/80">
        Minuta de Termos de Uso sujeita à validação jurídica antes da operação comercial em escala.
      </div>
      <h1 className="font-display text-3xl font-extrabold text-[#102E24]">Termos de Uso — Bayom</h1>
      <p className="text-sm text-[#14251E]/80 leading-relaxed">
        O Bayom é uma plataforma SaaS educacional destinada à condução de apresentações interativas, quizzes e dinâmicas em tempo real em salas de aula e eventos formativos.
      </p>
      <h2 className="font-display text-xl font-bold text-[#102E24]">Uso responsável</h2>
      <p className="text-sm text-[#14251E]/80 leading-relaxed">
        O aplicador é responsável pelo conteúdo das atividades publicadas e pela condução adequada das sessões. Conteúdos ofensivos estão sujeitos a bloqueio automático e revisão administrativa.
      </p>
    </article>
  </PublicLayout>
);

export const HelpPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <h1 className="font-display text-3xl font-extrabold text-[#102E24]">Central de Ajuda Bayom</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#14251E]/15 p-5 space-y-2">
          <h2 className="font-display font-bold text-lg text-[#102E24]">Como entrar em uma sala</h2>
          <p className="text-sm text-[#14251E]/80">
            Acesse <strong>/jogar</strong>, digite o PIN de 6 dígitos fornecido pelo aplicador ou escaneie o QR Code exibido na sala de espera.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#14251E]/15 p-5 space-y-2">
          <h2 className="font-display font-bold text-lg text-[#102E24]">Reconexão em queda de internet</h2>
          <p className="text-sm text-[#14251E]/80">
            Se o celular perder sinal momentaneamente, o participante recupera sua pontuação e a pergunta atual ao reconectar na mesma aba ou dispositivo.
          </p>
        </div>
      </div>
    </section>
  </PublicLayout>
);
