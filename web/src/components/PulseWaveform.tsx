import { useId } from 'react';
import type { JSX } from 'react';

interface PulseWaveformProps {
  active?: boolean;
  emergency?: boolean;
  className?: string;
}

export function PulseWaveform({
  active = true,
  emergency = false,
  className = '',
}: PulseWaveformProps): JSX.Element {
  const gradientId = useId();
  const baseStroke = emergency ? 'rgba(220, 38, 38, 0.16)' : 'rgba(13, 148, 136, 0.16)';
  const arcColor = emergency ? '#dc2626' : '#059669';
  const midArcColor = emergency ? '#ef4444' : '#0d9488';
  const innerArcColor = emergency ? '#f87171' : '#0b63ce';

  return (
    <svg
      viewBox="0 0 560 88"
      fill="none"
      aria-hidden="true"
      className={`h-full w-full overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          {emergency ? (
            <>
              <stop offset="0%" stopColor="#991b1b" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#ef4444" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#0b63ce" />
              <stop offset="52%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#059669" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Baseline guide track */}
      <path
        d="M8 46 H92 L108 46 L122 26 L138 56 L154 46 H196 L214 46 L232 10 L252 78 L272 30 L288 54 L304 46 H350 L366 36 L380 56 L396 46 H430"
        stroke={baseStroke}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Animated ECG pulse line */}
      <path
        d="M8 46 H92 L108 46 L122 26 L138 56 L154 46 H196 L214 46 L232 10 L252 78 L272 30 L288 54 L304 46 H350 L366 36 L380 56 L396 46 H430"
        pathLength={680}
        stroke={`url(#${gradientId})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={active ? 'animate-ecg-sweep' : undefined}
      />

      {/* Pulse node transitioning into acoustic arcs */}
      <circle
        cx="434"
        cy="46"
        r="4"
        fill={innerArcColor}
        className={active ? 'animate-pulse' : undefined}
      />

      {/* Acoustic wave arcs echoing the Pulses.life brand mark */}
      <path
        d="M454 31 A24 24 0 0 1 454 61"
        stroke={innerArcColor}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity={active ? 0.95 : 0.45}
      />
      <path
        d="M474 21 A38 38 0 0 1 474 71"
        stroke={midArcColor}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity={active ? 0.8 : 0.35}
      />
      <path
        d="M494 11 A52 52 0 0 1 494 81"
        stroke={arcColor}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity={active ? 0.65 : 0.25}
      />
    </svg>
  );
}
