import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  isSoundEnabled,
  playClick,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from '../lib/sound';

/**
 * Global capture listener that triggers subtle tactile click audio whenever
 * an enabled button, role="button", or styled anchor/link control is activated.
 * Elements with data-sound="none" or data-sound="answer" manage their own audio.
 */
export const SoundEffectsController: React.FC = () => {
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        'button, a, [role="button"]',
      ) as HTMLElement | null;
      if (!interactive) return;

      if (
        interactive.hasAttribute('disabled') ||
        interactive.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      const mode = interactive.dataset.sound;
      if (mode === 'none' || mode === 'answer') {
        return;
      }

      playClick();
    };

    document.addEventListener('click', handleClick, { capture: true });
    return () => document.removeEventListener('click', handleClick, { capture: true });
  }, []);

  return null;
};

interface SoundToggleButtonProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export const SoundToggleButton: React.FC<SoundToggleButtonProps> = ({
  variant = 'dark',
  className = '',
}) => {
  const [enabled, setEnabled] = useState(() => isSoundEnabled());

  useEffect(() => subscribeSoundPreference(setEnabled), []);

  const label = enabled ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros';

  return (
    <button
      type="button"
      data-sound="none"
      onClick={() => setEnabled(toggleSoundEnabled())}
      title={label}
      aria-label={label}
      aria-pressed={enabled}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors active:scale-95 cursor-pointer shrink-0 ${
        variant === 'light'
          ? 'bg-white/12 border-white/20 text-white hover:bg-white/20'
          : 'bg-white/75 border-[#14251E]/15 text-[#14251E] hover:bg-white'
      } ${className}`}
    >
      {enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
    </button>
  );
};
