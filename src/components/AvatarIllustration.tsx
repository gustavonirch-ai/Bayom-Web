import React from 'react';
import { getAvatarById, type BayomAvatar } from '../data/avatars';

interface AvatarIllustrationProps {
  avatarId?: string | null;
  customDataUrl?: string | null;
  size?: number;
  className?: string;
}

const INK = '#16280C';

function renderThemeBackdropDetails(avatar: BayomAvatar) {
  switch (avatar.theme) {
    case 'Natal':
      return (
        <g opacity="0.32" fill="#FFFFFF">
          <circle cx="16" cy="18" r="2.5" />
          <circle cx="84" cy="22" r="3" />
          <circle cx="22" cy="46" r="1.8" />
          <circle cx="82" cy="54" r="2.2" />
          <circle cx="14" cy="76" r="2.4" />
        </g>
      );
    case 'Terror':
      return (
        <g opacity="0.24" stroke="#FFFFFF" strokeWidth="1.8" fill="none">
          <path d="M74 12A9 9 0 1 0 86 24A7 7 0 1 1 74 12Z" fill="#FFFFFF" stroke="none" />
          <path d="M4 18Q18 18 22 4M4 28Q24 26 30 4" />
        </g>
      );
    case 'Espacial':
      return (
        <g>
          <circle cx="16" cy="18" r="1.8" fill="#FFFFFF" opacity="0.6" />
          <circle cx="84" cy="16" r="2.2" fill="#38BDF8" opacity="0.7" />
          <circle cx="20" cy="42" r="1.4" fill="#FFFFFF" opacity="0.5" />
          <circle cx="85" cy="48" r="1.6" fill="#FFFFFF" opacity="0.5" />
        </g>
      );
    case 'Esportivo':
      return (
        <g opacity="0.16" stroke="#FFFFFF" strokeWidth="3" fill="none">
          <circle cx="84" cy="18" r="14" />
          <line x1="0" y1="84" x2="100" y2="84" />
        </g>
      );
    default:
      return null;
  }
}

function renderDinoCharacter(avatar: BayomAvatar) {
  const { primaryColor, shadowColor, expression } = avatar;
  const isEsbugalhado = expression === 'esbugalhado' || expression === 'surpreso';

  return (
    <g>
      {/* Torso / Neck rising from bottom */}
      <path
        d="M36 98L48 64L80 60L90 98Z"
        fill={primaryColor}
        stroke={INK}
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Cel shadow under jaw */}
      <path d="M46 66C58 68 72 64 81 58L78 72C66 75 54 75 45 71Z" fill={shadowColor} />

      {/* Classic side-profile Dino Head */}
      <path
        d="M14 44C13 28 24 22 49 21C72 20 88 26 88 42C88 58 72 67 45 67C23 67 14 58 14 44Z"
        fill={primaryColor}
        stroke={INK}
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Jaw shadow highlight */}
      <path
        d="M21 56C34 64 62 65 82 50C76 62 56 66 39 66C28 66 22 61 21 56Z"
        fill={shadowColor}
      />

      {/* Mouth & Big Cartoon White Teeth */}
      <path
        d="M21 52C36 42 56 41 72 48"
        fill="none"
        stroke={INK}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path d="M27 50L33 38L36 47Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M39 46L46 35L48 45Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M51 45L59 36L59 46Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />

      {/* Nostrils */}
      <ellipse cx="21" cy="36" rx="1.7" ry="4" fill={INK} />
      <ellipse cx="27" cy="36" rx="1.6" ry="3.8" fill={INK} />

      {/* Googly Cartoon Eye */}
      <circle cx="71" cy="28" r={isEsbugalhado ? 9.5 : 8.5} fill="#FFFFFF" stroke={INK} strokeWidth="3.4" />
      <circle
        cx={expression === 'travesso' ? 73 : 74}
        cy={expression === 'surpreso' ? 27 : 29}
        r="2.8"
        fill={INK}
      />
      {expression === 'determinado' && (
        <path d="M62 21L79 24" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      )}
    </g>
  );
}

function renderPatoCharacter(avatar: BayomAvatar) {
  const { primaryColor, secondaryColor, shadowColor } = avatar;
  return (
    <g>
      {/* Plump body */}
      <path
        d="M22 98C24 72 34 64 50 64C66 64 76 72 78 98Z"
        fill={primaryColor}
        stroke={INK}
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {/* Head + Tuft */}
      <path
        d="M26 48C26 30 37 22 49 22L45 14L53 20L58 13L58 22C70 24 75 34 75 48C75 63 65 71 50 71C35 71 26 63 26 48Z"
        fill={primaryColor}
        stroke={INK}
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      <path d="M31 58C38 66 62 66 69 58C66 66 58 69 50 69C42 69 34 66 31 58Z" fill={shadowColor} />

      {/* Eyes */}
      <circle cx="40" cy="43" r="6.8" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
      <circle cx="60" cy="43" r="6.8" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
      <circle cx="42" cy="43" r="2.6" fill={INK} />
      <circle cx="62" cy="43" r="2.6" fill={INK} />

      {/* Cartoon Duck Bill */}
      <path
        d="M36 53C38 47 62 47 64 53C66 59 58 64 50 64C42 64 34 59 36 53Z"
        fill={secondaryColor}
        stroke={INK}
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path d="M39 55Q50 59 61 55" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function renderEars(avatar: BayomAvatar) {
  const { animal, primaryColor, secondaryColor } = avatar;
  switch (animal) {
    case 'Raposa':
    case 'Gato':
      return (
        <g>
          <polygon points="23,44 21,13 43,30" fill={primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <polygon points="77,44 79,13 57,30" fill={primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <polygon points="27,36 26,20 38,30" fill={secondaryColor} />
          <polygon points="73,36 74,20 62,30" fill={secondaryColor} />
        </g>
      );
    case 'Lobo':
      return (
        <g>
          <polygon points="22,45 19,12 41,29" fill={primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <polygon points="78,45 81,12 59,29" fill={primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <polygon points="26,36 24,19 36,28" fill={secondaryColor} />
          <polygon points="74,36 76,19 64,28" fill={secondaryColor} />
        </g>
      );
    case 'Coelho':
      return (
        <g>
          <rect x="27" y="7" width="14" height="33" rx="7" transform="rotate(-12 34 24)" fill={primaryColor} stroke={INK} strokeWidth="3.8" />
          <rect x="59" y="7" width="14" height="33" rx="7" transform="rotate(12 66 24)" fill={primaryColor} stroke={INK} strokeWidth="3.8" />
          <rect x="31" y="12" width="6" height="20" rx="3" transform="rotate(-12 34 24)" fill={secondaryColor} />
          <rect x="63" y="12" width="6" height="20" rx="3" transform="rotate(12 66 24)" fill={secondaryColor} />
        </g>
      );
    case 'Leão':
      return (
        <g>
          <circle cx="50" cy="49" r="30" fill="#B45309" stroke={INK} strokeWidth="3.8" />
          <circle cx="27" cy="27" r="7.5" fill={primaryColor} stroke={INK} strokeWidth="3.4" />
          <circle cx="73" cy="27" r="7.5" fill={primaryColor} stroke={INK} strokeWidth="3.4" />
        </g>
      );
    case 'Urso':
    case 'Panda':
      return (
        <g>
          <circle cx="27" cy="26" r="10" fill={animal === 'Panda' ? secondaryColor : primaryColor} stroke={INK} strokeWidth="3.8" />
          <circle cx="73" cy="26" r="10" fill={animal === 'Panda' ? secondaryColor : primaryColor} stroke={INK} strokeWidth="3.8" />
        </g>
      );
    case 'Tigre':
      return (
        <g>
          <circle cx="27" cy="28" r="8.5" fill={primaryColor} stroke={INK} strokeWidth="3.8" />
          <circle cx="73" cy="28" r="8.5" fill={primaryColor} stroke={INK} strokeWidth="3.8" />
        </g>
      );
    case 'Coruja':
      return (
        <g>
          <polygon points="23,37 19,18 37,27" fill={primaryColor} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
          <polygon points="77,37 81,18 63,27" fill={primaryColor} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
        </g>
      );
    case 'Crocodilo':
      return (
        <g>
          <path d="M31 28L35 17L43 26" fill={secondaryColor} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
          <path d="M57 26L65 17L69 28" fill={secondaryColor} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        </g>
      );
    default:
      return null;
  }
}

function renderStandardAnimalCharacter(avatar: BayomAvatar) {
  const { animal, primaryColor, secondaryColor, shadowColor, expression } = avatar;
  const bigEye = expression === 'esbugalhado' || expression === 'surpreso';

  return (
    <g>
      {/* Torso */}
      <path
        d="M27 98C29 72 37 66 50 66C63 66 71 72 73 98Z"
        fill={avatar.accentColor}
        stroke={INK}
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      {renderEars(avatar)}

      {/* Cartoon Head */}
      {animal === 'Crocodilo' ? (
        <path
          d="M20 48C20 30 32 23 50 23C68 23 80 30 80 48C80 65 68 72 50 72C32 72 20 65 20 48Z"
          fill={primaryColor}
          stroke={INK}
          strokeWidth="3.8"
        />
      ) : (
        <ellipse
          cx="50"
          cy="49"
          rx={animal === 'Urso' || animal === 'Panda' ? 26 : 24}
          ry="23"
          fill={primaryColor}
          stroke={INK}
          strokeWidth="3.8"
        />
      )}

      {/* 2-tone cel shadow */}
      <path
        d="M29 58C35 66 65 66 71 58C68 67 60 71 50 71C40 71 32 67 29 58Z"
        fill={shadowColor}
      />

      {/* Markings */}
      {animal === 'Raposa' && (
        <path d="M27 52C34 50 43 56 50 71C57 56 66 50 73 52C71 65 61 71 50 71C39 71 29 65 27 52Z" fill={secondaryColor} />
      )}
      {animal === 'Lobo' && (
        <path d="M29 51C36 47 44 52 50 58C56 52 64 47 71 51C69 65 60 71 50 71C40 71 31 65 29 51Z" fill={secondaryColor} />
      )}
      {animal === 'Tigre' && (
        <g stroke={INK} strokeWidth="3.2" strokeLinecap="round">
          <path d="M45 27V34" />
          <path d="M50 26V36" />
          <path d="M55 27V34" />
          <path d="M27 48H34" />
          <path d="M66 48H73" />
        </g>
      )}
      {animal === 'Panda' && (
        <g>
          <ellipse cx="38" cy="45" rx="7.5" ry="8.5" transform="rotate(-14 38 45)" fill={secondaryColor} />
          <ellipse cx="62" cy="45" rx="7.5" ry="8.5" transform="rotate(14 62 45)" fill={secondaryColor} />
        </g>
      )}
      {animal === 'Coruja' && (
        <g>
          <circle cx="39" cy="45" r="10.5" fill={secondaryColor} stroke={INK} strokeWidth="2.8" />
          <circle cx="61" cy="45" r="10.5" fill={secondaryColor} stroke={INK} strokeWidth="2.8" />
        </g>
      )}

      {/* Googly Cartoon Eyes (asymmetric pupil sizes for Dino-style personality) */}
      <circle cx="39" cy="44" r={bigEye ? 7.8 : 6.6} fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
      <circle cx="61" cy="44" r={bigEye ? 6.8 : 7.4} fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
      <circle cx={expression === 'travesso' ? 41 : 40} cy="44" r="2.5" fill={INK} />
      <circle cx={expression === 'travesso' ? 63 : 60} cy="44" r="2.5" fill={INK} />

      {/* Brows */}
      {(expression === 'determinado' || expression === 'focado') && (
        <g stroke={INK} strokeWidth="3.2" strokeLinecap="round">
          <path d="M32 36L45 39" />
          <path d="M68 36L55 39" />
        </g>
      )}

      {/* Nose / Mouth / Teeth */}
      {animal === 'Coruja' ? (
        <polygon points="45,50 55,50 50,59" fill="#F59E0B" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      ) : animal === 'Crocodilo' ? (
        <g>
          <path d="M34 57Q50 64 66 57" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="39,58 43,64 46,59" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <polygon points="54,59 57,64 61,58" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
        </g>
      ) : (
        <g>
          {(animal === 'Urso' || animal === 'Leão' || animal === 'Tigre' || animal === 'Coelho') && (
            <ellipse cx="50" cy="58" rx="10" ry="7" fill={secondaryColor} />
          )}
          <polygon points="46,53 54,53 50,58" fill={INK} />
          {expression === 'brincalhao' || expression === 'travesso' ? (
            <path d="M41 60Q50 68 59 60" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          ) : expression === 'surpreso' ? (
            <circle cx="50" cy="63" r="3" fill={INK} />
          ) : (
            <path d="M43 62Q50 65 57 61" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
      )}
    </g>
  );
}

function renderPosePaws(avatar: BayomAvatar) {
  const { primaryColor, pose } = avatar;
  const pawFill = avatar.animal === 'Panda' ? '#1B2823' : primaryColor;

  switch (pose) {
    case 'perfil_dino':
      return (
        <g>
          {/* Two little 3-clawed arms reaching forward like the Dino reference */}
          <path
            d="M19 82C18 74 26 71 36 74L30 78L36 81L29 84L34 88C25 89 20 86 19 82Z"
            fill={pawFill}
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M44 85C43 77 51 74 61 77L55 81L61 84L54 87L59 91C50 92 45 89 44 85Z"
            fill={pawFill}
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'aceno':
      return (
        <g>
          <path
            d="M14 78C10 66 15 57 22 57C27 57 29 63 27 71L32 76L23 86Z"
            fill={pawFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'comemorando':
      return (
        <g>
          <path
            d="M12 76C9 63 14 55 21 56C25 57 27 63 25 71L20 84Z"
            fill={pawFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path
            d="M88 76C91 63 86 55 79 56C75 57 73 63 75 71L80 84Z"
            fill={pawFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'espiando':
      return (
        <g>
          <ellipse cx="28" cy="89" rx="8" ry="6" fill={pawFill} stroke={INK} strokeWidth="3.4" />
          <ellipse cx="72" cy="89" rx="8" ry="6" fill={pawFill} stroke={INK} strokeWidth="3.4" />
        </g>
      );
    case 'pensando':
      return (
        <g>
          <path
            d="M66 78C64 67 71 61 77 64C81 66 80 73 75 79L70 86Z"
            fill={pawFill}
            stroke={INK}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
        </g>
      );
  }
}

function renderAccessory(avatar: BayomAvatar) {
  const ac = avatar.accentColor;
  switch (avatar.accessory) {
    case 'none':
      return null;
    case 'santa_hat':
      return (
        <g>
          <path d="M27 28C32 10 56 6 71 19L76 28Z" fill="#DC2626" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
          <rect x="24" y="24" width="52" height="9" rx="4.5" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
          <circle cx="76" cy="22" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'reindeer_antlers':
      return (
        <g stroke="#78350F" strokeWidth="4.2" strokeLinecap="round" fill="none">
          <path d="M34 25L24 8M28 16L19 15M30 20L36 12" />
          <path d="M66 25L76 8M72 16L81 15M70 20L64 12" />
        </g>
      );
    case 'winter_scarf':
      return (
        <g>
          <rect x="28" y="69" width="44" height="11" rx="5" fill="#DC2626" stroke={INK} strokeWidth="3.2" />
          <rect x="52" y="75" width="11" height="16" rx="3.5" fill="#16A34A" stroke={INK} strokeWidth="3.2" />
        </g>
      );
    case 'vampire_collar':
      return (
        <g>
          <polygon
            points="22,67 34,86 50,74 66,86 78,67 69,89 31,89"
            fill="#1E1B4B"
            stroke="#EF4444"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="41,62 44,69 47,62" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
          <polygon points="53,62 56,69 59,62" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
        </g>
      );
    case 'ghost_hood':
      return (
        <path
          d="M19 49C19 22 33 14 50 14C67 14 81 22 81 49V83L72 76L64 84L57 76L50 84L43 76L36 84L28 76L19 83Z"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      );
    case 'skeleton_mask':
      return (
        <g>
          <path d="M31 54C31 47 69 47 69 54C69 68 60 74 50 74C40 74 31 68 31 54Z" fill="#F8FAFC" stroke={INK} strokeWidth="3.2" />
          <line x1="41" y1="60" x2="41" y2="70" stroke={INK} strokeWidth="2.8" />
          <line x1="50" y1="60" x2="50" y2="71" stroke={INK} strokeWidth="2.8" />
          <line x1="59" y1="60" x2="59" y2="70" stroke={INK} strokeWidth="2.8" />
        </g>
      );
    case 'pumpkin_hat':
      return (
        <g>
          <ellipse cx="50" cy="24" rx="22" ry="10" fill="#F97316" stroke={INK} strokeWidth="3.4" />
          <path d="M47 14L50 6L55 8L52 14" fill="#16A34A" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        </g>
      );
    case 'frankenstein_bolts':
      return (
        <g>
          <rect x="14" y="45" width="9" height="7" rx="2" fill="#94A3B8" stroke={INK} strokeWidth="2.8" />
          <rect x="77" y="45" width="9" height="7" rx="2" fill="#94A3B8" stroke={INK} strokeWidth="2.8" />
          <path d="M36 28L64 25M42 23V31M56 22V30" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'space_helmet':
      return (
        <g>
          <circle cx="50" cy="48" r="36" fill="#38BDF8" fillOpacity="0.16" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M25 27A28 28 0 0 1 46 16" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    case 'cyber_visor':
      return (
        <rect
          x="27"
          y="37"
          width="46"
          height="14"
          rx="6"
          fill="#0F172A"
          fillOpacity="0.88"
          stroke={ac}
          strokeWidth="3.2"
        />
      );
    case 'sunglasses':
      return (
        <g>
          <rect x="26" y="36" width="21" height="14" rx="4.5" fill="#111827" stroke={INK} strokeWidth="3.2" />
          <rect x="53" y="36" width="21" height="14" rx="4.5" fill="#111827" stroke={INK} strokeWidth="3.2" />
          <line x1="47" y1="41" x2="53" y2="41" stroke={INK} strokeWidth="3.2" />
          <line x1="30" y1="40" x2="36" y2="40" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="57" y1="40" x2="63" y2="40" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'headband':
      return (
        <g>
          <path d="M24 34Q50 28 76 34L75 41Q50 35 25 41Z" fill={ac} stroke={INK} strokeWidth="3" />
          <path d="M75 37L86 32L82 42Z" fill={ac} stroke={INK} strokeWidth="2.6" />
        </g>
      );
    case 'chess_crown':
      return (
        <path
          d="M34 25L38 11L46 18L50 9L54 18L62 11L66 25Z"
          fill="#C5E5A0"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      );
    case 'wizard_hat':
      return (
        <g>
          <ellipse cx="50" cy="27" rx="27" ry="6" fill="#1E1B4B" stroke={ac} strokeWidth="3" />
          <polygon points="33,26 52,4 67,26" fill="#4C1D95" stroke={ac} strokeWidth="3" strokeLinejoin="round" />
        </g>
      );
    case 'explorer_hat':
      return (
        <g>
          <ellipse cx="50" cy="28" rx="26" ry="5.5" fill="#D97706" stroke={INK} strokeWidth="3" />
          <path d="M33 27C33 16 40 12 50 12C60 12 67 16 67 27Z" fill="#B45309" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'glasses':
      return (
        <g fill="none" stroke={INK} strokeWidth="3.2">
          <circle cx="39" cy="44" r="9" />
          <circle cx="61" cy="44" r="9" />
          <line x1="48" y1="44" x2="52" y2="44" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M21 47C21 23 35 18 50 18C65 18 79 23 79 47" fill="none" stroke={INK} strokeWidth="4.2" />
          <rect x="16" y="40" width="9" height="17" rx="4.5" fill={ac} stroke={INK} strokeWidth="3" />
          <rect x="75" y="40" width="9" height="17" rx="4.5" fill={ac} stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'beret':
      return (
        <ellipse cx="53" cy="22" rx="21" ry="8" transform="rotate(-10 53 22)" fill="#235C41" stroke={INK} strokeWidth="3.2" />
      );
    case 'propeller_cap':
      return (
        <g>
          <path d="M32 28C32 17 40 13 50 13C60 13 68 17 68 28Z" fill="#235C41" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="50" cy="9" rx="13" ry="3" fill="#FACC15" stroke={INK} strokeWidth="2.6" />
        </g>
      );
    case 'medal':
      return (
        <g>
          <path d="M36 72L46 86M64 72L54 86" stroke="#FACC15" strokeWidth="4" />
          <circle cx="50" cy="86" r="7" fill="#FACC15" stroke={INK} strokeWidth="3" />
        </g>
      );
    case 'bandana':
      return (
        <path d="M30 70L50 87L70 70Z" fill={ac} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      );
    case 'cape':
      return (
        <path d="M24 72L16 96H84L76 72L50 78Z" fill="#1E1B4B" stroke={ac} strokeWidth="3" strokeLinejoin="round" />
      );
  }
}

export const AvatarIllustration: React.FC<AvatarIllustrationProps> = ({
  avatarId,
  customDataUrl,
  size = 64,
  className = '',
}) => {
  if (
    customDataUrl &&
    (customDataUrl.startsWith('data:image/png') ||
      customDataUrl.startsWith('data:image/jpeg') ||
      customDataUrl.startsWith('data:image/webp'))
  ) {
    return (
      <img
        src={customDataUrl}
        alt="Avatar da equipe"
        width={size}
        height={size}
        className={`rounded-xl object-cover border-2 border-[#16280C] ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const avatar = getAvatarById(avatarId);
  const poseTransform =
    avatar.pose === 'espiando'
      ? 'translate(0, 12)'
      : avatar.pose === 'pensando'
        ? 'rotate(5 50 54)'
        : avatar.pose === 'aceno'
          ? 'rotate(-4 50 54)'
          : 'translate(0, 0)';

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
      <defs>
        <clipPath id={`clip-${avatar.id}-${size}`}>
          <rect x="2" y="2" width="96" height="96" rx="18" />
        </clipPath>
      </defs>

      <g clipPath={`url(#clip-${avatar.id}-${size})`}>
        <rect x="2" y="2" width="96" height="96" rx="18" fill={avatar.bgColor} />
        {renderThemeBackdropDetails(avatar)}

        <g transform={poseTransform}>
          {avatar.animal === 'Dinossauro'
            ? renderDinoCharacter(avatar)
            : avatar.animal === 'Pato'
              ? renderPatoCharacter(avatar)
              : renderStandardAnimalCharacter(avatar)}
          {renderAccessory(avatar)}
          {renderPosePaws(avatar)}
        </g>
      </g>

      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="18"
        stroke={INK}
        strokeWidth="3.5"
      />
    </svg>
  );
};
