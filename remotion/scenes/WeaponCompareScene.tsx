import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

export const WeaponCompareScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cfg = scene.compareConfig || {
    title: '5th-Generation Air Superiority Comparison',
    leftName: 'F-35A LIGHTNING II',
    rightName: 'SU-57 FELON',
    leftColor: '#38bdf8',
    rightColor: '#ef4444',
    rows: [
      { label: 'Stealth Signature (RCS)', leftVal: 96, rightVal: 52, leftText: '0.001 m²', rightText: '~0.1–0.5 m²' },
      { label: 'Active Fleet Size', leftVal: 95, rightVal: 12, leftText: '1,100+ units', rightText: '~30 units' },
      { label: 'Top Speed', leftVal: 72, rightVal: 92, leftText: 'Mach 1.6', rightText: 'Mach 2.0' },
      { label: 'Sensor Fusion & AESA', leftVal: 98, rightVal: 74, leftText: 'AN/APG-81', rightText: 'N036 Byelka' },
    ],
  };

  const leftColor = cfg.leftColor || '#38bdf8';
  const rightColor = cfg.rightColor || '#ef4444';
  const headerSpring = spring({ frame, fps, config: { damping: 16 } });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg, #070b14 0%, #101829 100%)',
        position: 'relative',
        padding: '64px 100px',
        fontFamily: 'Inter, Segoe UI, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Header */}
      <div style={{ opacity: headerSpring, marginBottom: 42 }}>
        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 20,
            fontWeight: 700,
            color: scene.accentColor || '#f59e0b',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          {scene.topLabel || 'TECHNICAL SPEC COMPARISON'}
        </div>
        <div style={{ fontSize: 52, fontWeight: 900, color: '#ffffff', marginTop: 8 }}>
          {cfg.title}
        </div>
      </div>

      {/* Competitor Column Headers */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 220px 1fr',
          alignItems: 'center',
          marginBottom: 34,
          gap: 24,
        }}
      >
        <div
          style={{
            background: `${leftColor}1a`,
            border: `2px solid ${leftColor}`,
            borderRadius: 12,
            padding: '18px 28px',
            fontSize: 30,
            fontWeight: 800,
            color: leftColor,
            textAlign: 'right',
            letterSpacing: '0.04em',
          }}
        >
          {cfg.leftName}
        </div>
        <div
          style={{
            textAlign: 'center',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 28,
            fontWeight: 800,
            color: '#94a3b8',
          }}
        >
          VS
        </div>
        <div
          style={{
            background: `${rightColor}1a`,
            border: `2px solid ${rightColor}`,
            borderRadius: 12,
            padding: '18px 28px',
            fontSize: 30,
            fontWeight: 800,
            color: rightColor,
            textAlign: 'left',
            letterSpacing: '0.04em',
          }}
        >
          {cfg.rightName}
        </div>
      </div>

      {/* Animated Spec Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
        {cfg.rows.map((row, idx) => {
          const rowSpring = spring({
            frame: frame - (12 + idx * 10),
            fps,
            config: { damping: 14, stiffness: 85 },
          });
          const leftPct = Math.max(6, Math.min(100, row.leftVal)) * rowSpring;
          const rightPct = Math.max(6, Math.min(100, row.rightVal)) * rowSpring;

          return (
            <div
              key={idx}
              style={{
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                borderRadius: 14,
                padding: '20px 28px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <span style={{ fontSize: 26, fontWeight: 800, color: '#f8fafc' }}>
                  {row.leftText}
                </span>
                <span
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 20,
                    fontWeight: 700,
                    color: '#cbd5e1',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                  }}
                >
                  {row.label}
                </span>
                <span style={{ fontSize: 26, fontWeight: 800, color: '#f8fafc' }}>
                  {row.rightText}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 16px 1fr', alignItems: 'center' }}>
                {/* Left bar grows right-to-left */}
                <div
                  style={{
                    height: 22,
                    background: 'rgba(30, 41, 59, 0.85)',
                    borderRadius: '10px 0 0 10px',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${leftPct}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, ${leftColor}88, ${leftColor})`,
                      borderRadius: '10px 0 0 10px',
                      boxShadow: `0 0 18px ${leftColor}66`,
                    }}
                  />
                </div>

                <div style={{ height: 28, width: 4, background: '#475569', margin: '0 auto' }} />

                {/* Right bar grows left-to-right */}
                <div
                  style={{
                    height: 22,
                    background: 'rgba(30, 41, 59, 0.85)',
                    borderRadius: '0 10px 10px 0',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${rightPct}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, ${rightColor}, ${rightColor}88)`,
                      borderRadius: '0 10px 10px 0',
                      boxShadow: `0 0 18px ${rightColor}66`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
