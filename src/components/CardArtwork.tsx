import React, { useState } from 'react';
import { Layers } from 'lucide-react';

interface CardArtworkProps {
  src: string;
  alt: string;
  bgColor?: string;
  className?: string;
  imgClassName?: string;
}

export const CardArtwork: React.FC<CardArtworkProps> = ({
  src,
  alt,
  bgColor = '#EDF1EA',
  className = '',
  imgClassName = 'w-full h-full object-cover object-center',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: bgColor }}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          className={imgClassName}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-[#235C41] via-[#102E24] to-[#0D211A] text-white/90 text-center">
          <Layers className="w-6 h-6 text-[#C5E5A0]" />
          <span className="text-xs font-medium line-clamp-2 max-w-[220px]">{alt}</span>
        </div>
      )}
    </div>
  );
};
