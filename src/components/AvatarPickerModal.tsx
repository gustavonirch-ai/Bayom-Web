import React, { useMemo, useState } from 'react';
import { Check, Search, Upload, X } from 'lucide-react';
import {
  AVATAR_ANIMALS,
  AVATAR_CATEGORIES,
  AVATAR_STYLES,
  AVATAR_THEMES,
  BAYOM_AVATARS,
  type AnimalSpecies,
  type AvatarCategory,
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
  allowCustomUpload?: boolean;
}

// Re-encode uploaded image via Canvas to strip EXIF metadata and enforce privacy
async function stripImageMetadata(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao processar imagem.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  open,
  selectedId,
  onSelect,
  onClose,
  allowCustomUpload = false,
}) => {
  const [search, setSearch] = useState('');
  const [animal, setAnimal] = useState<AnimalSpecies | 'Todos'>('Todos');
  const [style, setStyle] = useState<AvatarStyle | 'Todos'>('Todos');
  const [category, setCategory] = useState<AvatarCategory | 'Todas'>('Todas');
  const [theme, setTheme] = useState<AvatarTheme | 'Todos'>('Todos');
  const [previewAvatar, setPreviewAvatar] = useState<BayomAvatar>(
    () => BAYOM_AVATARS.find((a) => a.id === selectedId) || BAYOM_AVATARS[0],
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BAYOM_AVATARS.filter((a) => {
      if (animal !== 'Todos' && a.animal !== animal) return false;
      if (style !== 'Todos' && a.style !== style) return false;
      if (category !== 'Todas' && a.category !== category) return false;
      if (theme !== 'Todos' && a.theme !== theme) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.style.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, animal, style, category, theme]);

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Envie apenas imagens PNG, JPG ou WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('A imagem deve ter no máximo 2 MB.');
      return;
    }
    try {
      const cleanDataUrl = await stripImageMetadata(file);
      onSelect(previewAvatar.id, cleanDataUrl);
      onClose();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E24]/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Selecionar avatar da equipe"
    >
      <div className="flex flex-col w-full max-w-5xl max-h-[92vh] rounded-xl bg-[#F5F5EB] border border-[#14251E]/15 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#14251E]/10">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#14251E]">
              Biblioteca de Mascotes Bayom
            </h2>
            <p className="text-xs sm:text-sm text-[#14251E]/70">
              50 ilustrações originais em 10 espécies · Filtre por animal, estilo, tema ou categoria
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
        <div className="p-4 bg-white border-b border-[#14251E]/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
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
            value={category}
            onChange={(e) => setCategory(e.target.value as AvatarCategory | 'Todas')}
            aria-label="Filtrar por categoria"
            className="px-3 py-2 text-sm rounded-lg border border-[#14251E]/20 bg-white"
          >
            <option value="Todas">Todas as categorias</option>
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
                        {av.style}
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
              <div className="p-4 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10">
                <AvatarIllustration avatarId={previewAvatar.id} size={140} />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#14251E]">
                {previewAvatar.name}
              </h3>
              <p className="mt-1 text-xs text-[#14251E]/70">
                {previewAvatar.animal} · {previewAvatar.style} · {previewAvatar.theme}
              </p>
              <p className="mt-0.5 text-xs text-[#14251E]/60">
                {previewAvatar.category} · Expressão {previewAvatar.expression}
              </p>

              {allowCustomUpload && (
                <div className="mt-5 w-full pt-4 border-t border-[#14251E]/10">
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg border border-dashed border-[#235C41]/50 text-xs font-semibold text-[#235C41] hover:bg-[#C5E5A0]/20 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Enviar imagem própria (metadados removidos)
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                  {uploadError && (
                    <p className="mt-1.5 text-xs text-red-700">{uploadError}</p>
                  )}
                </div>
              )}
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
      </div>
    </div>
  );
};
