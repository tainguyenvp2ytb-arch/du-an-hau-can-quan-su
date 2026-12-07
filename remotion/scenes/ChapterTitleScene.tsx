import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

export const ChapterTitleScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const accent = scene.accentColor || '#f59e0b';
  const titleSpring = spring({ frame: frame - 6, fps, config: { damping: 14, stiffness: 90 } });
  const radarAngle = (frame * 3.5) % 360;
  const barWidth = interpolate(frame, [10, 48], [0, 320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle at 50% 50%, #131c2e 0%, #05080f 75%)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Inter, Segoe UI, sans-serif',
      }}
    >
      {/* Rotating Radar Background */}
      <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0, opacity: 0.28 }}>
        <circle cx="960" cy="540" r="240" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="6 6" />
        <circle cx="960" cy="540" r="420" fill="none" stroke="#64748b" strokeWidth="1" />
        <circle cx="960" cy="540" r="600" fill="none" stroke="#334155" strokeWidth="1" />
        <line x1="960" y1="0" x2="960" y2="1080" stroke="#1e293b" strokeWidth="1.5" />
        <line x1="0" y1="540" x2="1920" y2="540" stroke="#1e293b" strokeWidth="1.5" />
        <g transform={`rotate(${radarAngle} 960 540)`}>
          <line x1="960" y1="540" x2="960" y2="120" stroke={accent} strokeWidth="3" />
          <path d="M 960 540 L 960 120 A 420 420 0 0 1 1220 210 Z" fill={`${accent}22`} />
        </g>
      </svg>

      {/* Corner Brackets */}
      <div style={{ position: 'absolute', top: 56, left: 64, width: 48, height: 48, borderTop: `3px solid ${accent}`, borderLeft: `3px solid ${accent}` }} />
      <div style={{ position: 'absolute', top: 56, right: 64, width: 48, height: 48, borderTop: `3px solid ${accent}`, borderRight: `3px solid ${accent}` }} />
      <div style={{ position: 'absolute', bottom: 56, left: 64, width: 48, height: 48, borderBottom: `3px solid ${accent}`, borderLeft: `3px solid ${accent}` }} />
      <div style={{ position: 'absolute', bottom: 56, right: 64, width: 48, height: 48, borderBottom: `3px solid ${accent}`, borderRight: `3px solid ${accent}` }} />

      {/* Center Content */}
      <div
        style={{
          zIndex: 10,
          textAlign: 'center',
          maxWidth: 1400,
          padding: '0 80px',
          opacity: titleSpring,
          transform: `translateY(${(1 - titleSpring) * 32}px)`,
        }}
      >
        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 24,
            fontWeight: 700,
            color: accent,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            marginBottom: 24,
          }}
        >
          {scene.topLabel || `PART ${scene.partId} // INTELLIGENCE BRIEFING`}
        </div>

        <div
          style={{
            fontSize: 84,
            fontWeight: 900,
            color: '#ffffff',
            lineHeight: 1.08,
            letterSpacing: '-0.03em',
            textShadow: '0 10px 40px rgba(0,0,0,0.75)',
          }}
        >
          {scene.headline || scene.title}
        </div>

        <div
          style={{
            width: barWidth,
            height: 5,
            background: accent,
            margin: '34px auto',
            borderRadius: 4,
            boxShadow: `0 0 20px ${accent}`,
          }}
        />

        {scene.subtext && (
          <div style={{ fontSize: 30, color: '#cbd5e1', fontWeight: 500, lineHeight: 1.4 }}>
            {scene.subtext}
          </div>
        )}
      </div>
    </div>
  );
};
