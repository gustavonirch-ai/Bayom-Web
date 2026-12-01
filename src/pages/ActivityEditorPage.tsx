import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Cpu,
  Eye,
  Play,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { BAYOM_EASE, BAYOM_SNAPPY_SPRING, BAYOM_SPRING } from '../components/MotionPrimitives';
import { apiRequest } from '../lib/api';
import type { Activity, CompetitionMode, MatchingPair, Slide, SlideType } from '../types/bayom';

type DraftSlide = Omit<Slide, 'id' | 'activityId'> & { id?: string };

interface DraftActivity {
  title: string;
  description: string;
  theme: Activity['theme'];
  competitionMode: CompetitionMode;
  speedBonusEnabled: boolean;
  rankingEnabled: boolean;
  slides: DraftSlide[];
}

const SLIDE_TYPE_LABELS: Record<SlideType, string> = {
  multiple_choice: 'Quiz múltipla escolha',
  true_false: 'Verdadeiro ou falso',
  poll: 'Enquete',
  word_cloud: 'Nuvem de palavras',
  open_question: 'Pergunta aberta',
  scale: 'Escala de avaliação',
  info: 'Slide informativo',
  ordering: 'Ordenação',
  matching: 'Associação',
};

function createBlankSlide(type: SlideType, orderIndex: number): DraftSlide {
  if (type === 'true_false') {
    return {
      orderIndex,
      type,
      title: 'Nova afirmação verdadeiro ou falso',
      body: '',
      imageUrl: null,
      timeLimitSec: 25,
      points: 100,
      options: [
        { id: 'true', text: 'Verdadeiro' },
        { id: 'false', text: 'Falso' },
      ],
      correctAnswer: 'true',
      explanation: '',
      scaleMin: 1,
      scaleMax: 5,
    };
  }
  if (type === 'ordering') {
    return {
      orderIndex,
      type,
      title: 'Ordene os itens na sequência correta',
      body: '',
      imageUrl: null,
      timeLimitSec: 35,
      points: 100,
      options: [
        { id: 'i1', text: 'Etapa 1' },
        { id: 'i2', text: 'Etapa 2' },
        { id: 'i3', text: 'Etapa 3' },
      ],
      correctAnswer: ['i1', 'i2', 'i3'],
      explanation: '',
      scaleMin: 1,
      scaleMax: 5,
    };
  }
  if (type === 'matching') {
    const pairs: MatchingPair[] = [
      { id: 'p1', left: 'Conceito A', right: 'Definição A' },
      { id: 'p2', left: 'Conceito B', right: 'Definição B' },
    ];
    return {
      orderIndex,
      type,
      title: 'Associe os conceitos correspondentes',
      body: '',
      imageUrl: null,
      timeLimitSec: 40,
      points: 100,
      options: [],
      correctAnswer: pairs,
      explanation: '',
      scaleMin: 1,
      scaleMax: 5,
    };
  }
  if (type === 'poll') {
    return {
      orderIndex,
      type,
      title: 'Nova enquete para a turma',
      body: '',
      imageUrl: null,
      timeLimitSec: 30,
      points: 0,
      options: [
        { id: 'a', text: 'Primeira opção' },
        { id: 'b', text: 'Segunda opção' },
      ],
      correctAnswer: null,
      explanation: '',
      scaleMin: 1,
      scaleMax: 5,
    };
  }
  if (type === 'word_cloud' || type === 'open_question' || type === 'scale' || type === 'info') {
    return {
      orderIndex,
      type,
      title:
        type === 'info'
          ? 'Título do slide informativo'
          : type === 'scale'
            ? 'Avalie de 1 a 5 seu nível de confiança'
            : 'Escreva sua resposta',
      body: '',
      imageUrl: null,
      timeLimitSec: 30,
      points: 0,
      options: [],
      correctAnswer: null,
      explanation: '',
      scaleMin: 1,
      scaleMax: 5,
    };
  }
  return {
    orderIndex,
    type: 'multiple_choice',
    title: 'Nova pergunta de múltipla escolha',
    body: '',
    imageUrl: null,
    timeLimitSec: 30,
    points: 100,
    options: [
      { id: 'a', text: 'Alternativa A' },
      { id: 'b', text: 'Alternativa B' },
      { id: 'c', text: 'Alternativa C' },
      { id: 'd', text: 'Alternativa D' },
    ],
    correctAnswer: 'a',
    explanation: '',
    scaleMin: 1,
    scaleMax: 5,
  };
}

export const ActivityEditorPage: React.FC = () => {
  const { id: paramId } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [activityId, setActivityId] = useState<string | null>(paramId || null);
  const [draft, setDraft] = useState<DraftActivity>({
    title: 'Nova atividade interativa',
    description: '',
    theme: 'floresta',
    competitionMode: 'individual',
    speedBonusEnabled: false,
    rankingEnabled: true,
    slides: [createBlankSlide('multiple_choice', 0)],
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [mobileTab, setMobileTab] = useState<'slides' | 'editor' | 'props'>('editor');
  const [saveState, setSaveState] = useState<'salvo' | 'salvando' | 'erro'>('salvo');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Undo / Redo stacks
  const [undoStack, setUndoStack] = useState<DraftActivity[]>([]);
  const [redoStack, setRedoStack] = useState<DraftActivity[]>([]);

  // Gemini AI Drawer
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiGrade, setAiGrade] = useState('8º Ano');
  const [aiCount, setAiCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState<'basico' | 'intermediario' | 'avancado'>('intermediario');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreviewSlides, setAiPreviewSlides] = useState<DraftSlide[] | null>(null);

  const hydratedRef = useRef(false);
  const autoSaveTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!paramId) {
      hydratedRef.current = true;
      return;
    }
    apiRequest<{ activity: Activity }>(`/api/activities/${paramId}`)
      .then((res) => {
        const a = res.activity;
        setActivityId(a.id);
        setDraft({
          title: a.title,
          description: a.description,
          theme: a.theme,
          competitionMode: a.competitionMode,
          speedBonusEnabled: a.speedBonusEnabled,
          rankingEnabled: a.rankingEnabled,
          slides:
            a.slides && a.slides.length > 0
              ? a.slides
              : [createBlankSlide('multiple_choice', 0)],
        });
        hydratedRef.current = true;
      })
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar editor.'));
  }, [paramId]);

  const persistActivity = async (dataToSave: DraftActivity): Promise<string | null> => {
    setSaveState('salvando');
    setErrorMsg(null);
    try {
      const payload = {
        ...dataToSave,
        slides: dataToSave.slides.map((s, idx) => ({ ...s, orderIndex: idx })),
      };
      if (!activityId) {
        const res = await apiRequest<{ activity: Activity }>('/api/activities', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setActivityId(res.activity.id);
        navigate(`/app/atividades/${res.activity.id}/editor`, { replace: true });
        setSaveState('salvo');
        return res.activity.id;
      } else {
        await apiRequest<{ activity: Activity }>(`/api/activities/${activityId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSaveState('salvo');
        return activityId;
      }
    } catch (err) {
      setSaveState('erro');
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar.');
      return null;
    }
  };

  const updateDraft = (updater: (prev: DraftActivity) => DraftActivity) => {
    setDraft((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-19), prev]);
      setRedoStack([]);
      if (hydratedRef.current) {
        if (autoSaveTimer.current) window.clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = window.setTimeout(() => {
          persistActivity(next);
        }, 900);
      }
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, draft]);
    setDraft(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, draft]);
    setDraft(next);
  };

  const activeSlide = draft.slides[selectedIdx] || draft.slides[0];

  const updateActiveSlide = (patch: Partial<DraftSlide>) => {
    updateDraft((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) => (i === selectedIdx ? { ...s, ...patch } : s)),
    }));
  };

  const handleAddSlide = (type: SlideType) => {
    updateDraft((prev) => {
      const nextSlides = [...prev.slides, createBlankSlide(type, prev.slides.length)];
      return { ...prev, slides: nextSlides };
    });
    setSelectedIdx(draft.slides.length);
    setMobileTab('editor');
  };

  const handleDuplicateSlide = (idx: number) => {
    const src = draft.slides[idx];
    if (!src) return;
    updateDraft((prev) => {
      const copy: DraftSlide = { ...structuredClone(src), id: undefined };
      const nextSlides = [...prev.slides];
      nextSlides.splice(idx + 1, 0, copy);
      return { ...prev, slides: nextSlides };
    });
    setSelectedIdx(idx + 1);
  };

  const handleDeleteSlide = (idx: number) => {
    if (draft.slides.length <= 1) return;
    updateDraft((prev) => ({
      ...prev,
      slides: prev.slides.filter((_, i) => i !== idx),
    }));
    setSelectedIdx(Math.max(0, idx - 1));
  };

  const handleMoveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.slides.length) return;
    updateDraft((prev) => {
      const arr = [...prev.slides];
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, slides: arr };
    });
    setSelectedIdx(target);
  };

  const handlePresentNow = async () => {
    const savedId = await persistActivity(draft);
    if (!savedId) return;
    const res = await apiRequest<{ sessionId: string }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ activityId: savedId }),
    });
    navigate(`/app/apresentar/${res.sessionId}`);
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await apiRequest<{ slides: DraftSlide[] }>('/api/ai/generate-quiz', {
        method: 'POST',
        body: JSON.stringify({
          topic: aiTopic,
          gradeLevel: aiGrade,
          questionCount: aiCount,
          difficulty: aiDifficulty,
          includeExplanations: true,
        }),
      });
      setAiPreviewSlides(
        res.slides.map((s, idx) => ({
          ...s,
          orderIndex: draft.slides.length + idx,
          imageUrl: null,
          scaleMin: 1,
          scaleMax: 5,
        })),
      );
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao gerar com IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const approveAiSlides = () => {
    if (!aiPreviewSlides) return;
    updateDraft((prev) => ({
      ...prev,
      slides: [...prev.slides, ...aiPreviewSlides],
    }));
    setAiPreviewSlides(null);
    setAiOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F5EB] text-[#14251E] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#14251E]/10 px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Link
            to="/app/atividades"
            className="p-2 rounded-lg border border-[#14251E]/15 hover:bg-[#F5F5EB] shrink-0"
            aria-label="Voltar às atividades"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => updateDraft((p) => ({ ...p, title: e.target.value }))}
            aria-label="Título da atividade"
            className="font-display font-bold text-base sm:text-lg text-[#102E24] bg-transparent border-b border-transparent focus:border-[#235C41] px-1 py-0.5 min-w-0 flex-1"
          />
          <span className="hidden sm:inline text-xs text-[#14251E]/60 shrink-0">
            {saveState === 'salvando'
              ? 'Salvando...'
              : saveState === 'erro'
                ? 'Erro ao salvar'
                : 'Salvo'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="p-2 rounded-lg border border-[#14251E]/15 disabled:opacity-35 hover:bg-[#F5F5EB]"
            aria-label="Desfazer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="p-2 rounded-lg border border-[#14251E]/15 disabled:opacity-35 hover:bg-[#F5F5EB]"
            aria-label="Refazer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#235C41]/30 text-[#235C41] text-xs font-semibold hover:bg-[#C5E5A0]/25 cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Assistente IA</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold hover:bg-[#F5F5EB] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prévia</span>
          </button>
          <button
            type="button"
            onClick={() => persistActivity(draft)}
            className="px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold hover:bg-[#F5F5EB] cursor-pointer"
          >
            Salvar
          </button>
          <button
            type="button"
            onClick={handlePresentNow}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs font-bold hover:bg-[#102E24] cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Apresentar
          </button>
        </div>
      </header>

      {errorMsg && (
        <div role="alert" className="mx-4 mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="lg:hidden grid grid-cols-3 bg-white border-b border-[#14251E]/10 text-xs font-semibold">
        {(
          [
            { id: 'slides', label: `Slides (${draft.slides.length})` },
            { id: 'editor', label: 'Pergunta' },
            { id: 'props', label: 'Configurações' },
          ] as const
        ).map((t) => {
          const active = mobileTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setMobileTab(t.id)}
              className={`relative py-3 cursor-pointer ${
                active ? 'text-[#235C41]' : 'text-[#14251E]/65'
              }`}
            >
              {t.label}
              {active && (
                <motion.span
                  layoutId="editor-mobile-tab"
                  transition={BAYOM_SNAPPY_SPRING}
                  className="absolute bottom-0 inset-x-3 h-0.5 bg-[#235C41] rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* 3-Column Editor Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT: Slides List */}
        <aside
          className={`lg:col-span-3 bg-white border-r border-[#14251E]/10 p-4 space-y-3 overflow-y-auto ${
            mobileTab === 'slides' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#14251E]/70">
              Slides ({draft.slides.length})
            </h2>
            <button
              type="button"
              onClick={() => handleAddSlide('multiple_choice')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#235C41] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar
            </button>
          </div>

          <div className="space-y-2">
            {draft.slides.map((s, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setSelectedIdx(idx);
                  setMobileTab('editor');
                }}
                className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                  idx === selectedIdx
                    ? 'bg-[#F5F5EB] border-[#235C41]'
                    : 'bg-white border-[#14251E]/12 hover:border-[#235C41]/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#235C41] font-semibold">
                  <span>
                    {idx + 1}. {SLIDE_TYPE_LABELS[s.type]}
                  </span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handleMoveSlide(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded hover:bg-white disabled:opacity-30"
                      aria-label="Mover slide para cima"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSlide(idx, 1)}
                      disabled={idx === draft.slides.length - 1}
                      className="p-1 rounded hover:bg-white disabled:opacity-30"
                      aria-label="Mover slide para baixo"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateSlide(idx)}
                      className="p-1 rounded hover:bg-white"
                      aria-label="Duplicar slide"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlide(idx)}
                      disabled={draft.slides.length <= 1}
                      className="p-1 rounded hover:bg-red-50 text-red-700 disabled:opacity-30"
                      aria-label="Excluir slide"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#102E24] line-clamp-2">
                  {s.title}
                </p>
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER: Slide Editor */}
        <main
          className={`lg:col-span-6 p-4 sm:p-6 overflow-y-auto ${
            mobileTab === 'editor' ? 'block' : 'hidden lg:block'
          }`}
        >
          <AnimatePresence mode="wait">
            {activeSlide && (
              <motion.div
                key={`slide-editor-${selectedIdx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16, ease: BAYOM_EASE }}
                className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#14251E]/15 p-5 sm:p-7 space-y-5"
              >
              <div>
                <label className="block text-xs font-semibold text-[#14251E]/70 mb-1.5">
                  Pergunta ou título do slide
                </label>
                <textarea
                  rows={2}
                  value={activeSlide.title}
                  onChange={(e) => updateActiveSlide({ title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#14251E]/20 font-display font-bold text-lg text-[#102E24]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14251E]/70 mb-1.5">
                  Texto complementar ou instruções (opcional)
                </label>
                <textarea
                  rows={2}
                  value={activeSlide.body}
                  onChange={(e) => updateActiveSlide({ body: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#14251E]/20 text-sm"
                />
              </div>

              {/* Format-specific controls */}
              {(activeSlide.type === 'multiple_choice' || activeSlide.type === 'poll') && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#102E24]">
                      Alternativas ({activeSlide.options.length}/6)
                    </span>
                    {activeSlide.options.length < 6 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextId = String.fromCharCode(97 + activeSlide.options.length);
                          updateActiveSlide({
                            options: [
                              ...activeSlide.options,
                              { id: nextId, text: `Alternativa ${nextId.toUpperCase()}` },
                            ],
                          });
                        }}
                        className="text-xs font-semibold text-[#235C41] hover:underline cursor-pointer"
                      >
                        + Adicionar alternativa
                      </button>
                    )}
                  </div>

                  {activeSlide.options.map((opt, oIdx) => {
                    const isCorrect =
                      activeSlide.type === 'multiple_choice' &&
                      activeSlide.correctAnswer === opt.id;
                    return (
                      <div key={opt.id} className="flex items-center gap-2">
                        {activeSlide.type === 'multiple_choice' && (
                          <button
                            type="button"
                            onClick={() => updateActiveSlide({ correctAnswer: opt.id })}
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                              isCorrect
                                ? 'bg-[#235C41] text-white border-[#102E24]'
                                : 'bg-[#F5F5EB] text-[#14251E]/50 border-[#14251E]/20'
                            }`}
                            aria-label="Marcar como resposta correta"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) =>
                            updateActiveSlide({
                              options: activeSlide.options.map((o, i) =>
                                i === oIdx ? { ...o, text: e.target.value } : o,
                              ),
                            })
                          }
                          className="flex-1 px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                        />
                        {activeSlide.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveSlide({
                                options: activeSlide.options.filter((_, i) => i !== oIdx),
                              })
                            }
                            className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                            aria-label="Remover alternativa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeSlide.type === 'true_false' && (
                <div className="grid grid-cols-2 gap-3">
                  {(['true', 'false'] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateActiveSlide({ correctAnswer: val })}
                      className={`py-3 rounded-xl border font-bold text-sm cursor-pointer ${
                        activeSlide.correctAnswer === val
                          ? 'bg-[#235C41] text-white border-[#102E24]'
                          : 'bg-[#F5F5EB] text-[#102E24] border-[#14251E]/20'
                      }`}
                    >
                      {val === 'true' ? 'Verdadeiro (Correta)' : 'Falso (Correta)'}
                    </button>
                  ))}
                </div>
              )}

              {activeSlide.type === 'ordering' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Sequência correta (de cima para baixo)</span>
                    {activeSlide.options.length < 6 && (
                      <button
                        type="button"
                        onClick={() => {
                          const id = `ord_${Date.now()}`;
                          const nextOpts = [...activeSlide.options, { id, text: 'Novo item' }];
                          updateActiveSlide({
                            options: nextOpts,
                            correctAnswer: nextOpts.map((o) => o.id),
                          });
                        }}
                        className="text-xs font-semibold text-[#235C41]"
                      >
                        + Item
                      </button>
                    )}
                  </div>
                  {activeSlide.options.map((opt, idx) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold w-5">{idx + 1}.</span>
                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => {
                          const nextOpts = activeSlide.options.map((o, i) =>
                            i === idx ? { ...o, text: e.target.value } : o,
                          );
                          updateActiveSlide({
                            options: nextOpts,
                            correctAnswer: nextOpts.map((o) => o.id),
                          });
                        }}
                        className="flex-1 px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSlide.type === 'matching' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Pares correspondentes</span>
                    <button
                      type="button"
                      onClick={() => {
                        const pairs = Array.isArray(activeSlide.correctAnswer)
                          ? ([...activeSlide.correctAnswer] as MatchingPair[])
                          : [];
                        pairs.push({
                          id: `p_${Date.now()}`,
                          left: 'Novo termo',
                          right: 'Nova definição',
                        });
                        updateActiveSlide({ correctAnswer: pairs });
                      }}
                      className="text-xs font-semibold text-[#235C41]"
                    >
                      + Par
                    </button>
                  </div>
                  {(Array.isArray(activeSlide.correctAnswer)
                    ? (activeSlide.correctAnswer as MatchingPair[])
                    : []
                  ).map((pair, pIdx) => (
                    <div key={pair.id} className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={pair.left}
                        onChange={(e) => {
                          const pairs = [...(activeSlide.correctAnswer as MatchingPair[])];
                          pairs[pIdx] = { ...pair, left: e.target.value };
                          updateActiveSlide({ correctAnswer: pairs });
                        }}
                        className="px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                      />
                      <input
                        type="text"
                        value={pair.right}
                        onChange={(e) => {
                          const pairs = [...(activeSlide.correctAnswer as MatchingPair[])];
                          pairs[pIdx] = { ...pair, right: e.target.value };
                          updateActiveSlide({ correctAnswer: pairs });
                        }}
                        className="px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSlide.type === 'scale' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Mínimo</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={activeSlide.scaleMin}
                      onChange={(e) => updateActiveSlide({ scaleMin: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Máximo</label>
                    <input
                      type="number"
                      min={3}
                      max={10}
                      value={activeSlide.scaleMax}
                      onChange={(e) => updateActiveSlide({ scaleMax: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#14251E]/70 mb-1.5">
                  Explicação exibida após revelação (opcional)
                </label>
                <textarea
                  rows={2}
                  value={activeSlide.explanation}
                  onChange={(e) => updateActiveSlide({ explanation: e.target.value })}
                  placeholder="Ajude os estudantes a entender por que esta é a resposta."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#14251E]/20 text-sm"
                />
              </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* RIGHT: Properties */}
        <aside
          className={`lg:col-span-3 bg-white border-l border-[#14251E]/10 p-4 space-y-5 overflow-y-auto ${
            mobileTab === 'props' ? 'block' : 'hidden lg:block'
          }`}
        >
          {activeSlide && (
            <div className="space-y-4 pb-5 border-b border-[#14251E]/10">
              <h2 className="text-xs font-bold text-[#14251E]/70">Propriedades do slide</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Formato</label>
                <select
                  value={activeSlide.type}
                  onChange={(e) => {
                    const next = createBlankSlide(e.target.value as SlideType, selectedIdx);
                    updateActiveSlide({
                      type: next.type,
                      options: next.options,
                      correctAnswer: next.correctAnswer,
                      points: next.points,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm bg-white"
                >
                  {(Object.keys(SLIDE_TYPE_LABELS) as SlideType[]).map((t) => (
                    <option key={t} value={t}>
                      {SLIDE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tempo (seg)</label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={activeSlide.timeLimitSec}
                    onChange={(e) =>
                      updateActiveSlide({ timeLimitSec: Number(e.target.value) || 30 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pontos</label>
                  <input
                    type="number"
                    min={0}
                    max={2000}
                    step={50}
                    value={activeSlide.points}
                    onChange={(e) => updateActiveSlide({ points: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-xs font-bold text-[#14251E]/70">Configurações da atividade</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Modo de competição</label>
              <select
                value={draft.competitionMode}
                onChange={(e) => {
                  const mode = e.target.value as CompetitionMode;
                  updateDraft((p) => ({
                    ...p,
                    competitionMode: mode,
                    rankingEnabled: mode === 'collaborative' ? false : p.rankingEnabled,
                    speedBonusEnabled: mode === 'collaborative' ? false : p.speedBonusEnabled,
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm bg-white"
              >
                <option value="individual">Individual</option>
                <option value="team">Equipe (1 dispositivo por equipe)</option>
                <option value="multidevice_team">Equipe multidispositivo (código)</option>
                <option value="collaborative">Colaborativo (sem ranking)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Tema visual</label>
              <select
                value={draft.theme}
                onChange={(e) =>
                  updateDraft((p) => ({ ...p, theme: e.target.value as Activity['theme'] }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm bg-white"
              >
                <option value="floresta">Floresta Bayom</option>
                <option value="quadra">Quadra Escolar</option>
                <option value="marfim">Editorial Marfim</option>
                <option value="noturno">Noturno</option>
              </select>
            </div>

            {draft.competitionMode !== 'collaborative' && (
              <div className="space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.rankingEnabled}
                    onChange={(e) =>
                      updateDraft((p) => ({ ...p, rankingEnabled: e.target.checked }))
                    }
                  />
                  Exibir ranking ao vivo
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.speedBonusEnabled}
                    onChange={(e) =>
                      updateDraft((p) => ({ ...p, speedBonusEnabled: e.target.checked }))
                    }
                  />
                  Bônus por velocidade (desativado por padrão)
                </label>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewOpen && activeSlide && (
          <motion.div
            key="preview-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: BAYOM_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/70 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={BAYOM_SPRING}
              className="w-full max-w-lg bg-white rounded-2xl p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#235C41]">
                  Prévia do participante · {SLIDE_TYPE_LABELS[activeSlide.type]}
                </span>
                <button type="button" onClick={() => setPreviewOpen(false)} className="p-1.5 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h3 className="font-display text-xl font-bold text-[#102E24]">{activeSlide.title}</h3>
              {activeSlide.body && <p className="text-sm text-[#14251E]/75">{activeSlide.body}</p>}
              <div className="space-y-2">
                {activeSlide.options.map((o) => (
                  <div key={o.id} className="p-3 rounded-xl bg-[#F5F5EB] text-sm font-semibold">
                    {o.text}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gemini AI Quiz Generator Modal */}
      <AnimatePresence>
        {aiOpen && (
          <motion.div
            key="ai-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: BAYOM_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/70 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={BAYOM_SPRING}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-[#235C41]" />
                  <h2 className="font-display text-lg font-bold text-[#102E24]">
                    Gerador de questões com IA
                  </h2>
                </div>
                <button type="button" onClick={() => setAiOpen(false)} className="p-1.5 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

            {aiError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800">
                {aiError}
              </div>
            )}

            {!aiPreviewSlides ? (
              <form onSubmit={handleGenerateAi} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tema pedagógico</label>
                  <input
                    type="text"
                    required
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Ex.: Sistema Solar para turma do oitavo ano"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#14251E]/20 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Série / Turma</label>
                    <input
                      type="text"
                      value={aiGrade}
                      onChange={(e) => setAiGrade(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Quantidade</label>
                    <input
                      type="number"
                      min={2}
                      max={10}
                      value={aiCount}
                      onChange={(e) => setAiCount(Number(e.target.value) || 5)}
                      className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Dificuldade</label>
                    <select
                      value={aiDifficulty}
                      onChange={(e) =>
                        setAiDifficulty(e.target.value as 'basico' | 'intermediario' | 'avancado')
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#14251E]/20 text-sm bg-white"
                    >
                      <option value="basico">Básico</option>
                      <option value="intermediario">Intermediário</option>
                      <option value="avancado">Avançado</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="w-full py-3 rounded-lg bg-[#235C41] text-white font-semibold text-sm hover:bg-[#102E24] disabled:opacity-60 cursor-pointer"
                >
                  {aiLoading ? 'Gerando sugestões...' : 'Gerar rascunho para revisão'}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-[#235C41]">
                  Revise as questões sugeridas antes de adicionar à sua atividade:
                </p>
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {aiPreviewSlides.map((s, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-[#F5F5EB] space-y-1">
                      <p className="font-semibold text-sm text-[#102E24]">
                        {idx + 1}. {s.title}
                      </p>
                      <p className="text-xs text-[#14251E]/70">
                        {s.options.map((o) => o.text).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAiPreviewSlides(null)}
                    className="flex-1 py-2.5 rounded-lg border border-[#14251E]/20 text-sm font-semibold"
                  >
                    Descartar
                  </button>
                  <button
                    type="button"
                    onClick={approveAiSlides}
                    className="flex-1 py-2.5 rounded-lg bg-[#235C41] text-white text-sm font-semibold"
                  >
                    Aprovar e inserir ({aiPreviewSlides.length})
                  </button>
                </div>
              </div>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
