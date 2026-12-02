export type UserRole = 'aluno' | 'aplicador' | 'gestor' | 'admin';
export type PlanId = 'free' | 'pro' | 'escola';

export type SlideType =
  | 'multiple_choice'
  | 'true_false'
  | 'poll'
  | 'word_cloud'
  | 'open_question'
  | 'scale'
  | 'info'
  | 'ordering'
  | 'matching';

export type CompetitionMode =
  | 'individual'
  | 'team'
  | 'multidevice_team'
  | 'collaborative';

export type SessionStatus =
  | 'lobby'
  | 'countdown'
  | 'question'
  | 'paused'
  | 'reveal'
  | 'leaderboard'
  | 'finished';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  canAccessPanel?: boolean;
  canUploadCustomAvatar?: boolean;
  plan: PlanId;
  organizationId: string | null;
  onboardingCompleted: boolean;
  onboardingGoal: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  plan: PlanId;
  maxHosts: number;
  allowCustomAvatarUpload: boolean;
  createdAt: string;
}

export interface SlideOption {
  id: string;
  text: string;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface Slide {
  id: string;
  activityId: string;
  orderIndex: number;
  type: SlideType;
  title: string;
  body: string;
  imageUrl: string | null;
  timeLimitSec: number;
  points: number;
  options: SlideOption[];
  correctAnswer: string[] | string | MatchingPair[] | boolean | null;
  explanation: string;
  scaleMin: number;
  scaleMax: number;
}

export interface Activity {
  id: string;
  ownerId: string;
  organizationId: string | null;
  title: string;
  description: string;
  theme: 'floresta' | 'quadra' | 'marfim' | 'noturno';
  competitionMode: CompetitionMode;
  speedBonusEnabled: boolean;
  rankingEnabled: boolean;
  archived: boolean;
  slidesCount?: number;
  slides?: Slide[];
  createdAt: string;
  updatedAt: string;
}

export interface SessionParticipant {
  id: string;
  sessionId: string;
  nickname: string;
  avatarId: string;
  customAvatarDataUrl?: string | null;
  teamId: string | null;
  teamName: string | null;
  teamCode: string | null;
  score: number;
  streak: number;
  connected: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export interface PublicSlideView {
  id: string;
  orderIndex: number;
  type: SlideType;
  title: string;
  body: string;
  imageUrl: string | null;
  timeLimitSec: number;
  points: number;
  options: SlideOption[];
  matchingRightPool?: string[];
  scaleMin: number;
  scaleMax: number;
}

export interface LiveSessionPublicState {
  demoMode?: boolean;
  feedbackDelivery?: 'none' | 'pending' | 'sending' | 'sent' | 'failed';
  sessionId: string;
  pin: string;
  activityTitle: string;
  theme: Activity['theme'];
  competitionMode: CompetitionMode;
  speedBonusEnabled: boolean;
  rankingEnabled: boolean;
  status: SessionStatus;
  locked: boolean;
  currentSlideIndex: number;
  totalSlides: number;
  currentSlide: PublicSlideView | null;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  remainingMsWhenPaused: number | null;
  serverNow: number;
  answersCount: number;
  participants: SessionParticipant[];
  revealData: {
    correctAnswer: unknown;
    explanation: string;
    distribution: Record<string, number>;
    wordCloud: { word: string; count: number }[];
    openResponses: { id: string; nickname: string; text: string }[];
    scaleAverage: number | null;
  } | null;
  leaderboard: Array<{
    rank: number;
    id: string;
    name: string;
    avatarId: string;
    customAvatarDataUrl?: string | null;
    score: number;
    deltaRank: number;
  }>;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  audience: string;
  priceMonthlyCents: number;
  priceLabel: string;
  maxActiveActivities: number;
  maxTeamsPerSession: number;
  maxQuestionsPerActivity: number;
  aiMonthlyLimit: number;
  maxHosts: number;
  features: string[];
}

export interface SessionReportSummary {
  sessionId: string;
  pin: string;
  activityId: string;
  activityTitle: string;
  status: SessionStatus;
  startedAt: string;
  finishedAt: string | null;
  durationSec: number;
  participantsCount: number;
  totalAnswers: number;
  accuracyRate: number;
  slides: Array<{
    slideId: string;
    title: string;
    type: SlideType;
    answersCount: number;
    correctCount: number;
    accuracyRate: number;
    avgResponseMs: number;
    distribution: Record<string, number>;
  }>;
  leaderboard: Array<{
    participantId: string;
    nickname: string;
    avatarId: string;
    teamName: string | null;
    score: number;
    correctCount: number;
    answeredCount: number;
  }>;
}
