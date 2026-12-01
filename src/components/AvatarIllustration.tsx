import React from 'react';
import { getAvatarById } from '../data/avatars';

interface AvatarIllustrationProps {
  avatarId?: string | null;
  customDataUrl?: string | null;
  size?: number;
  className?: string;
}

export const AvatarIllustration: React.FC<AvatarIllustrationProps> = ({
  avatarId,
  customDataUrl,
  size = 64,
  className = '',
}) => {
  if (customDataUrl && (customDataUrl.startsWith('data:image/png') || customDataUrl.startsWith('data:image/jpeg') || customDataUrl.startsWith('data:image/webp'))) {
    return (
      <img
        src={customDataUrl}
        alt="Avatar da equipe"
        width={size}
        height={size}
        className={`rounded-xl object-cover border border-[#14251E]/15 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const avatar = getAvatarById(avatarId);
  return <img src={avatar.image} alt={avatar.name} width={size} height={size}
    className={`rounded-xl object-cover ${className}`} style={{ width: size, height: size }} />;
};
