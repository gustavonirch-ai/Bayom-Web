import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Search, X } from 'lucide-react';
import { BAYOM_EASE, BAYOM_SPRING } from './MotionPrimitives';
import {
  AVATAR_ANIMALS,
  AVATAR_CATEGORIES,
  AVATAR_POSES,
  AVATAR_STYLES,
  AVATAR_THEMES,
  BAYOM_AVATARS,
  type AnimalSpecies,
  type AvatarCategory,
  type AvatarPose,
  type AvatarStyle,
  type AvatarTheme,
  type BayomAvatar,
} from '../data/avatars';
import { AvatarIllustration } from './AvatarIllustration';

interface AvatarPickerModalProps {
  open: boolean;
  selectedId: string;
  onSelect: (avatarId: string, customDataUrl?: string | null) => void;
  onClose: () => void;
}

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  open,
  selectedId,
  onSelect,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [animal, setAnimal] = useState<AnimalSpecies | 'Todos'>('Todos');
  const [style, setStyle] = useState<AvatarStyle | 'Todos'>('Todos');
  const [category, setCategory] = useState<AvatarCategory | 'Todas'>('Todas');
  const [theme, setTheme] = useState<AvatarTheme | 'Todos'>('Todos');
  const [pose, setPose] = useState<AvatarPose | 'Todas'>('Todas');
  const [previewAvatar, setPreviewAvatar] = useState<BayomAvatar>(
    () => BAYOM_AVATARS.find((a) => a.id === selectedId) || BAYOM_AVATARS[50] || BAYOM_AVATARS[0],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BAYOM_AVATARS.filter((a) => {
      if (animal !== 'Todos' && a.animal !== animal) return false;
      if (style !== 'Todos' && a.style !== style) return false;
      if (category !== 'Todas' && a.category !== category) return false;
      if (theme !== 'Todos' && a.theme !== theme) return false;
      if (pose !== 'Todas' && a.pose !== pose) return false;
      if (
        q &&
        !a.name.toLowerCase().includes(q) &&
        !a.style.toLowerCase().includes(q) &&
        !a.theme.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, animal, style, category, theme, pose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="avatar-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: BAYOM_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/70 backdrop-blur-xs p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Selecionar avatar da equipe"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={BAYOM_SPRING}
            className="flex flex-col w-full max-w-5xl max-h-[92vh] rounded-xl bg-[#F5F5EB] border border-[#14251E]/15 overflow-hidden shadow-2xl"
          >
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#14251E]/10">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#14251E]">
              Biblioteca de Mascotes Bayom
            </h2>
            <p className="text-xs sm:text-sm text-[#14251E]/70">
              60 ilustrações em 12 espécies · Poses, animais e temas (Natal, Terror, Espacial, Esportivo)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#F5F5EB] text-[#14251E]"
            aria-label="Fechar biblioteca"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 bg-white border-b border-[#14251E]/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#14251E]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar mascote..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-[#F5F5EB]/50 focus:bg-white"
            />
          </div>
          <select
            value={animal}
            onChange={(e) => setAnimal(e.target.value as AnimalSpecies | 'Todos')}
            aria-label="Filtrar por animal"
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todos">Todos os animais</option>
            {AVATAR_ANIMALS.map((an) => (
              <option key={an} value={an}>
                {an}
              </option>
            ))}
          </select>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as AvatarTheme | 'Todos')}
            aria-label="Filtrar por tema"
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todos">Todos os temas</option>
            {AVATAR_THEMES.map((th) => (
              <option key={th} value={th}>
                {th}
              </option>
            ))}
          </select>
          <select
            value={pose}
            onChange={(e) => setPose(e.target.value as AvatarPose | 'Todas')}
            aria-label="Filtrar por pose"
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todas">Todas as poses</option>
            {AVATAR_POSES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value as AvatarStyle | 'Todos')}
            aria-label="Filtrar por estilo visual"
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todos">Todos os estilos</option>
            {AVATAR_STYLES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AvatarCategory | 'Todas')}
            aria-label="Filtrar por categoria"
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todas">Todas categorias</option>
            {AVATAR_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Main Content: Grid + Enlarged Preview */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-4 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-[#14251E]/10">
                <p className="text-sm font-medium text-[#14251E]">
                  Nenhum mascote corresponde aos filtros combinados.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setAnimal('Todos');
                    setStyle('Todos');
                    setTheme('Todos');
                    setPose('Todas');
                    setCategory('Todas');
                  }}
                  className="mt-3 px-4 py-2 text-xs font-semibold rounded-lg bg-[#235C41] text-white"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {filtered.map((av) => {
                  const isFocused = previewAvatar.id === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setPreviewAvatar(av)}
                      className={`group flex flex-col items-center p-2.5 rounded-xl border text-center transition-transform duration-150 active:scale-95 cursor-pointer ${
                        isFocused
                          ? 'bg-white border-[#235C41] ring-2 ring-[#235C41]'
                          : 'bg-white/80 border-[#14251E]/10 hover:border-[#235C41]/50 hover:bg-white'
                      }`}
                    >
                      <AvatarIllustration avatarId={av.id} size={56} />
                      <span className="mt-1.5 text-xs font-semibold text-[#14251E] leading-tight line-clamp-1">
                        {av.name}
                      </span>
                      <span className="text-[11px] text-[#14251E]/60 leading-tight">
                        {av.theme} · {AVATAR_POSES.find((p) => p.id === av.pose)?.label || av.pose}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Enlarged Preview & Confirm */}
          <div className="lg:col-span-4 p-5 bg-white border-t lg:border-t-0 lg:border-l border-[#14251E]/10 flex flex-col justify-between gap-4">
            <div className="flex flex-col items-center text-center">
              <motion.div
                key={previewAvatar.id}
                initial={{ opacity: 0.7, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.16, ease: BAYOM_EASE }}
                className="p-4 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10"
              >
                <AvatarIllustration avatarId={previewAvatar.id} size={140} />
              </motion.div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#14251E]">
                {previewAvatar.name}
              </h3>
              <p className="mt-1 text-xs text-[#14251E]/70">
                {previewAvatar.animal} · {previewAvatar.style} · Tema {previewAvatar.theme}
              </p>
              <p className="mt-0.5 text-xs text-[#14251E]/60">
                Pose: {AVATAR_POSES.find((p) => p.id === previewAvatar.pose)?.label || previewAvatar.pose} · Expressão{' '}
                {previewAvatar.expression}
              </p>
              <p className="mt-3 text-[11px] font-semibold text-[#235C41]">
                Ilustração oficial da biblioteca Bayom
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-lg border border-[#14251E]/20 text-sm font-semibold text-[#14251E] hover:bg-[#F5F5EB]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelect(previewAvatar.id, null);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#235C41] text-sm font-semibold text-white hover:bg-[#102E24] transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Confirmar
              </button>
            </div>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
