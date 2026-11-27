import { useId } from 'react';

interface LpUnchartedLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<LpUnchartedLogoProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
  xl: 'h-24 w-24',
};

export function LpUnchartedLogo({
  className = '',
  size = 'md',
}: LpUnchartedLogoProps) {
  const uid = useId().replace(/:/g, '');
  const goldGradId = `uncharted-gold-${uid}`;
  const darkBronzeId = `uncharted-bronze-${uid}`;
  const innerDiscId = `uncharted-disc-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${SIZE_CLASSES[size]} ${className}`}
      role="img"
      aria-label="Lp Studio — Sic Parvis Magna"
    >
      <defs>
        <linearGradient id={goldGradId} x1="12" y1="10" x2="108" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8E192" />
          <stop offset="45%" stopColor="#D4A243" />
          <stop offset="100%" stopColor="#8A5A16" />
        </linearGradient>
        <linearGradient id={darkBronzeId} x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8862D" />
          <stop offset="100%" stopColor="#5C3B0C" />
        </linearGradient>
        <radialGradient id={innerDiscId} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#1E2430" />
          <stop offset="100%" stopColor="#0C0F15" />
        </radialGradient>
      </defs>

      {/* Outer Ring (Drake's engraved relic band) */}
      <circle
        cx="60"
        cy="60"
        r="55"
        fill={`url(#${innerDiscId})`}
        stroke={`url(#${goldGradId})`}
        strokeWidth="3.5"
      />
      <circle
        cx="60"
        cy="60"
        r="48.5"
        stroke={`url(#${darkBronzeId})`}
        strokeWidth="1"
        strokeDasharray="2.5 3.5"
      />

      {/* Cardinal Compass Degree Markers */}
      <path d="M60 4L63 11H57L60 4Z" fill={`url(#${goldGradId})`} />
      <path d="M60 116L63 109H57L60 116Z" fill={`url(#${goldGradId})`} />
      <path d="M4 60L11 57V63L4 60Z" fill={`url(#${goldGradId})`} />
      <path d="M116 60L109 57V63L116 60Z" fill={`url(#${goldGradId})`} />

      {/* Diagonal Explorer Compass Points */}
      <path d="M21 21L33 28L28 33L21 21Z" fill={`url(#${darkBronzeId})`} />
      <path d="M99 21L92 33L87 28L99 21Z" fill={`url(#${darkBronzeId})`} />
      <path d="M21 99L28 87L33 92L21 99Z" fill={`url(#${darkBronzeId})`} />
      <path d="M99 99L87 92L92 87L99 99Z" fill={`url(#${darkBronzeId})`} />

      {/* 4-Point Astrolabe Compass Star behind Monogram */}
      <path
        d="M60 16L66 54L104 60L66 66L60 104L54 66L16 60L54 54L60 16Z"
        fill={`url(#${darkBronzeId})`}
        fillOpacity="0.28"
        stroke={`url(#${goldGradId})`}
        strokeOpacity="0.55"
        strokeWidth="0.9"
      />

      {/* Inner Relic Medallion Ring */}
      <circle
        cx="60"
        cy="60"
        r="32"
        fill={`url(#${innerDiscId})`}
        stroke={`url(#${goldGradId})`}
        strokeWidth="2.2"
      />
      <circle
        cx="60"
        cy="60"
        r="27.5"
        stroke={`url(#${goldGradId})`}
        strokeOpacity="0.35"
        strokeWidth="0.8"
      />

      {/* Chiseled Adventurer LP Monogram */}
      {/* L */}
      <path
        d="M39 46H47.5V48.5H45.2V69.5H54.5L55.6 64.8H58.2L57.5 73H39V70.5H41.3V48.5H39V46Z"
        fill={`url(#${goldGradId})`}
      />
      {/* P */}
      <path
        d="M60.5 46H72.2C77.5 46 80.8 49.1 80.8 53.8C80.8 58.6 77.4 61.8 72 61.8H66.7V70.5H69.2V73H60.5V70.5H62.8V48.5H60.5V46ZM66.7 59H71.4C74.5 59 76.4 57.1 76.4 53.9C76.4 50.8 74.5 48.9 71.4 48.9H66.7V59Z"
        fill={`url(#${goldGradId})`}
      />

      {/* Subtle North Star Spark above LP */}
      <circle cx="60" cy="22.5" r="1.6" fill="#F8E192" />
    </svg>
  );
}
