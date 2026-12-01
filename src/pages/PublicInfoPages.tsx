import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldCheck, Smartphone, Users } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { CardArtwork } from '../components/CardArtwork';
import {
  MotionCard,
  MotionReveal,
  MotionStaggerGrid,
  MotionStaggerItem,
} from '../components/MotionPrimitives';
import hdCardInfoSlide from '../assets/images/hd_card_slide_info_1796142175150.jpg';
import hdCardTeamWork from '../assets/images/hd_card_colaboracao_1796142174373.jpg';

export const FeaturesPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-12">
      <MotionReveal className="max-w-2xl space-y-3">
        <p className="text-xs font-semibold text-[#235C41]">Recursos da plataforma</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#102E24]">
          Projetado para aulas presenciais e participação exclusivamente móvel
        </h1>
      </MotionReveal>

      <MotionStaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: Smartphone,
            title: 'Editor e apresentação 100% móveis',
            text: 'Crie slides, reorganize perguntas, abra o QR Code e conduza toda a sessão direto do smartphone.',
            image: hdCardInfoSlide,
            imageAlt: 'Ilustração de apresentador conduzindo roteiro educativo para a turma',
            bgColor: '#7FA37B',
          },
          {
            icon: Users,
            title: 'Quatro modos de participação',
            text: 'Individual, equipe no mesmo aparelho, equipe multidispositivo por código e modo colaborativo sem ranking.',
            image: hdCardTeamWork,
            imageAlt: 'Ilustração de estudantes colaborando em grupo ao redor da mesa',
            bgColor: '#8CA874',
          },
          {
            icon: Lock,
            title: 'Gabarito protegido no servidor',
            text: 'As respostas corretas nunca trafegam para o dispositivo dos alunos antes da revelação autorizada.',
            image: '/assets/cards/verdadeiro_falso.jpg',
            imageAlt: 'Ilustração de validação de respostas com placas de verdadeiro ou falso',
            bgColor: '#7FA37B',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <MotionStaggerItem key={card.title}>
              <MotionCard className="bayom-glass rounded-3xl overflow-hidden flex flex-col h-full">
                <CardArtwork
                  src={card.image}
                  alt={card.imageAlt}
                  bgColor={card.bgColor}
                  className="aspect-[4/3] w-full border-b border-white/60"
                />
                <div className="p-6 space-y-3 flex-1">
                  <Icon className="w-5 h-5 text-[#235C41]" />
                  <h2 className="font-display text-xl font-bold text-[#102E24]">{card.title}</h2>
                  <p className="text-sm text-[#14251E]/80 leading-relaxed">{card.text}</p>
                </div>
              </MotionCard>
            </MotionStaggerItem>
          );
        })}
      </MotionStaggerGrid>

      <MotionReveal className="bayom-obsidian-canvas text-white rounded-3xl p-6 sm:p-8 border border-white/12 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#C5E5A0]">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="font-display text-xl font-bold text-white">
              Moderação escolar integrada
            </h2>
          </div>
          <p className="text-sm text-white/75 leading-relaxed max-w-3xl">
            Filtro de termos inadequados para nomes de equipes, nuvem de palavras e perguntas abertas, com expulsão instantânea e bloqueio de entradas pelo celular do aplicador.
          </p>
        </div>
        <Link
          to="/cadastro"
          className="px-5 py-2.5 rounded-full bg-[#C5E5A0] text-[#090D0B] text-sm font-bold hover:bg-white active:scale-[0.98] transition-all whitespace-nowrap"
        >
          Criar conta gratuita
        </Link>
      </MotionReveal>
    </section>
  </PublicLayout>
);

export const SchoolsPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
      <MotionReveal className="space-y-3">
        <p className="text-xs font-semibold text-[#235C41]">Para escolas e redes de ensino</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#102E24]">
          Gestão institucional com privacidade de estudantes em primeiro lugar
        </h1>
        <p className="text-base text-[#14251E]/80 leading-relaxed">
          O ambiente escolar do Bayom permite reunir até 10 aplicadores em uma única organização com isolamento de atividades, relatórios consolidados e controle de permissões.
        </p>
      </MotionReveal>

      <MotionReveal delay={0.08} className="bayom-obsidian-canvas text-white rounded-3xl p-6 sm:p-8 border border-white/12 shadow-xl space-y-4">
        <h2 className="font-display text-xl font-bold text-[#C5E5A0]">
          Princípios para ambiente escolar (LGPD e ECA)
        </h2>
        <ul className="space-y-2.5 text-sm text-white/80">
          <li>1. Participantes usam apenas apelidos fictícios e mascotes ilustrados.</li>
          <li>2. Zero publicidade direcionada, zero rastreamento comportamental de menores.</li>
          <li>3. Relatórios escolares permanecem privados dentro da conta e da instituição.</li>
        </ul>
        <div className="pt-2">
          <Link
            to="/cadastro"
            className="inline-block px-6 py-3 rounded-full bg-[#C5E5A0] text-[#090D0B] text-sm font-bold hover:bg-white active:scale-[0.98] transition-all"
          >
            Criar conta institucional
          </Link>
        </div>
      </MotionReveal>
    </section>
  </PublicLayout>
);

export const PrivacyPage: React.FC = () => (
  <PublicLayout>
    <MotionReveal>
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
          Coletamos nome, e-mail e credenciais criptografadas exclusivamente para autenticação, criação de atividades e geração de relatórios pedagógicos. O titular pode solicitar exclusão definitiva da conta nas configurações.
        </p>
      </article>
    </MotionReveal>
  </PublicLayout>
);

export const TermsPage: React.FC = () => (
  <PublicLayout>
    <MotionReveal>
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
    </MotionReveal>
  </PublicLayout>
);

export const HelpPage: React.FC = () => (
  <PublicLayout>
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <MotionReveal>
        <h1 className="font-display text-3xl font-extrabold text-[#102E24]">Central de Ajuda Bayom</h1>
      </MotionReveal>
      <MotionStaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <MotionStaggerItem>
          <MotionCard className="bg-white rounded-xl border border-[#14251E]/15 p-5 space-y-2 h-full">
            <h2 className="font-display font-bold text-lg text-[#102E24]">Como entrar em uma sala</h2>
            <p className="text-sm text-[#14251E]/80">
              Acesse <strong>/jogar</strong>, digite o PIN de 6 dígitos fornecido pelo aplicador ou escaneie o QR Code exibido na sala de espera.
            </p>
          </MotionCard>
        </MotionStaggerItem>
        <MotionStaggerItem>
          <MotionCard className="bg-white rounded-xl border border-[#14251E]/15 p-5 space-y-2 h-full">
            <h2 className="font-display font-bold text-lg text-[#102E24]">Reconexão em queda de internet</h2>
            <p className="text-sm text-[#14251E]/80">
              Se o celular perder sinal momentaneamente, o participante recupera sua pontuação e a pergunta atual ao reconectar na mesma aba ou dispositivo.
            </p>
          </MotionCard>
        </MotionStaggerItem>
      </MotionStaggerGrid>
    </section>
  </PublicLayout>
);
