import React from 'react';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  showWordmark?: boolean;
  size?: number;
  className?: string;
}

export const BrandSymbol: React.FC<{ variant?: 'dark' | 'light'; size?: number; className?: string }> = ({
  variant = 'dark',
  size = 28,
  className = '',
}) => {
  const fill = variant === 'light' ? '#C5E5A0' : '#102E24';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18 54H48V47H18V54ZM20.5 43.5H45.5L42.5 29.5C41 22.5 37.5 17.2 32.2 14.3L33.4 9L27 12.8L24.5 11L23.2 15.6L14 23.5L17.5 30.4L26.2 27.2L28.3 31.8L20.5 43.5ZM28.2 18.8C29.4 18.8 30.3 19.7 30.3 20.9C30.3 22.1 29.4 23 28.2 23C27 23 26.1 22.1 26.1 20.9C26.1 19.7 27 18.8 28.2 18.8Z"
        fill={fill}
      />
    </svg>
  );
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  showWordmark = true,
  size = 28,
  className = '',
}) => {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#102E24]';
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
      <BrandSymbol variant={variant} size={size} />
      {showWordmark && (
        <span className={`font-display text-[1.4rem] font-extrabold tracking-tight leading-none ${textColor}`}>
          bayom.
        </span>
      )}
    </span>
  );
};
