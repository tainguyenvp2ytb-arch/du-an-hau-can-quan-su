import React from 'react';
import { Img, Video, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

interface Props {
  scene: Scene;
  resolveUrl: (url?: string) => string | undefined;
}

export const StatCounterScene: React.FC<Props> = ({ scene, resolveUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const accent = scene.accentColor || '#f59e0b';
  const cfg = scene.counterConfig || {
    prefix: '$',
    startValue: 0,
    endValue: 82,
    suffix: 'M',
    caption: 'UNIT FLYAWAY COST PER AIRCRAFT',
    badgeText: 'PENTAGON BUDGET DATA',
  };

  const totalFrames = Math.max(scene.durationSec * fps, 30);
  const countProgress = interpolate(frame, [10, Math.min(85, totalFrames * 0.7)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Ease out cubic
  const eased = 1 - Math.pow(1 - countProgress, 3);
  const currentValue = Math.round(cfg.startValue + (cfg.endValue - cfg.startValue) * eased);

  const scaleSpring = spring({ frame: frame - 4, fps, config: { damping: 13, stiffness: 100 } });
  const bgScale = interpolate(frame, [0, totalFrames], [1.02, 1.12], { extrapolateRight: 'clamp' });
  const mediaSrc = resolveUrl(scene.mediaUrl);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#090d16',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'Inter, Segoe UI, sans-serif',
      }}
    >
      {/* Background Footage / Image or Stylized Blueprint */}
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
            transform: `scale(${bgScale})`,
            filter: 'brightness(0.42) contrast(1.12)',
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
            transform: `scale(${bgScale})`,
            filter: 'brightness(0.42) contrast(1.12)',
          }}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 45%, #1e293b 0%, #090d16 70%)',
          }}
        >
          <svg width="1920" height="1080" style={{ opacity: 0.2 }}>
            <defs>
              <pattern id="counter-grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#64748b" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="1920" height="1080" fill="url(#counter-grid)" />
          </svg>
        </div>
      )}

      {/* Dark Radial Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(5,8,15,0.25) 0%, rgba(5,8,15,0.88) 100%)',
        }}
      />

      {/* Top Left Label */}
      {scene.topLabel && (
        <div
          style={{
            position: 'absolute',
            top: 48,
            left: 64,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 20,
            fontWeight: 700,
            color: accent,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          {scene.topLabel}
        </div>
      )}

      {/* Center Hero Counter */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${0.88 + 0.12 * scaleSpring})`,
          opacity: scaleSpring,
          paddingBottom: 60,
        }}
      >
        {cfg.badgeText && (
          <div
            style={{
              background: `${accent}22`,
              border: `1.5px solid ${accent}`,
              color: accent,
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.18em',
              padding: '8px 22px',
              borderRadius: 999,
              marginBottom: 26,
              textTransform: 'uppercase',
            }}
          >
            {cfg.badgeText}
          </div>
        )}

        <div
          style={{
            fontSize: 184,
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '-0.04em',
            lineHeight: 1.0,
            textShadow: `0 12px 50px rgba(0,0,0,0.85), 0 0 42px ${accent}55`,
            display: 'flex',
            alignItems: 'baseline',
          }}
        >
          <span style={{ color: accent }}>{cfg.prefix}</span>
          <span>{currentValue.toLocaleString('en-US')}</span>
          <span style={{ color: accent, marginLeft: 6 }}>{cfg.suffix}</span>
        </div>

        <div
          style={{
            marginTop: 24,
            fontSize: 34,
            fontWeight: 700,
            color: '#e2e8f0',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            textAlign: 'center',
            maxWidth: 1200,
            textShadow: '0 4px 16px rgba(0,0,0,0.9)',
          }}
        >
          {cfg.caption}
        </div>

        {scene.subtext && (
          <div
            style={{
              marginTop: 14,
              fontSize: 24,
              color: '#94a3b8',
              maxWidth: 1000,
              textAlign: 'center',
            }}
          >
            {scene.subtext}
          </div>
        )}
      </div>
    </div>
  );
};
