'use client';

import { useState } from 'react';
import {
  Crosshair,
  Flame,
  HeartPulse,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { HunterClass, Rarity } from '@/src/types/game';
import { RARITY_COLORS } from '@/src/game/content/data';

export function EclipseLogoSvg({ className = 'w-64 h-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 112"
      className={className}
      role="img"
      aria-label="ECLIPSE"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="eclipseRingGlow" cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.65" />
          <stop offset="78%" stopColor="#D4AF37" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="eclipseMetal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="55%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#D4AF37" />
        </linearGradient>
      </defs>

      {/* Iconic Eclipse Crest */}
      <g transform="translate(56, 56)">
        <circle r="44" fill="url(#eclipseRingGlow)" />
        <circle r="31" stroke="#D4AF37" strokeWidth="2.2" strokeOpacity="0.9" />
        <circle r="37" stroke="#8B5CF6" strokeWidth="1" strokeOpacity="0.55" strokeDasharray="6 6" />
        <circle r="27" fill="#060912" />
        <path
          d="M -20 -8 A 22 22 0 0 1 20 -8"
          stroke="#F5D061"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path d="M 0 -46 L 3 -34 L 0 -30 L -3 -34 Z" fill="#F5D061" />
        <path d="M 0 46 L 3 34 L 0 30 L -3 34 Z" fill="#A78BFA" />
      </g>

      {/* Wordmark */}
      <text
        x="122"
        y="70"
        fill="url(#eclipseMetal)"
        fontFamily="var(--font-cinzel), Georgia, serif"
        fontSize="54"
        fontWeight="700"
        letterSpacing="10"
      >
        ECLIPSE
      </text>
      <line x1="124" y1="84" x2="394" y2="84" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1" />
      <text
        x="125"
        y="101"
        fill="#CBD5E1"
        fontFamily="var(--font-jakarta), system-ui, sans-serif"
        fontSize="11.5"
        fontWeight="500"
        letterSpacing="3.8"
      >
        A ERA DAS FENDAS
      </text>
    </svg>
  );
}

export function ClassIcon({
  hunterClass,
  className = 'w-4 h-4',
}: {
  hunterClass: HunterClass;
  className?: string;
}) {
  switch (hunterClass) {
    case 'Guerreiro':
      return <Shield className={className} />;
    case 'Assassino':
      return <Swords className={className} />;
    case 'Mago':
      return <Flame className={className} />;
    case 'Arqueiro':
      return <Crosshair className={className} />;
    case 'Suporte':
      return <HeartPulse className={className} />;
    case 'Invocador':
      return <Sparkles className={className} />;
  }
}

export function HunterPortrait({
  name,
  hunterClass,
  rarity,
  accentColor,
  portrait,
  size = 'md',
}: {
  name: string;
  hunterClass: HunterClass;
  rarity: Rarity;
  accentColor: string;
  portrait?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const rc = RARITY_COLORS[rarity];

  const dims =
    size === 'sm'
      ? 'w-11 h-11 rounded-md'
      : size === 'lg'
      ? 'w-24 h-28 rounded-lg'
      : 'w-14 h-16 rounded-md';

  return (
    <div
      className={`relative shrink-0 overflow-hidden select-none ${dims}`}
      style={{
        border: `1px solid ${rc.border}`,
        background: `radial-gradient(circle at 50% 25%, ${accentColor}38, #0c1222 72%)`,
      }}
    >
      {portrait && !imgFailed ? (
        <img
          src={portrait}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center relative">
          {/* Heraldic SVG background crest for non-generated portraits */}
          <svg
            viewBox="0 0 64 72"
            className="w-full h-full"
            aria-hidden="true"
            fill="none"
          >
            <circle cx="32" cy="28" r="18" stroke={accentColor} strokeOpacity="0.45" strokeWidth="1.2" />
            <circle cx="32" cy="28" r="13" fill="#070B14" fillOpacity="0.82" />
            <path
              d="M 14 66 Q 32 42 50 66"
              fill={accentColor}
              fillOpacity="0.24"
              stroke={accentColor}
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <text
              x="32"
              y="33"
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="var(--font-cinzel), Georgia, serif"
              fontSize="16"
              fontWeight="700"
            >
              {name.slice(0, 1).toUpperCase()}
            </text>
          </svg>
          <div
            className="absolute bottom-1 right-1 p-0.5 rounded bg-[#060912]/80"
            style={{ color: accentColor }}
          >
            <ClassIcon hunterClass={hunterClass} className="w-3 h-3" />
          </div>
        </div>
      )}
      <div
        className="absolute inset-x-0 bottom-0 h-1"
        style={{ backgroundColor: rc.text, opacity: 0.78 }}
      />
    </div>
  );
}
