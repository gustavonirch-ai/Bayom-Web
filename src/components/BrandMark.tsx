import React from 'react';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  showWordmark?: boolean;
  showSymbol?: boolean;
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

/* Bespoke Plus Jakarta Sans-inspired geometric wordmark with signature detached stroke on "y" and accented squircle dot */
export const BrandWordmark: React.FC<{
  variant?: 'dark' | 'light';
  height?: number;
  className?: string;
}> = ({ variant = 'dark', height = 24, className = '' }) => {
  const textFill = variant === 'light' ? '#FFFFFF' : '#102E24';
  const dotFill = variant === 'light' ? '#C5E5A0' : '#235C41';
  const width = Math.round((height * 120) / 34);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 120 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="bayom."
    >
      {/* b */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M1 3.4C1 3.18 1.18 3 1.4 3H4.8C5.02 3 5.2 3.18 5.2 3.4V11.6C6.6 10.1 8.6 9.3 11.1 9.3C16.1 9.3 19.6 12.8 19.6 17.75C19.6 22.7 16.1 26.2 11.1 26.2C8.5 26.2 6.5 25.3 5.1 23.8V25.6C5.1 25.82 4.92 26 4.7 26H1.4C1.18 26 1 25.82 1 25.6V3.4ZM10.4 13.1C7.4 13.1 5.3 15 5.3 17.75C5.3 20.5 7.4 22.4 10.4 22.4C13.4 22.4 15.3 20.5 15.3 17.75C15.3 15 13.4 13.1 10.4 13.1Z"
        fill={textFill}
      />

      {/* a (double-storey geometric) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M23.2 14.2C23.5 11.1 26.7 9.3 31.3 9.3C36.8 9.3 40 12.1 40 16.8V25.6C40 25.82 39.82 26 39.6 26H36.2C35.98 26 35.8 25.82 35.8 25.6V24C34.4 25.5 32.3 26.3 29.7 26.3C25.4 26.3 22.6 24 22.6 20.9C22.6 17.5 25.6 15.8 30.8 15.4L35.8 15V14.8C35.8 13.3 34.1 12.5 31.5 12.5C29.2 12.5 27.7 13.3 27.3 14.6C27.2 14.9 27 15 26.7 15H23.6C23.3 15 23.16 14.6 23.2 14.2ZM35.8 18.2L31.3 18.6C28.4 18.8 26.8 19.6 26.8 21C26.8 22.2 28.2 23.1 30.4 23.1C33.6 23.1 35.8 21.6 35.8 19.3V18.2Z"
        fill={textFill}
      />

      {/* y with signature detached diagonal stroke */}
      <path
        d="M42.8 9.7H47.3L50.1 16.2L47.5 20.9L42.8 9.7Z"
        fill={textFill}
      />
      <path
        d="M56.8 9.7H61.3L49.7 31.5H45.1L56.8 9.7Z"
        fill={textFill}
      />

      {/* o */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M71.5 9.3C66.2 9.3 62.5 12.8 62.5 17.75C62.5 22.7 66.2 26.2 71.5 26.2C76.8 26.2 80.5 22.7 80.5 17.75C80.5 12.8 76.8 9.3 71.5 9.3ZM71.5 13.1C68.5 13.1 66.7 15 66.7 17.75C66.7 20.5 68.5 22.4 71.5 22.4C74.5 22.4 76.3 20.5 76.3 17.75C76.3 15 74.5 13.1 71.5 13.1Z"
        fill={textFill}
      />

      {/* m */}
      <path
        d="M84 10.1C84 9.88 84.18 9.7 84.4 9.7H87.7C87.92 9.7 88.1 9.88 88.1 10.1V11.7C89.2 10.1 91 9.3 93.2 9.3C95.6 9.3 97.3 10.3 98.2 12.1C99.5 10.2 101.5 9.3 103.9 9.3C108 9.3 110.5 11.9 110.5 16.3V25.6C110.5 25.82 110.32 26 110.1 26H106.8C106.58 26 106.4 25.82 106.4 25.6V16.8C106.4 14.3 105 13 102.9 13C100.7 13 99.3 14.5 99.3 17V25.6C99.3 25.82 99.12 26 98.9 26H95.6C95.38 26 95.2 25.82 95.2 25.6V16.8C95.2 14.3 93.8 13 91.7 13C89.5 13 88.1 14.5 88.1 17V25.6C88.1 25.82 87.92 26 87.7 26H84.4C84.18 26 84 25.82 84 25.6V10.1Z"
        fill={textFill}
      />

      {/* signature accented period */}
      <rect x="113.6" y="21.4" width="4.6" height="4.6" rx="1.5" fill={dotFill} />
    </svg>
  );
};

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  showWordmark = true,
  showSymbol = true,
  size = 28,
  className = '',
}) => {
  const wordmarkHeight = Math.round(size * 0.88);
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
      {showSymbol && <BrandSymbol variant={variant} size={size} />}
      {showWordmark && <BrandWordmark variant={variant} height={wordmarkHeight} />}
    </span>
  );
};
