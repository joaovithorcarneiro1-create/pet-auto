interface BrandLogoProps {
  variant?: 'sidebar' | 'light';
}

export function BrandLogo({ variant = 'sidebar' }: BrandLogoProps) {
  const titleColor = variant === 'sidebar' ? '#FFFFFF' : '#17324D';
  const subtitleColor = variant === 'sidebar' ? 'rgba(255, 255, 255, 0.7)' : '#5C6F84';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <svg
        width="38"
        height="38"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" fill="#E87524" />
        <path
          d="M11 24.5L13.6 15.8C14.1 14.2 15.6 13 17.3 13H22.7C24.4 13 25.9 14.2 26.4 15.8L29 24.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="9.5" y="21.5" width="21" height="5.5" rx="2.5" fill="#17324D" />
        <circle cx="14.5" cy="24.2" r="1.6" fill="#FFFFFF" />
        <circle cx="25.5" cy="24.2" r="1.6" fill="#FFFFFF" />
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span
          style={{
            color: titleColor,
            fontSize: '1.125rem',
            fontWeight: 600,
            letterSpacing: '-0.01em',
          }}
        >
          Pet Auto
        </span>
        <span
          style={{
            color: subtitleColor,
            fontSize: '0.74rem',
            fontWeight: 400,
          }}
        >
          Automóveis e Peças
        </span>
      </div>
    </div>
  );
}
