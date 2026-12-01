import React from 'react';
import { getAvatarById, type BayomAvatar } from '../data/avatars';

interface AvatarIllustrationProps {
  avatarId?: string | null;
  customDataUrl?: string | null;
  size?: number;
  className?: string;
}

function renderBackdropShape(avatar: BayomAvatar) {
  switch (avatar.silhouette) {
    case 'escudo':
      return (
        <path
          d="M12 10H88V54C88 74 50 92 50 92C50 92 12 74 12 54V10Z"
          fill={avatar.bgColor}
          stroke={avatar.accentColor}
          strokeWidth="3"
        />
      );
    case 'hexagono':
      return (
        <polygon
          points="50,6 90,28 90,72 50,94 10,72 10,28"
          fill={avatar.bgColor}
          stroke={avatar.accentColor}
          strokeWidth="3"
        />
      );
    case 'diamante':
      return (
        <rect
          x="16"
          y="16"
          width="68"
          height="68"
          rx="14"
          transform="rotate(45 50 50)"
          fill={avatar.bgColor}
          stroke={avatar.accentColor}
          strokeWidth="3"
        />
      );
    case 'quadrado':
      return (
        <rect
          x="8"
          y="8"
          width="84"
          height="84"
          rx="20"
          fill={avatar.bgColor}
          stroke={avatar.accentColor}
          strokeWidth="3"
        />
      );
    default:
      return (
        <circle
          cx="50"
          cy="50"
          r="44"
          fill={avatar.bgColor}
          stroke={avatar.accentColor}
          strokeWidth="3"
        />
      );
  }
}

function renderEars(avatar: BayomAvatar) {
  const { animal, primaryColor, secondaryColor } = avatar;
  switch (animal) {
    case 'Raposa':
    case 'Gato':
      return (
        <g>
          <polygon points="24,42 26,16 42,32" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="76,42 74,16 58,32" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="27,37 28,22 38,32" fill={secondaryColor} />
          <polygon points="73,37 72,22 62,32" fill={secondaryColor} />
        </g>
      );
    case 'Lobo':
      return (
        <g>
          <polygon points="23,44 21,14 41,30" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="77,44 79,14 59,30" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="27,37 25,21 36,30" fill={secondaryColor} />
          <polygon points="73,37 75,21 64,30" fill={secondaryColor} />
        </g>
      );
    case 'Coelho':
      return (
        <g>
          <rect x="29" y="8" width="13" height="32" rx="6.5" transform="rotate(-10 35 24)" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" />
          <rect x="58" y="8" width="13" height="32" rx="6.5" transform="rotate(10 64 24)" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" />
          <rect x="32.5" y="13" width="6" height="20" rx="3" transform="rotate(-10 35 24)" fill="#E6B8A2" />
          <rect x="61.5" y="13" width="6" height="20" rx="3" transform="rotate(10 64 24)" fill="#E6B8A2" />
        </g>
      );
    case 'Leão':
      return (
        <g>
          <circle cx="50" cy="52" r="29" fill="#8C531E" stroke="#102E24" strokeWidth="2.5" />
          <circle cx="29" cy="30" r="7" fill={primaryColor} stroke="#102E24" strokeWidth="2.2" />
          <circle cx="71" cy="30" r="7" fill={primaryColor} stroke="#102E24" strokeWidth="2.2" />
        </g>
      );
    case 'Urso':
    case 'Panda':
      return (
        <g>
          <circle cx="29" cy="29" r="9" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" />
          <circle cx="71" cy="29" r="9" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" />
          <circle cx="29" cy="29" r="4" fill={secondaryColor} />
          <circle cx="71" cy="29" r="4" fill={secondaryColor} />
        </g>
      );
    case 'Tigre':
      return (
        <g>
          <circle cx="28" cy="30" r="8" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" />
          <circle cx="72" cy="30" r="8" fill={primaryColor} stroke="#102E24" strokeWidth="2.5" />
        </g>
      );
    case 'Coruja':
      return (
        <g>
          <polygon points="24,38 22,22 36,30" fill={primaryColor} stroke="#102E24" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="76,38 78,22 64,30" fill={primaryColor} stroke="#102E24" strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      );
    case 'Crocodilo':
      return (
        <g>
          <path d="M32 31L36 22L42 29" fill={secondaryColor} stroke="#102E24" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M58 29L64 22L68 31" fill={secondaryColor} stroke="#102E24" strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      );
  }
}

function renderHeadBase(avatar: BayomAvatar) {
  const { animal, primaryColor, secondaryColor } = avatar;
  const faceFill = animal === 'Panda' ? secondaryColor : primaryColor;

  return (
    <g>
      {animal === 'Crocodilo' ? (
        <path
          d="M24 52C24 34 35 27 50 27C65 27 76 34 76 52C76 68 65 77 50 77C35 77 24 68 24 52Z"
          fill={faceFill}
          stroke="#102E24"
          strokeWidth="2.6"
        />
      ) : (
        <ellipse
          cx="50"
          cy="52"
          rx={animal === 'Urso' || animal === 'Panda' ? 25 : 23}
          ry={animal === 'Coelho' ? 22 : 23}
          fill={faceFill}
          stroke="#102E24"
          strokeWidth="2.6"
        />
      )}

      {/* Animal-specific facial markings */}
      {animal === 'Raposa' && (
        <path d="M28 54C34 52 43 58 50 74C57 58 66 52 72 54C71 67 61 75 50 75C39 75 29 67 28 54Z" fill={secondaryColor} />
      )}
      {animal === 'Lobo' && (
        <path d="M31 53C38 49 45 54 50 61C55 54 62 49 69 53C67 67 60 74 50 74C40 74 33 67 31 53Z" fill={secondaryColor} />
      )}
      {animal === 'Tigre' && (
        <g stroke="#102E24" strokeWidth="2.2" strokeLinecap="round">
          <path d="M46 31V38" />
          <path d="M50 30V40" />
          <path d="M54 31V38" />
          <path d="M29 50H35" />
          <path d="M65 50H71" />
        </g>
      )}
      {animal === 'Panda' && (
        <g>
          <ellipse cx="39" cy="48" rx="6.5" ry="7.5" transform="rotate(-14 39 48)" fill={primaryColor} />
          <ellipse cx="61" cy="48" rx="6.5" ry="7.5" transform="rotate(14 61 48)" fill={primaryColor} />
        </g>
      )}
      {animal === 'Coruja' && (
        <g>
          <circle cx="40" cy="48" r="9.5" fill={secondaryColor} stroke="#102E24" strokeWidth="2" />
          <circle cx="60" cy="48" r="9.5" fill={secondaryColor} stroke="#102E24" strokeWidth="2" />
        </g>
      )}
      {animal === 'Crocodilo' && (
        <path d="M31 61C38 56 62 56 69 61C68 70 60 75 50 75C40 75 32 70 31 61Z" fill={secondaryColor} stroke="#102E24" strokeWidth="2" />
      )}
    </g>
  );
}

function renderEyesAndMouth(avatar: BayomAvatar) {
  const { animal, expression, secondaryColor } = avatar;
  const eyeColor = animal === 'Panda' ? '#FFFFFF' : '#102E24';
  const pupilOffset = expression === 'astuto' ? 1.2 : 0;

  return (
    <g>
      {/* Eyes */}
      <circle cx={40 + pupilOffset} cy="48" r="3.4" fill={eyeColor} />
      <circle cx={60 + pupilOffset} cy="48" r="3.4" fill={eyeColor} />
      <circle cx={41 + pupilOffset} cy="47" r="1.1" fill={animal === 'Panda' ? '#102E24' : '#FFFFFF'} />
      <circle cx={61 + pupilOffset} cy="47" r="1.1" fill={animal === 'Panda' ? '#102E24' : '#FFFFFF'} />

      {/* Brows by expression */}
      {expression === 'determinado' && (
        <g stroke="#102E24" strokeWidth="2.4" strokeLinecap="round">
          <path d="M35 42L44 45" />
          <path d="M65 42L56 45" />
        </g>
      )}
      {expression === 'astuto' && (
        <g stroke="#102E24" strokeWidth="2.2" strokeLinecap="round">
          <path d="M35 43Q40 40 44 43" fill="none" />
          <path d="M56 44L65 41" />
        </g>
      )}

      {/* Muzzle / Beak / Nose */}
      {animal === 'Coruja' ? (
        <polygon points="46,53 54,53 50,61" fill="#E39D2E" stroke="#102E24" strokeWidth="2" strokeLinejoin="round" />
      ) : animal === 'Crocodilo' ? (
        <g>
          <circle cx="44" cy="59" r="1.8" fill="#102E24" />
          <circle cx="56" cy="59" r="1.8" fill="#102E24" />
          <path d="M36 66Q50 71 64 66" fill="none" stroke="#102E24" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="41,66 44,70 46,66" fill="#FFFFFF" />
          <polygon points="54,66 56,70 59,66" fill="#FFFFFF" />
        </g>
      ) : (
        <g>
          {(animal === 'Urso' || animal === 'Leão' || animal === 'Tigre' || animal === 'Coelho') && (
            <ellipse cx="50" cy="61" rx="10" ry="7.5" fill={secondaryColor} />
          )}
          <polygon points="46,56 54,56 50,61" fill="#102E24" />
          {expression === 'brincalhao' ? (
            <path d="M43 64Q50 70 57 64" fill="none" stroke="#102E24" strokeWidth="2.2" strokeLinecap="round" />
          ) : expression === 'sereno' ? (
            <path d="M45 64Q50 67 55 64" fill="none" stroke="#102E24" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M44 65L50 62L56 65" fill="none" stroke="#102E24" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </g>
      )}
    </g>
  );
}

function renderAccessory(avatar: BayomAvatar) {
  const ac = avatar.accentColor;
  switch (avatar.accessory) {
    case 'headband':
      return (
        <g>
          <path d="M27 38Q50 33 73 38L72 43Q50 38 28 43Z" fill={ac} stroke="#102E24" strokeWidth="2" />
          <path d="M72 40L81 36L78 44Z" fill={ac} stroke="#102E24" strokeWidth="1.8" />
        </g>
      );
    case 'chess_crown':
      return (
        <path
          d="M36 28L39 16L46 22L50 13L54 22L61 16L64 28Z"
          fill="#C5E5A0"
          stroke="#102E24"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'wizard_hat':
      return (
        <g>
          <ellipse cx="50" cy="30" rx="26" ry="5" fill="#102E24" stroke={ac} strokeWidth="2" />
          <polygon points="35,29 52,7 65,29" fill="#235C41" stroke={ac} strokeWidth="2" strokeLinejoin="round" />
          <path d="M44 22H57" stroke="#C5E5A0" strokeWidth="2.2" />
        </g>
      );
    case 'cyber_visor':
      return (
        <rect
          x="30"
          y="42"
          width="40"
          height="11"
          rx="5"
          fill="#102E24"
          fillOpacity="0.88"
          stroke="#C5E5A0"
          strokeWidth="2.2"
        />
      );
    case 'explorer_hat':
      return (
        <g>
          <ellipse cx="50" cy="31" rx="25" ry="5" fill="#C9A86A" stroke="#102E24" strokeWidth="2" />
          <path d="M35 30C35 20 41 16 50 16C59 16 65 20 65 30Z" fill="#B68F4C" stroke="#102E24" strokeWidth="2" />
          <path d="M35 27H65" stroke="#235C41" strokeWidth="3" />
        </g>
      );
    case 'vampire_collar':
      return (
        <g>
          <polygon points="24,69 36,85 50,76 64,85 76,69 68,87 32,87" fill="#102E24" stroke="#C5E5A0" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="44,67 46,72 48,67" fill="#FFFFFF" />
          <polygon points="52,67 54,72 56,67" fill="#FFFFFF" />
        </g>
      );
    case 'ghost_hood':
      return (
        <path
          d="M22 50C22 25 34 18 50 18C66 18 78 25 78 50V82L70 76L63 83L56 76L50 83L44 76L37 83L30 76L22 82Z"
          fill="none"
          stroke="#F5F5EB"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      );
    case 'skeleton_mask':
      return (
        <g>
          <path d="M33 56C33 50 67 50 67 56C67 69 59 75 50 75C41 75 33 69 33 56Z" fill="#F5F5EB" stroke="#102E24" strokeWidth="2.2" />
          <line x1="42" y1="62" x2="42" y2="71" stroke="#102E24" strokeWidth="2" />
          <line x1="50" y1="62" x2="50" y2="72" stroke="#102E24" strokeWidth="2" />
          <line x1="58" y1="62" x2="58" y2="71" stroke="#102E24" strokeWidth="2" />
        </g>
      );
    case 'glasses':
      return (
        <g fill="none" stroke="#102E24" strokeWidth="2.2">
          <circle cx="40" cy="48" r="7.5" />
          <circle cx="60" cy="48" r="7.5" />
          <line x1="47.5" y1="48" x2="52.5" y2="48" />
        </g>
      );
    case 'monocle':
      return (
        <g>
          <circle cx="60" cy="48" r="7.5" fill="none" stroke="#C5E5A0" strokeWidth="2.4" />
          <path d="M67 51L70 70" stroke="#C5E5A0" strokeWidth="1.8" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M24 49C24 27 36 22 50 22C64 22 76 27 76 49" fill="none" stroke="#102E24" strokeWidth="3.5" />
          <rect x="20" y="42" width="7" height="16" rx="3.5" fill={ac} stroke="#102E24" strokeWidth="2" />
          <rect x="73" y="42" width="7" height="16" rx="3.5" fill={ac} stroke="#102E24" strokeWidth="2" />
        </g>
      );
    case 'beret':
      return (
        <g>
          <ellipse cx="52" cy="26" rx="20" ry="7.5" transform="rotate(-10 52 26)" fill="#235C41" stroke="#102E24" strokeWidth="2.2" />
          <line x1="50" y1="18" x2="51" y2="14" stroke="#102E24" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'propeller_cap':
      return (
        <g>
          <path d="M33 31C33 21 40 17 50 17C60 17 67 21 67 31Z" fill="#235C41" stroke="#102E24" strokeWidth="2.2" />
          <line x1="50" y1="17" x2="50" y2="12" stroke="#102E24" strokeWidth="2.2" />
          <ellipse cx="50" cy="12" rx="11" ry="2.5" fill="#C5E5A0" stroke="#102E24" strokeWidth="1.8" />
        </g>
      );
    case 'varsity_collar':
      return (
        <g>
          <path d="M28 74L39 86H61L72 74L62 72L50 82L38 72Z" fill="#235C41" stroke="#102E24" strokeWidth="2" strokeLinejoin="round" />
          <path d="M34 77H66" stroke="#C5E5A0" strokeWidth="2" />
        </g>
      );
    case 'medal':
      return (
        <g>
          <path d="M37 72L47 84M63 72L53 84" stroke="#235C41" strokeWidth="3.5" />
          <circle cx="50" cy="84" r="6" fill="#C5E5A0" stroke="#102E24" strokeWidth="2" />
        </g>
      );
    case 'bandana':
      return (
        <g>
          <path d="M32 72L50 86L68 72Z" fill={ac} stroke="#102E24" strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case 'scarf':
      return (
        <g>
          <rect x="31" y="71" width="38" height="9" rx="4.5" fill="#235C41" stroke="#102E24" strokeWidth="2" />
          <rect x="52" y="77" width="9" height="13" rx="3" fill="#377653" stroke="#102E24" strokeWidth="2" />
        </g>
      );
    case 'cape':
      return (
        <path d="M26 73L19 89H81L74 73L50 78Z" fill="#102E24" stroke="#C5E5A0" strokeWidth="2" strokeLinejoin="round" />
      );
    case 'goggles':
      return (
        <g>
          <rect x="31" y="29" width="16" height="10" rx="4" fill="#C5E5A0" stroke="#102E24" strokeWidth="2" />
          <rect x="53" y="29" width="16" height="10" rx="4" fill="#C5E5A0" stroke="#102E24" strokeWidth="2" />
          <line x1="47" y1="34" x2="53" y2="34" stroke="#102E24" strokeWidth="2.5" />
        </g>
      );
    case 'leaf_crest':
      return (
        <path
          d="M50 28C46 18 55 12 63 14C62 23 56 28 50 28Z"
          fill="#C5E5A0"
          stroke="#102E24"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
  }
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
  const rotation =
    avatar.pose === 'inclinado'
      ? -4
      : avatar.pose === 'perfil_leve'
        ? 4
        : avatar.pose === 'dinamico'
          ? -2
          : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={avatar.name}
    >
      {renderBackdropShape(avatar)}
      <g transform={`rotate(${rotation} 50 52)`}>
        {/* Shoulders / Jersey */}
        <path
          d="M27 86C29 73 38 69 50 69C62 69 71 73 73 86"
          fill={avatar.accentColor}
          stroke="#102E24"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {renderEars(avatar)}
        {renderHeadBase(avatar)}
        {renderEyesAndMouth(avatar)}
        {renderAccessory(avatar)}
      </g>
    </svg>
  );
};
