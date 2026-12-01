import type { PlanDefinition, PlanId } from '../types/bayom';

// Initial commercial proposal; paid limits require load testing before launch.
export const BAYOM_PLANS: PlanDefinition[] = [
  {
    id: 'free', name: 'Free', audience: 'Para começar', priceMonthlyCents: 0,
    priceLabel: 'R$ 0/mês', maxActiveActivities: 3, maxTeamsPerSession: 15,
    maxQuestionsPerActivity: 20, aiMonthlyLimit: 3, maxHosts: 1,
    features: ['3 atividades ativas', 'Até 15 equipes por sessão', '20 perguntas por atividade', 'Biblioteca de mascotes'],
  },
  {
    id: 'pro', name: 'Pro', audience: 'Para aplicadores', priceMonthlyCents: 2990,
    priceLabel: 'R$ 29,90/mês', maxActiveActivities: 50, maxTeamsPerSession: 100,
    maxQuestionsPerActivity: 50, aiMonthlyLimit: 30, maxHosts: 1,
    features: ['50 atividades ativas', 'Até 100 equipes por sessão', '50 perguntas por atividade', 'Relatórios e biblioteca completa'],
  },
  {
    id: 'escola', name: 'Escola', audience: 'Para instituições', priceMonthlyCents: 9990,
    priceLabel: 'R$ 99,90/mês', maxActiveActivities: 200, maxTeamsPerSession: 200,
    maxQuestionsPerActivity: 100, aiMonthlyLimit: 100, maxHosts: 10,
    features: ['200 atividades ativas', 'Até 200 equipes por sessão', '100 perguntas por atividade', 'Até 10 aplicadores', 'Gestão institucional'],
  },
];

export function getPlanDefinition(id: PlanId): PlanDefinition {
  return BAYOM_PLANS.find(plan => plan.id === id) ?? BAYOM_PLANS[0];
}
