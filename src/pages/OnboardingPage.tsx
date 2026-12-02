import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, FilePlus2 } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { BAYOM_EASE } from '../components/MotionPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { BAYOM_TEMPLATES } from '../data/templates';
import { apiRequest } from '../lib/api';

export const OnboardingPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [usageContext, setUsageContext] = useState('Aulas presenciais em escola');
  const [goal, setGoal] = useState('Revisar conteúdos com quizzes ao vivo');
  const [saving, setSaving] = useState(false);

  const finishOnboarding = async (nextRoute: string) => {
    setSaving(true);
    try {
      await apiRequest('/api/auth/onboarding', {
        method: 'POST',
        body: JSON.stringify({ goal: `${usageContext} — ${goal}` }),
      });
      await refreshUser();
      navigate(nextRoute);
    } finally {
      setSaving(false);
    }
  };

  const handleUseTemplate = async (templateId: string) => {
    setSaving(true);
    try {
      await apiRequest('/api/auth/onboarding', {
        method: 'POST',
        body: JSON.stringify({ goal: `${usageContext} — ${goal}` }),
      });
      const template=BAYOM_TEMPLATES.find(t=>t.id===templateId);
      if(!template)throw new Error('Modelo não encontrado.');
      const res=await apiRequest<{activity:{id:string}}>('/api/activities',{method:'POST',body:JSON.stringify({...template,rankingEnabled:true,speedBonusEnabled:false,slides:template.slides.map((s,orderIndex)=>({...s,orderIndex}))})});
      await refreshUser();
      navigate(`/app/atividades/${res.activity.id}/editor`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5EB] text-[#14251E] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <BrandMark variant="dark" size={28} />
          <button
            type="button"
            disabled={saving}
            onClick={() => finishOnboarding('/app')}
            className="text-xs font-semibold text-[#235C41] hover:underline cursor-pointer"
          >
            Ignorar e ir ao painel
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: BAYOM_EASE }}
          className="bg-white rounded-2xl border border-[#14251E]/15 p-6 sm:p-8 space-y-7"
        >
          <div>
            <p className="text-xs font-semibold text-[#235C41]">Configuração inicial</p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-[#102E24]">
              Como você pretende utilizar o Bayom?
            </h1>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-semibold text-[#102E24]">
              1. Contexto de aplicação
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                'Aulas presenciais em escola',
                'Ensino superior ou cursos',
                'Treinamentos e oficinas',
                'Eventos e feiras educativas',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setUsageContext(opt)}
                  className={`p-3 rounded-xl border text-left text-sm font-semibold cursor-pointer ${
                    usageContext === opt
                      ? 'bg-[#235C41] text-white border-[#102E24]'
                      : 'bg-[#F5F5EB]/60 text-[#14251E] border-[#14251E]/15'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-semibold text-[#102E24]">
              2. Objetivo principal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                'Revisar conteúdos com quizzes ao vivo',
                'Engajar turmas com competições em equipe',
                'Coletar opiniões com enquetes e nuvens',
                'Aplicar diagnósticos rápidos sem ranking',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setGoal(opt)}
                  className={`p-3 rounded-xl border text-left text-sm font-semibold cursor-pointer ${
                    goal === opt
                      ? 'bg-[#235C41] text-white border-[#102E24]'
                      : 'bg-[#F5F5EB]/60 text-[#14251E] border-[#14251E]/15'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#14251E]/10">
            <p className="text-sm font-semibold text-[#102E24]">
              3. Como deseja começar?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => finishOnboarding('/app/atividades/nova')}
                className="p-4 rounded-xl bg-[#102E24] text-white text-left space-y-1.5 hover:bg-[#235C41] transition-colors cursor-pointer"
              >
                <FilePlus2 className="w-5 h-5 text-[#C5E5A0]" />
                <p className="font-display font-bold text-base">Criar minha primeira atividade</p>
                <p className="text-xs text-white/75">Abrir editor completo do zero</p>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleUseTemplate(BAYOM_TEMPLATES[0].id)}
                className="p-4 rounded-xl bg-[#F5F5EB] border border-[#14251E]/15 text-left space-y-1.5 hover:border-[#235C41] transition-colors cursor-pointer"
              >
                <BookOpen className="w-5 h-5 text-[#235C41]" />
                <p className="font-display font-bold text-base text-[#102E24]">
                  Usar modelo: {BAYOM_TEMPLATES[0].title}
                </p>
                <p className="text-xs text-[#14251E]/75">Clonar e personalizar agora</p>
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => finishOnboarding('/app')}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl border border-[#14251E]/20 text-sm font-semibold hover:bg-[#F5F5EB] cursor-pointer"
          >
            Ir para visão geral do painel
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>
    </div>
  );
};
