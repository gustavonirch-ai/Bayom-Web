const collections = [
  { folder: 'classicos', theme: 'Clássicos', animals: ['pato', 'gato', 'sapo', 'raposa', 'coelho', 'urso', 'tigre', 'panda', 'porquinho', 'coruja'] },
  { folder: 'natal', theme: 'Natal', animals: ['sapo', 'raposa', 'coelho', 'urso', 'tigre', 'panda', 'porquinho', 'coruja', 'coala', 'guaxinim'] },
  { folder: 'terror', theme: 'Terror', animals: ['pato', 'gato', 'coelho', 'urso', 'tigre', 'panda', 'porquinho', 'coruja', 'coala', 'guaxinim'] },
  { folder: 'esportes', theme: 'Esportes', animals: ['pato', 'gato', 'sapo', 'raposa', 'tigre', 'panda', 'porquinho', 'coruja', 'coala', 'guaxinim'] },
  { folder: 'aventura', theme: 'Aventura', animals: ['pato', 'gato', 'sapo', 'raposa', 'coelho', 'urso', 'porquinho', 'coruja', 'coala', 'guaxinim'] },
];

export const BAYOM_AVATARS = collections.flatMap(({ folder, theme, animals }) =>
  animals.map((slug) => {
    const animal = slug.charAt(0).toUpperCase() + slug.slice(1);
    const category = ['pato', 'coruja'].includes(slug) ? 'Aves' : slug === 'sapo' ? 'Anfíbios' : 'Mamíferos';
    const style = folder === 'classicos' ? 'Clássico' : 'Temático';
    return { id: folder + '-' + slug, animal, name: animal + ' · ' + theme, category, style, theme,
      image: '/images/equipes/' + folder + '/' + slug + '.webp' };
  })
);
export type BayomAvatar = (typeof BAYOM_AVATARS)[number];
export type AnimalSpecies = BayomAvatar['animal'];
export type AvatarStyle = BayomAvatar['style'];
export type AvatarCategory = BayomAvatar['category'];
export type AvatarTheme = BayomAvatar['theme'];
export const AVATAR_ANIMALS = [...new Set(BAYOM_AVATARS.map(a => a.animal))].sort();
export const AVATAR_CATEGORIES = [...new Set(BAYOM_AVATARS.map(a => a.category))];
export const AVATAR_STYLES = [...new Set(BAYOM_AVATARS.map(a => a.style))];
export const AVATAR_THEMES = collections.map(c => c.theme);
export function getAvatarById(id?: string | null) {
  const exact = BAYOM_AVATARS.find(a => a.id === id);
  if (exact) return exact;
  const legacy = /^av-(\d+)(?:-([a-z]+)-\d+)?$/.exec(id ?? '');
  if (legacy) {
    return BAYOM_AVATARS.find(a => a.animal.toLowerCase() === legacy[2])
      ?? BAYOM_AVATARS[Number(legacy[1]) - 1] ?? BAYOM_AVATARS[0];
  }
  return BAYOM_AVATARS[0];
}
