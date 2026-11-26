interface AureviaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function AureviaLogo({ variant = 'dark', size = 'md' }: AureviaLogoProps) {
  const textColor = variant === 'light' ? 'text-[#FAF8F3]' : 'text-[#193B32]';
  const strokeColor = variant === 'light' ? '#B99A61' : '#193B32';
  const accentColor = '#B99A61';
  const iconSize = size === 'sm' ? 20 : size === 'lg' ? 30 : 24;
  const fontSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="14" stroke={accentColor} strokeWidth="1.2" />
        <path
          d="M16 6.5L22.5 23.5H19.6L18.1 19.3H13.9L12.4 23.5H9.5L16 6.5ZM14.6 17.1H17.4L16 12.6L14.6 17.1Z"
          fill={strokeColor}
        />
      </svg>
      <span className={`font-display font-semibold tracking-[0.26em] ${fontSize} ${textColor}`}>
        AUREVIA
      </span>
    </span>
  );
}
