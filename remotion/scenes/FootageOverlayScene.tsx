import React from 'react';
import { Img, Video, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

interface Props {
  scene: Scene;
  resolveUrl: (url?: string) => string | undefined;
}

export const FootageOverlayScene: React.FC<Props> = ({ scene, resolveUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const accent = scene.accentColor || '#f59e0b';
  const totalFrames = Math.max(scene.durationSec * fps, 30);
  const scale = interpolate(frame, [0, totalFrames], [1.0, 1.1], { extrapolateRight: 'clamp' });
  const cardSpring = spring({ frame: frame - 8, fps, config: { damping: 15 } });
  const mediaSrc = resolveUrl(scene.mediaUrl);
  const ov = scene.overlayConfig || {
    classification: 'AEROSPACE BRIEFING // OPEN SOURCE',
    stat1Label: 'MAX PAYLOAD',
    stat1Value: '8,160 KG',
    stat2Label: 'COMBAT RADIUS',
    stat2Value: '1,239 KM',
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#060a12',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'Inter, Segoe UI, sans-serif',
      }}
    >
      {mediaSrc && scene.mediaType === 'video' ? (
        <Video
          src={mediaSrc}
          muted
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale})`,
            filter: 'brightness(0.75) contrast(1.08)',
          }}
        />
      ) : mediaSrc && scene.mediaType === 'image' ? (
        <Img
          src={mediaSrc}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale})`,
            filter: 'brightness(0.75) contrast(1.08)',
          }}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(145deg, #0f172a 0%, #050810 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Stylized Tactical Blueprint Silhouette Placeholder */}
          <svg width="900" height="460" viewBox="0 0 900 460" style={{ opacity: 0.25 }}>
            <circle cx="450" cy="230" r="190" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="8 8" />
            <circle cx="450" cy="230" r="120" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
            <line x1="120" y1="230" x2="780" y2="230" stroke="#94a3b8" strokeWidth="1" />
            <line x1="450" y1="20" x2="450" y2="440" stroke="#94a3b8" strokeWidth="1" />
            <polygon
              points="450,80 515,215 650,275 510,275 490,340 450,315 410,340 390,275 250,275 385,215"
              fill={`${accent}33`}
              stroke={accent}
              strokeWidth="3"
            />
          </svg>
        </div>
      )}

      {/* Cinematic Gradient Scrim */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(4,7,13,0.65) 0%, rgba(4,7,13,0.12) 45%, rgba(4,7,13,0.88) 100%)',
        }}
      />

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
            background: 'rgba(10, 15, 28, 0.84)',
            borderLeft: `4px solid ${accent}`,
            padding: '10px 20px',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 19,
            fontWeight: 700,
            color: '#f1f5f9',
            letterSpacing: '0.14em',
          }}
        >
          {ov.classification || scene.topLabel}
        </div>
        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 18,
            color: accent,
            background: 'rgba(10, 15, 28, 0.72)',
            padding: '8px 16px',
            borderRadius: 6,
            border: `1px solid ${accent}44`,
          }}
        >
          REC ● 30FPS
        </div>
      </div>

      {/* Lower-Third Technical Box */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          bottom: 200,
          maxWidth: 820,
          opacity: cardSpring,
          transform: `translateX(${(1 - cardSpring) * -50}px)`,
        }}
      >
        <div
          style={{
            background: 'rgba(8, 12, 22, 0.86)',
            border: '1px solid rgba(255,255,255,0.14)',
            borderLeft: `6px solid ${accent}`,
            backdropFilter: 'blur(12px)',
            borderRadius: '0 14px 14px 0',
            padding: '26px 34px',
          }}
        >
          <div style={{ fontSize: 42, fontWeight: 900, color: '#ffffff', lineHeight: 1.15 }}>
            {scene.headline || scene.title}
          </div>
          {scene.subtext && (
            <div style={{ fontSize: 22, color: '#cbd5e1', marginTop: 10 }}>{scene.subtext}</div>
          )}
          <div style={{ display: 'flex', gap: 40, marginTop: 22, paddingTop: 18, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            <div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 15, color: '#94a3b8', letterSpacing: '0.12em' }}>
                {ov.stat1Label}
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: accent, marginTop: 4 }}>
                {ov.stat1Value}
              </div>
            </div>
            <div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 15, color: '#94a3b8', letterSpacing: '0.12em' }}>
                {ov.stat2Label}
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#38bdf8', marginTop: 4 }}>
                {ov.stat2Value}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
