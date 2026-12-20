import React, { useId } from 'react';

interface ComputerLabLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

export const ComputerLabLogo: React.FC<ComputerLabLogoProps> = ({
  size = 34,
  animated = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const screenGradId = `screen-grad-${uid}`;
  const accentGradId = `accent-grad-${uid}`;
  const towerGradId = `tower-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={screenGradId} x1="8" y1="12" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={accentGradId} x1="6" y1="8" x2="58" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={towerGradId} x1="42" y1="14" x2="58" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0B111D" />
        </linearGradient>
      </defs>

      {/* Subtle ambient 3D hexagonal backdrop frame */}
      <path
        d="M32 3L57 17.5V46.5L32 61L7 46.5V17.5L32 3Z"
        fill="#0B111D"
        stroke={`url(#${accentGradId})`}
        strokeOpacity="0.3"
        strokeWidth="1.4"
      />

      {/* 3D Perspective Desktop PC Tower (Right Side) */}
      <g className={animated ? 'logo-part-tower' : undefined}>
        {/* Tower Front Face */}
        <path
          d="M42 15L53 19V47L42 50V15Z"
          fill={`url(#${towerGradId})`}
          stroke={`url(#${accentGradId})`}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Tower 3D Side Depth */}
        <path
          d="M42 15L47 12.5L56.5 16L53 19"
          fill="#162032"
          stroke={`url(#${accentGradId})`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M53 19L56.5 16V44.5L53 47"
          fill="#0F172A"
          stroke={`url(#${accentGradId})`}
          strokeOpacity="0.65"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Tower Airflow Fan / Core Accent */}
        <circle
          cx="47.5"
          cy="38.5"
          r="3.2"
          stroke="#38BDF8"
          strokeWidth="1.4"
        />
        <circle cx="47.5" cy="38.5" r="1.1" fill="#7DD3FC" />
        {/* Tower Drive / Power Slit */}
        <line
          x1="45"
          y1="23"
          x2="50"
          y2="24.5"
          stroke="#38BDF8"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="45"
          y1="27"
          x2="50"
          y2="28.5"
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      {/* 3D Perspective Studio Monitor (Left / Center) */}
      <g className={animated ? 'logo-part-monitor' : undefined}>
        {/* Monitor Outer Bezel */}
        <path
          d="M9 17.5L39 14V38.5L9 41.5V17.5Z"
          fill={`url(#${screenGradId})`}
          stroke={`url(#${accentGradId})`}
          strokeWidth="1.9"
          strokeLinejoin="round"
          className={animated ? 'logo-draw-stroke' : undefined}
        />
        {/* Monitor Top & Right 3D Bevel */}
        <path
          d="M9 17.5L13 15L41.5 12L39 14"
          stroke={`url(#${accentGradId})`}
          strokeOpacity="0.55"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />

        {/* Inside Screen: 3D Isometric Cube & Processor Signal */}
        <path
          d="M24 20.5L31 24.2V31.6L24 35.2L17 31.6V24.2L24 20.5Z"
          stroke="#7DD3FC"
          strokeWidth="1.5"
          strokeLinejoin="round"
          className={animated ? 'logo-core-pulse' : undefined}
        />
        <path
          d="M24 20.5V27.8M24 27.8L31 24.2M24 27.8L17 24.2M24 27.8V35.2"
          stroke="#38BDF8"
          strokeOpacity="0.7"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="27.8" r="1.7" fill="#E0F2FE" />

        {/* Monitor Stand Neck & Angled Base */}
        <path
          d="M22.5 40.3L22 46.5M26.5 39.8L26.5 46.5"
          stroke={`url(#${accentGradId})`}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M16 48.2L32.5 46.5L35 48.2L18.5 50L16 48.2Z"
          fill="#1E293B"
          stroke={`url(#${accentGradId})`}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Keyboard / Data Link Accent */}
      <path
        d="M13 53.5L35.5 51.5"
        stroke="#38BDF8"
        strokeOpacity="0.75"
        strokeWidth="1.8"
        strokeLinecap="round"
        className={animated ? 'logo-draw-stroke' : undefined}
      />
    </svg>
  );
};
