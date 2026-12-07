import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

export const LineChartScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const accent = scene.accentColor || '#f59e0b';
  const cfg = scene.chartConfig || {
    title: 'Global Stealth Fighter Fleet Growth',
    unit: 'Aircraft Delivered',
    badgeText: 'DEFENSE INTELLIGENCE DATA',
    points: [
      { label: '2018', value: 340 },
      { label: '2020', value: 590 },
      { label: '2022', value: 875 },
      { label: '2024', value: 1120 },
      { label: '2026', value: 1380 },
    ],
  };

  const points = cfg.points && cfg.points.length >= 2 ? cfg.points : [
    { label: '2020', value: 100 },
    { label: '2025', value: 250 },
  ];

  const maxVal = Math.max(...points.map((p) => p.value), 1) * 1.18;
  const chartLeft = 180;
  const chartRight = 1720;
  const chartTop = 270;
  const chartBottom = 810;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;

  const coords = points.map((pt, idx) => {
    const x = chartLeft + (idx / (points.length - 1)) * chartW;
    const y = chartBottom - (pt.value / maxVal) * chartH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${chartBottom} L ${coords[0].x} ${chartBottom} Z`;

  const totalFrames = Math.max(scene.durationSec * fps, 45);
  const drawProgress = interpolate(frame, [12, Math.min(110, totalFrames * 0.72)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const clipW = chartW * drawProgress + 20;

  const headerOpacity = spring({ frame, fps, config: { damping: 16 } });
  const endBadgeSpring = spring({
    frame: frame - Math.min(100, Math.round(totalFrames * 0.65)),
    fps,
    config: { damping: 14, stiffness: 110 },
  });

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
    val: Math.round(maxVal * r),
    y: chartBottom - chartH * r,
  }));

  const last = coords[coords.length - 1];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #0b101b 0%, #060911 100%)',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'Inter, Segoe UI, sans-serif',
      }}
    >
      {/* Header */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 110,
          right: 110,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          opacity: headerOpacity,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 19,
              fontWeight: 700,
              color: accent,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              marginBottom: 10,
            }}
          >
            {cfg.badgeText || scene.topLabel || 'STATISTICAL ANALYSIS'}
          </div>
          <div style={{ fontSize: 54, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em' }}>
            {cfg.title}
          </div>
        </div>
        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 22,
            color: '#94a3b8',
            background: 'rgba(30,41,59,0.7)',
            border: '1px solid rgba(148,163,184,0.2)',
            padding: '10px 20px',
            borderRadius: 8,
          }}
        >
          {cfg.unit}
        </div>
      </div>

      {/* SVG Chart */}
      <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
          </linearGradient>
          <clipPath id="reveal-clip">
            <rect x={chartLeft - 10} y={chartTop - 40} width={clipW} height={chartH + 80} />
          </clipPath>
        </defs>

        {/* Horizontal Y Grid Lines */}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={chartLeft}
              y1={t.y}
              x2={chartRight}
              y2={t.y}
              stroke="rgba(148,163,184,0.16)"
              strokeWidth="1.5"
              strokeDasharray={i === 0 ? 'none' : '6 6'}
            />
            <text
              x={chartLeft - 24}
              y={t.y + 7}
              textAnchor="end"
              fill="#94a3b8"
              fontSize="22"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.val.toLocaleString('en-US')}
            </text>
          </g>
        ))}

        {/* Animated Area + Stroke */}
        <g clipPath="url(#reveal-clip)">
          <path d={areaPath} fill="url(#chart-fill)" />
          <path
            d={linePath}
            fill="none"
            stroke={accent}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {coords.map((c, i) => (
            <circle
              key={i}
              cx={c.x}
              cy={c.y}
              r="8"
              fill="#0b101b"
              stroke={accent}
              strokeWidth="4"
            />
          ))}
        </g>

        {/* X-Axis Labels */}
        {coords.map((c, i) => (
          <text
            key={i}
            x={c.x}
            y={chartBottom + 44}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize="24"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            {c.label}
          </text>
        ))}

        {/* Final Point Callout Pill */}
        <g
          transform={`translate(${last.x - 120}, ${last.y - 86})`}
          opacity={endBadgeSpring}
        >
          <rect
            x="0"
            y="0"
            width="150"
            height="56"
            rx="10"
            fill={accent}
          />
          <text
            x="75"
            y="38"
            textAnchor="middle"
            fill="#090d16"
            fontSize="28"
            fontWeight="900"
            fontFamily="Inter, sans-serif"
          >
            {last.value.toLocaleString('en-US')}
          </text>
        </g>
      </svg>
    </div>
  );
};
