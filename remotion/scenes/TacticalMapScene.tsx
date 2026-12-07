import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

const REGION_PATHS: Record<string, { landmasses: string[]; highlight: string }> = {
  'indo-pacific': {
    landmasses: [
      'M 120 120 L 480 90 L 560 220 L 520 390 L 420 490 L 340 460 L 290 540 L 180 510 L 110 340 Z',
      'M 780 180 L 850 220 L 830 340 L 760 400 L 740 310 Z',
      'M 560 640 L 760 660 L 840 760 L 680 840 L 520 790 Z',
      'M 960 260 L 1120 220 L 1160 360 L 1060 460 L 940 390 Z',
    ],
    highlight: 'M 610 370 L 642 350 L 664 388 L 650 452 L 622 480 L 598 440 Z',
  },
  europe: {
    landmasses: [
      'M 140 240 L 420 180 L 640 220 L 720 380 L 540 520 L 360 490 L 180 420 Z',
      'M 760 120 L 1280 90 L 1360 560 L 820 580 L 720 360 Z',
      'M 220 580 L 540 620 L 640 820 L 260 840 Z',
    ],
    highlight: 'M 680 310 L 810 295 L 850 385 L 775 450 L 670 420 Z',
  },
  'middle-east': {
    landmasses: [
      'M 120 180 L 520 140 L 600 320 L 420 460 L 140 420 Z',
      'M 540 360 L 860 320 L 980 560 L 780 760 L 520 640 Z',
      'M 920 160 L 1360 180 L 1400 520 L 1040 480 Z',
    ],
    highlight: 'M 710 360 L 820 335 L 870 420 L 800 490 L 690 450 Z',
  },
  global: {
    landmasses: [
      'M 120 220 L 360 180 L 420 420 L 240 500 L 140 380 Z',
      'M 480 200 L 820 160 L 900 440 L 640 520 L 490 400 Z',
      'M 940 210 L 1340 190 L 1380 490 L 1060 540 L 920 380 Z',
      'M 1060 620 L 1320 640 L 1340 820 L 1090 810 Z',
    ],
    highlight: 'M 760 280 L 845 270 L 870 355 L 790 390 L 745 340 Z',
  },
};

export const TacticalMapScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const accent = scene.accentColor || '#f59e0b';
  const cfg = scene.mapConfig || {
    region: 'indo-pacific',
    focusLabel: 'CONTESTED ZONE',
    metric: '~1,200 KM',
    metricSub: 'EFFECTIVE COMBAT RADIUS',
    targetX: 46,
    targetY: 43,
    originX: 25,
    originY: 32,
    rangeRadius: 240,
  };

  const regionData = REGION_PATHS[cfg.region] || REGION_PATHS['indo-pacific'];

  const zoom = interpolate(frame, [0, Math.max(scene.durationSec * fps, 30)], [1.0, 1.14], {
    extrapolateRight: 'clamp',
  });
  const cardSpring = spring({ frame: frame - 10, fps, config: { damping: 14, stiffness: 90 } });
  const arcProgress = interpolate(frame, [15, 75], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ox = (cfg.originX / 100) * 1920;
  const oy = (cfg.originY / 100) * 1080;
  const tx = (cfg.targetX / 100) * 1920;
  const ty = (cfg.targetY / 100) * 1080;
  const mx = (ox + tx) / 2;
  const my = Math.min(oy, ty) - 160;
  const arcPath = `M ${ox} ${oy} Q ${mx} ${my} ${tx} ${ty}`;

  const pulse1 = (frame % 60) / 60;
  const pulse2 = ((frame + 30) % 60) / 60;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle at 50% 45%, #111827 0%, #05070c 72%)',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'Inter, Segoe UI, sans-serif',
      }}
    >
      {/* Animated Tactical Grid */}
      <svg
        width="1920"
        height="1080"
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: `${cfg.targetX}% ${cfg.targetY}%`,
        }}
      >
        <defs>
          <pattern id="tac-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          </pattern>
          <filter id="glow-amber">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="1920" height="1080" fill="url(#tac-grid)" />

        {/* Subtle city lights / tactical dots */}
        {Array.from({ length: 42 }).map((_, i) => {
          const cx = ((i * 239 + 110) % 1760) + 80;
          const cy = ((i * 157 + 90) % 880) + 90;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={i % 4 === 0 ? 2.5 : 1.5}
              fill="rgba(254, 243, 199, 0.22)"
            />
          );
        })}

        {/* Landmasses */}
        <g transform="translate(220, 60)">
          {regionData.landmasses.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#121a28"
              stroke="rgba(148, 163, 184, 0.22)"
              strokeWidth="2"
            />
          ))}
          {/* Highlighted Strategic Territory */}
          <path
            d={regionData.highlight}
            fill={`${accent}cc`}
            stroke="#fef3c7"
            strokeWidth="3"
            filter="url(#glow-amber)"
          />
        </g>

        {/* Radar Range Rings around Target */}
        <circle
          cx={tx}
          cy={ty}
          r={cfg.rangeRadius * (0.4 + 0.6 * cardSpring)}
          fill={`${accent}14`}
          stroke={`${accent}88`}
          strokeWidth="2"
          strokeDasharray="10 8"
        />
        <circle
          cx={tx}
          cy={ty}
          r={cfg.rangeRadius * 0.55}
          fill="none"
          stroke={`${accent}44`}
          strokeWidth="1.5"
        />

        {/* Expanding Radar Pulses */}
        <circle
          cx={tx}
          cy={ty}
          r={20 + pulse1 * cfg.rangeRadius}
          fill="none"
          stroke={accent}
          strokeOpacity={1 - pulse1}
          strokeWidth="2.5"
        />
        <circle
          cx={tx}
          cy={ty}
          r={20 + pulse2 * cfg.rangeRadius}
          fill="none"
          stroke={accent}
          strokeOpacity={1 - pulse2}
          strokeWidth="2"
        />

        {/* Flight / Missile Trajectory Arc */}
        <path
          d={arcPath}
          fill="none"
          stroke="#ef4444"
          strokeWidth="4"
          strokeDasharray="1200"
          strokeDashoffset={1200 * (1 - arcProgress)}
          filter="url(#glow-amber)"
        />

        {/* Origin & Target Nodes */}
        <circle cx={ox} cy={oy} r="9" fill="#38bdf8" stroke="#ffffff" strokeWidth="3" />
        <circle cx={tx} cy={ty} r="11" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
      </svg>

      {/* Top HUD Bar */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'rgba(15, 23, 42, 0.85)',
            border: `1px solid ${accent}66`,
            borderRadius: 8,
            padding: '10px 20px',
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
          <span
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: '#e2e8f0',
              textTransform: 'uppercase',
            }}
          >
            {scene.topLabel || 'TACTICAL THEATER OVERVIEW'}
          </span>
        </div>
        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 18,
            color: 'rgba(148,163,184,0.8)',
            letterSpacing: '0.12em',
          }}
        >
          LAT 25.03° N · LON 121.56° E
        </div>
      </div>

      {/* Right Callout Metric Box (Vox / Bloomberg Documentary Style) */}
      <div
        style={{
          position: 'absolute',
          right: 110,
          top: 300,
          width: 560,
          opacity: cardSpring,
          transform: `translateY(${(1 - cardSpring) * 40}px)`,
        }}
      >
        <div
          style={{
            borderLeft: `6px solid ${accent}`,
            background: 'rgba(7, 11, 20, 0.82)',
            backdropFilter: 'blur(12px)',
            padding: '32px 38px',
            borderRadius: '0 14px 14px 0',
            boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
          }}
        >
          <div
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 20,
              fontWeight: 700,
              color: accent,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            {cfg.focusLabel}
          </div>
          <div
            style={{
              fontSize: 92,
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.0,
              letterSpacing: '-0.03em',
              textShadow: `0 0 32px ${accent}55`,
            }}
          >
            {cfg.metric}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 600,
              color: '#cbd5e1',
              marginTop: 14,
              letterSpacing: '0.04em',
            }}
          >
            {cfg.metricSub}
          </div>
          {scene.subtext && (
            <div style={{ fontSize: 21, color: '#94a3b8', marginTop: 14, lineHeight: 1.45 }}>
              {scene.subtext}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
