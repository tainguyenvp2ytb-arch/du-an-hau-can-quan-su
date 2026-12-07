import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Scene } from '../../shared/types';

/**
 * Defense Intelligence Dark — Full 9-Component Remotion Suite
 * Implements 100% of component_catalog.md from defense-econ-scriptwriter:
 *  1. KineticHeroCounter
 *  2. TacticalChapterHUD
 *  3. UnitCostBreakdown
 *  4. SankeyMoneyFlow
 *  5. AnimatedDataChart
 *  6. GlobalLogisticsMap
 *  7. SupplyChainGraph
 *  8. ReportQuoteCard
 *  9. CostExchangeScale
 */

const THEME = {
  bg: '#0B0F17',
  panel: 'rgba(15, 23, 42, 0.84)',
  border: 'rgba(148, 163, 184, 0.18)',
  blue: '#38BDF8',
  amber: '#F59E0B',
  red: '#EF4444',
  green: '#10B981',
  text: '#F8FAFC',
  muted: '#94A3B8',
};

function useActiveBeatIndex(scene: Scene): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const beats = scene.subBeats || [];
  if (beats.length === 0) {
    return Math.floor((sec / Math.max(scene.durationSec, 1)) * 4);
  }
  let idx = -1;
  beats.forEach((b, i) => {
    const t =
      typeof b.triggerSec === 'number'
        ? b.triggerSec
        : ((i + 0.5) / (beats.length + 0.5)) * scene.durationSec;
    if (sec >= t) idx = i;
  });
  return idx;
}

const DefenseShell: React.FC<{
  topLabel?: string;
  sourceCitation?: string;
  accent?: string;
  children: React.ReactNode;
}> = ({ topLabel, sourceCitation, accent = THEME.amber, children }) => (
  <div
    style={{
      width: '100%',
      height: '100%',
      background: 'radial-gradient(circle at 50% 35%, #121a2b 0%, #0B0F17 75%)',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: 'Inter, Segoe UI, sans-serif',
      color: THEME.text,
      boxSizing: 'border-box',
    }}
  >
    {/* Subtle Blueprint Grid */}
    <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0, opacity: 0.16, pointerEvents: 'none' }}>
      <defs>
        <pattern id="def-grid" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M 64 0 L 0 0 0 64" fill="none" stroke="#64748b" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="1920" height="1080" fill="url(#def-grid)" />
    </svg>

    {/* Top HUD Strip */}
    <div
      style={{
        position: 'absolute',
        top: 38,
        left: 72,
        right: 72,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 10,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 18px',
          background: 'rgba(11, 15, 23, 0.85)',
          borderLeft: `4px solid ${accent}`,
          borderTop: `1px solid ${THEME.border}`,
          borderRight: `1px solid ${THEME.border}`,
          borderBottom: `1px solid ${THEME.border}`,
          borderRadius: '0 8px 8px 0',
        }}
      >
        <div style={{ width: 9, height: 9, borderRadius: '50%', background: accent }} />
        <span
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.15em',
            color: '#e2e8f0',
            textTransform: 'uppercase',
          }}
        >
          {topLabel || 'DEFENSE ECONOMICS // INTELLIGENCE BRIEFING'}
        </span>
      </div>
      {sourceCitation && (
        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 15,
            color: '#94a3b8',
            background: 'rgba(11, 15, 23, 0.72)',
            padding: '7px 14px',
            borderRadius: 6,
            border: `1px solid ${THEME.border}`,
            maxWidth: 720,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          SRC: {sourceCitation}
        </div>
      )}
    </div>

    {/* Main Content Slot */}
    <div style={{ position: 'absolute', inset: '108px 72px 175px 72px', zIndex: 5 }}>
      {children}
    </div>
  </div>
);

/* 1. KineticHeroCounter */
export const KineticHeroCounterView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const steps: { label: string; value: string; color?: string }[] = props.counter_steps || [
    { label: 'HEADLINE PRICE', value: '$13.3B', color: THEME.blue },
    { label: 'FULL SYSTEM', value: '$30.0B', color: THEME.amber },
    { label: '50-YEAR LIFECYCLE', value: '$50.0B+', color: THEME.red },
  ];

  const totalFrames = Math.max(scene.durationSec * fps, 45);
  const beatIdx = useActiveBeatIndex(scene);
  const progressIdx = Math.min(
    steps.length - 1,
    Math.max(0, Math.floor((frame / totalFrames) * steps.length), Math.min(beatIdx + 1, steps.length - 1))
  );
  const active = steps[progressIdx] || steps[0];
  const activeColor = active.color || THEME.amber;
  const pop = spring({ frame: frame % Math.max(Math.floor(totalFrames / steps.length), 24), fps, config: { damping: 12 } });

  return (
    <DefenseShell topLabel={scene.topLabel || scene.title} sourceCitation={scene.sourceCitation} accent={activeColor}>
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        {/* Background Schematic Radar Ring */}
        <svg width="1000" height="460" style={{ position: 'absolute', opacity: 0.14 }}>
          <ellipse cx="500" cy="230" rx="440" ry="170" fill="none" stroke={activeColor} strokeWidth="2" strokeDasharray="10 8" />
          <line x1="60" y1="230" x2="940" y2="230" stroke="#64748b" strokeWidth="1.5" />
          <polygon points="180,230 330,170 760,175 840,230 760,285 330,290" fill={`${activeColor}28`} stroke={activeColor} strokeWidth="2.5" />
        </svg>

        <div
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: '0.2em',
            color: activeColor,
            padding: '10px 26px',
            borderRadius: 999,
            background: `${activeColor}1a`,
            border: `2px solid ${activeColor}`,
            marginBottom: 22,
          }}
        >
          {active.label}
        </div>

        <div
          style={{
            fontSize: 174,
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '-0.04em',
            lineHeight: 1,
            transform: `scale(${0.92 + 0.08 * pop})`,
            textShadow: `0 0 48px ${activeColor}66, 0 12px 30px rgba(0,0,0,0.8)`,
          }}
        >
          {active.value}
        </div>

        {/* Escalation Step Strip */}
        <div style={{ display: 'flex', gap: 20, marginTop: 44 }}>
          {steps.map((st, i) => {
            const isCurrent = i === progressIdx;
            const isPassed = i <= progressIdx;
            const c = st.color || THEME.amber;
            return (
              <div
                key={i}
                style={{
                  minWidth: 250,
                  padding: '16px 22px',
                  borderRadius: 12,
                  background: isCurrent ? `${c}24` : 'rgba(15, 23, 42, 0.72)',
                  border: `2px solid ${isCurrent ? c : isPassed ? `${c}66` : 'rgba(148,163,184,0.16)'}`,
                  opacity: isPassed ? 1 : 0.42,
                }}
              >
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, color: isCurrent ? c : '#94a3b8', fontWeight: 700 }}>
                  {st.label}
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#ffffff', marginTop: 4 }}>{st.value}</div>
              </div>
            );
          })}
        </div>
      </div>
    </DefenseShell>
  );
};

/* 2. TacticalChapterHUD */
export const TacticalChapterHUDView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const headline: string = props.headline || scene.headline || scene.title;
  const stats: { label: string; value: string }[] = props.stats_strip || [];
  const nextTease: string | undefined = props.next_episode_tease;
  const sp = spring({ frame, fps, config: { damping: 14 } });
  const radarAngle = (frame * 2.5) % 360;

  return (
    <DefenseShell topLabel={scene.topLabel || `${scene.partId} // STRATEGIC THESIS`} sourceCitation={scene.sourceCitation} accent={THEME.blue}>
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
        <svg width="780" height="780" style={{ position: 'absolute', opacity: 0.16, pointerEvents: 'none' }}>
          <circle cx="390" cy="390" r="320" fill="none" stroke={THEME.blue} strokeWidth="1.5" strokeDasharray="8 8" />
          <circle cx="390" cy="390" r="200" fill="none" stroke="#64748b" strokeWidth="1" />
          <g transform={`rotate(${radarAngle} 390 390)`}>
            <line x1="390" y1="390" x2="390" y2="70" stroke={THEME.blue} strokeWidth="3" />
          </g>
        </svg>

        <div
          style={{
            fontSize: 68,
            fontWeight: 900,
            lineHeight: 1.12,
            maxWidth: 1480,
            letterSpacing: '-0.025em',
            opacity: sp,
            transform: `translateY(${(1 - sp) * 28}px)`,
            textShadow: '0 8px 32px rgba(0,0,0,0.75)',
          }}
        >
          {headline}
        </div>

        {stats.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(stats.length, 4)}, 1fr)`, gap: 22, width: '100%', maxWidth: 1480, marginTop: 48 }}>
            {stats.map((st, idx) => {
              const cardSp = spring({ frame: frame - (10 + idx * 8), fps, config: { damping: 14 } });
              return (
                <div
                  key={idx}
                  style={{
                    background: THEME.panel,
                    border: `1px solid ${THEME.border}`,
                    borderTop: `4px solid ${idx % 2 === 0 ? THEME.blue : THEME.amber}`,
                    borderRadius: 14,
                    padding: '24px 22px',
                    opacity: cardSp,
                    transform: `translateY(${(1 - cardSp) * 24}px)`,
                  }}
                >
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 15, color: THEME.muted, fontWeight: 700, letterSpacing: '0.1em' }}>
                    {st.label}
                  </div>
                  <div style={{ fontSize: 44, fontWeight: 900, color: '#ffffff', marginTop: 10 }}>{st.value}</div>
                </div>
              );
            })}
          </div>
        )}

        {nextTease && (
          <div
            style={{
              marginTop: 40,
              padding: '14px 28px',
              borderRadius: 999,
              background: 'rgba(245, 158, 11, 0.16)',
              border: '1.5px solid #F59E0B',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 21,
              fontWeight: 700,
              color: '#FCD34D',
              letterSpacing: '0.08em',
            }}
          >
            ▶ {nextTease}
          </div>
        )}
      </div>
    </DefenseShell>
  );
};

/* 3. UnitCostBreakdown */
export const UnitCostBreakdownView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const assetName: string = props.asset_name || scene.title;
  const totalLabel: string = props.total_label || '';
  const items: { name: string; value?: string; share_pct: number; color?: string }[] = props.items || [];

  return (
    <DefenseShell topLabel={scene.topLabel || 'UNIT COST BREAKDOWN'} sourceCitation={scene.sourceCitation} accent={THEME.amber}>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28 }}>
          <div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 18, color: THEME.blue, fontWeight: 700, letterSpacing: '0.14em' }}>
              COST ARCHITECTURE
            </div>
            <div style={{ fontSize: 48, fontWeight: 900, marginTop: 4 }}>{assetName}</div>
          </div>
          {totalLabel && (
            <div
              style={{
                background: 'rgba(245, 158, 11, 0.16)',
                border: '2px solid #F59E0B',
                borderRadius: 12,
                padding: '12px 24px',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 28,
                fontWeight: 900,
                color: '#FBBF24',
              }}
            >
              {totalLabel}
            </div>
          )}
        </div>

        {/* Stacked Summary Bar */}
        <div style={{ height: 34, borderRadius: 10, overflow: 'hidden', display: 'flex', background: '#1e293b', marginBottom: 34, border: `1px solid ${THEME.border}` }}>
          {items.map((it, i) => {
            const w = spring({ frame: frame - i * 6, fps, config: { damping: 16 } }) * Math.max(it.share_pct || 10, 5);
            return (
              <div
                key={i}
                style={{
                  width: `${w}%`,
                  background: it.color || THEME.blue,
                  borderRight: '2px solid #0B0F17',
                }}
              />
            );
          })}
        </div>

        {/* Itemized Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {items.map((it, idx) => {
            const sp = spring({ frame: frame - (8 + idx * 8), fps, config: { damping: 14 } });
            const c = it.color || THEME.blue;
            return (
              <div
                key={idx}
                style={{
                  background: THEME.panel,
                  border: `1px solid ${THEME.border}`,
                  borderLeft: `6px solid ${c}`,
                  borderRadius: 12,
                  padding: '18px 24px',
                  opacity: sp,
                  transform: `translateX(${(1 - sp) * -32}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 24, fontWeight: 700, color: '#f8fafc' }}>{it.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontFamily: 'JetBrains Mono, monospace' }}>
                    {it.value && <span style={{ fontSize: 24, fontWeight: 800, color: c }}>{it.value}</span>}
                    <span style={{ fontSize: 22, fontWeight: 700, color: '#cbd5e1', minWidth: 68, textAlign: 'right' }}>
                      {it.share_pct}%
                    </span>
                  </div>
                </div>
                <div style={{ height: 14, borderRadius: 8, background: 'rgba(30,41,59,0.9)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, it.share_pct) * sp}%`, height: '100%', background: c, borderRadius: 8 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DefenseShell>
  );
};

/* 4. SankeyMoneyFlow */
export const SankeyMoneyFlowView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const title: string = props.title || scene.title;
  const total: string = props.total || '';
  const nodes: { source: string; target: string; value: number; unit?: string; color?: string }[] = props.nodes || [];
  const totalVal = nodes.reduce((s, n) => s + (Number(n.value) || 1), 0) || 1;
  const flowProg = interpolate(frame, [8, 55], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <DefenseShell topLabel={scene.topLabel || 'CAPITAL & FORCE FLOW'} sourceCitation={scene.sourceCitation} accent={THEME.blue}>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 44, fontWeight: 900 }}>{title}</div>
          {total && (
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 28, fontWeight: 900, color: THEME.amber, background: 'rgba(245,158,11,0.14)', border: '1.5px solid #F59E0B', padding: '10px 22px', borderRadius: 10 }}>
              {total}
            </div>
          )}
        </div>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '380px 1fr 560px', alignItems: 'center' }}>
          {/* Source Trunk */}
          <div
            style={{
              height: '82%',
              background: 'linear-gradient(180deg, rgba(56,189,248,0.22), rgba(245,158,11,0.18))',
              border: '2px solid #38BDF8',
              borderRadius: 16,
              padding: 32,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              boxShadow: '0 0 40px rgba(56,189,248,0.18)',
            }}
          >
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, color: THEME.blue, fontWeight: 700, letterSpacing: '0.14em' }}>
              TOTAL POOL
            </div>
            <div style={{ fontSize: 34, fontWeight: 900, marginTop: 10 }}>
              {nodes[0]?.source || 'Program Capital'}
            </div>
            <div style={{ fontSize: 52, fontWeight: 900, color: THEME.amber, marginTop: 18 }}>
              {total || totalVal}
            </div>
          </div>

          {/* Animated SVG Ribbons */}
          <svg width="100%" height="580" viewBox="0 0 600 580" preserveAspectRatio="none">
            {nodes.map((n, idx) => {
              const targetY = ((idx + 0.5) / Math.max(nodes.length, 1)) * 580;
              const startY = 290 + (idx - (nodes.length - 1) / 2) * 32;
              const strokeW = Math.max(12, ((Number(n.value) || 1) / totalVal) * 140);
              const c = n.color || THEME.blue;
              const pathD = `M 0 ${startY} C 260 ${startY}, 340 ${targetY}, 600 ${targetY}`;
              return (
                <path
                  key={idx}
                  d={pathD}
                  fill="none"
                  stroke={c}
                  strokeOpacity={0.55}
                  strokeWidth={strokeW}
                  strokeDasharray="1000"
                  strokeDashoffset={1000 * (1 - flowProg)}
                />
              );
            })}
          </svg>

          {/* Target Buckets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {nodes.map((n, idx) => {
              const sp = spring({ frame: frame - (16 + idx * 8), fps, config: { damping: 14 } });
              const c = n.color || THEME.blue;
              const pct = Math.round(((Number(n.value) || 0) / totalVal) * 100);
              return (
                <div
                  key={idx}
                  style={{
                    background: THEME.panel,
                    border: `1.5px solid ${c}`,
                    borderRadius: 14,
                    padding: '20px 24px',
                    opacity: sp,
                    transform: `translateX(${(1 - sp) * 40}px)`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: '#ffffff' }}>{n.target}</div>
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 15, color: THEME.muted, marginTop: 4 }}>
                      {pct}% OF TOTAL ALLOCATION
                    </div>
                  </div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 32, fontWeight: 900, color: c }}>
                    {n.unit === '$B' ? `$${n.value}B` : `${n.value} ${n.unit || ''}`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DefenseShell>
  );
};

/* 5. AnimatedDataChart */
export const AnimatedDataChartView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const chartType: string = props.chart_type || 'horizontal_bar';
  const title: string = props.title || scene.title;
  const subtitle: string = props.subtitle || '';
  const series: any[] = props.series || [];
  const milestones: { year: number; cost_b: number; label: string }[] = props.milestones || [];

  // Lifecycle curve mode (milestones)
  if (milestones.length >= 2) {
    const maxCost = Math.max(...milestones.map((m) => m.cost_b), 1) * 1.18;
    const maxYear = Math.max(...milestones.map((m) => m.year), 1);
    const L = 140;
    const R = 1600;
    const T = 160;
    const B = 640;
    const pts = milestones.map((m) => ({
      ...m,
      x: L + (m.year / maxYear) * (R - L),
      y: B - (m.cost_b / maxCost) * (B - T),
    }));
    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaD = `${lineD} L ${pts[pts.length - 1].x} ${B} L ${pts[0].x} ${B} Z`;
    const reveal = interpolate(frame, [10, 80], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

    return (
      <DefenseShell topLabel={scene.topLabel || 'LIFECYCLE COST CURVE'} sourceCitation={scene.sourceCitation} accent={THEME.amber}>
        <div style={{ fontSize: 44, fontWeight: 900 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 22, color: THEME.muted, marginTop: 6 }}>{subtitle}</div>}
        <svg width="1776" height="720" style={{ marginTop: 12 }}>
          <defs>
            <linearGradient id="lc-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={THEME.amber} stopOpacity="0.45" />
              <stop offset="100%" stopColor={THEME.amber} stopOpacity="0.02" />
            </linearGradient>
            <clipPath id="lc-clip">
              <rect x={L - 20} y={T - 60} width={(R - L + 40) * reveal} height={B - T + 120} />
            </clipPath>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
            const y = B - (B - T) * r;
            return (
              <g key={i}>
                <line x1={L} y1={y} x2={R} y2={y} stroke="rgba(148,163,184,0.18)" strokeDasharray="6 6" />
                <text x={L - 20} y={y + 7} textAnchor="end" fill="#94a3b8" fontSize="20" fontFamily="JetBrains Mono, monospace">
                  ${Math.round(maxCost * r)}B
                </text>
              </g>
            );
          })}
          <g clipPath="url(#lc-clip)">
            <path d={areaD} fill="url(#lc-grad)" />
            <path d={lineD} fill="none" stroke={THEME.amber} strokeWidth="6" />
            {pts.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r="10" fill={THEME.bg} stroke={i === pts.length - 1 ? THEME.red : THEME.amber} strokeWidth="5" />
                <rect x={Math.min(p.x - 140, R - 340)} y={p.y - 78} width="330" height="54" rx="10" fill="rgba(15,23,42,0.92)" stroke={THEME.amber} strokeWidth="1.5" />
                <text x={Math.min(p.x - 140, R - 340) + 165} y={p.y - 44} textAnchor="middle" fill="#ffffff" fontSize="19" fontWeight="700">
                  {p.label}
                </text>
              </g>
            ))}
          </g>
          {pts.map((p, i) => (
            <text key={i} x={p.x} y={B + 40} textAnchor="middle" fill="#cbd5e1" fontSize="22" fontFamily="JetBrains Mono, monospace">
              YEAR {p.year}
            </text>
          ))}
        </svg>
      </DefenseShell>
    );
  }

  // Bar / Overrun / Backlog series mode
  const numericVals = series.map((s) => {
    if (typeof s.value === 'number') return s.value;
    if (typeof s.maintenance_index === 'number') return s.maintenance_index;
    const m = String(s.growth_pct || '').match(/(\d+)/);
    return m ? Number(m[1]) : 50;
  });
  const maxV = Math.max(...numericVals, 100);

  return (
    <DefenseShell topLabel={scene.topLabel || `DATA AUDIT // ${chartType.toUpperCase()}`} sourceCitation={scene.sourceCitation} accent={THEME.amber}>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ fontSize: 48, fontWeight: 900 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 24, color: THEME.muted, marginTop: 8, marginBottom: 42 }}>{subtitle}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          {series.map((item, idx) => {
            const sp = spring({ frame: frame - (10 + idx * 10), fps, config: { damping: 14 } });
            const val = numericVals[idx];
            const pct = Math.max(12, (val / maxV) * 100) * sp;
            const c = item.color || THEME.amber;
            const rightDisplay =
              item.growth_pct
                ? `${item.baseline || ''} → ${item.actual || ''} (${item.growth_pct})`
                : item.maintenance_index
                  ? `INDEX ${item.maintenance_index}`
                  : `${item.value}${item.unit || ''}`;

            return (
              <div
                key={idx}
                style={{
                  background: THEME.panel,
                  border: `1px solid ${THEME.border}`,
                  borderRadius: 16,
                  padding: '24px 30px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <span style={{ fontSize: 26, fontWeight: 800 }}>{item.label}</span>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 26, fontWeight: 900, color: c }}>
                    {rightDisplay}
                  </span>
                </div>
                <div style={{ height: 26, borderRadius: 10, background: 'rgba(30,41,59,0.9)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, ${c}99, ${c})`,
                      borderRadius: 10,
                      boxShadow: `0 0 22px ${c}55`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DefenseShell>
  );
};

/* 6. GlobalLogisticsMap */
export const GlobalLogisticsMapView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const routes: { from: string; to: string; type: string; color?: string }[] = props.routes || [];
  const callout: string = props.callout || scene.title;
  const arcProg = interpolate(frame, [10, 70], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pulse = (frame % 50) / 50;

  const anchors = [
    { x1: 310, y1: 260, x2: 880, y2: 240 },
    { x1: 240, y1: 360, x2: 1420, y2: 330 },
    { x1: 980, y1: 480, x2: 1320, y2: 370 },
  ];

  return (
    <DefenseShell topLabel={scene.topLabel || `GLOBAL LOGISTICS // ${(props.region || 'THEATER').toUpperCase()}`} sourceCitation={scene.sourceCitation} accent={THEME.blue}>
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <svg width="1776" height="680" viewBox="0 0 1776 680" style={{ background: 'rgba(6,10,18,0.75)', borderRadius: 18, border: `1px solid ${THEME.border}` }}>
          {/* Stylized World Continents */}
          <path d="M 140 160 L 420 130 L 480 340 L 320 430 L 180 370 Z" fill="#131c2e" stroke="#334155" strokeWidth="2" />
          <path d="M 740 130 L 1040 120 L 1090 360 L 820 390 L 720 270 Z" fill="#131c2e" stroke="#334155" strokeWidth="2" />
          <path d="M 1110 140 L 1580 150 L 1630 430 L 1220 460 L 1090 310 Z" fill="#131c2e" stroke="#334155" strokeWidth="2" />
          <path d="M 1340 490 L 1610 510 L 1600 630 L 1360 620 Z" fill="#131c2e" stroke="#334155" strokeWidth="2" />

          {routes.map((rt, idx) => {
            const a = anchors[idx % anchors.length];
            const mx = (a.x1 + a.x2) / 2;
            const my = Math.min(a.y1, a.y2) - 95;
            const c = rt.color || THEME.blue;
            return (
              <g key={idx}>
                <path
                  d={`M ${a.x1} ${a.y1} Q ${mx} ${my} ${a.x2} ${a.y2}`}
                  fill="none"
                  stroke={c}
                  strokeWidth="5"
                  strokeDasharray="1400"
                  strokeDashoffset={1400 * (1 - arcProg)}
                />
                <circle cx={a.x1} cy={a.y1} r="10" fill={c} stroke="#fff" strokeWidth="3" />
                <circle cx={a.x2} cy={a.y2} r="12" fill={c} stroke="#fff" strokeWidth="3" />
                <circle cx={a.x2} cy={a.y2} r={14 + pulse * 48} fill="none" stroke={c} strokeOpacity={1 - pulse} strokeWidth="2.5" />
                <text x={a.x1} y={a.y1 - 18} fill="#e2e8f0" fontSize="19" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {rt.from}
                </text>
                <text x={a.x2 - 20} y={a.y2 - 22} textAnchor="end" fill={c} fontSize="20" fontWeight="800" fontFamily="JetBrains Mono, monospace">
                  {rt.to}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Bottom Route Legend + Callout */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 20 }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {routes.map((rt, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, background: THEME.panel, padding: '10px 18px', borderRadius: 10, border: `1px solid ${rt.color || THEME.blue}66`, fontSize: 18 }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: rt.color || THEME.blue }} />
                <strong style={{ color: '#fff' }}>{rt.type}:</strong>
                <span style={{ color: '#cbd5e1' }}>{rt.from} → {rt.to}</span>
              </div>
            ))}
          </div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 20, fontWeight: 900, color: THEME.amber, background: 'rgba(245,158,11,0.14)', border: '1.5px solid #F59E0B', padding: '12px 22px', borderRadius: 10 }}>
            {callout}
          </div>
        </div>
      </div>
    </DefenseShell>
  );
};

/* 7. SupplyChainGraph */
export const SupplyChainGraphView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const center = props.center_node || { name: 'SOLE-SOURCE PRIME', location: 'USA', tag: 'MONOPOLY' };
  const suppliers: { name: string; states: string; risk: string }[] = props.supplier_nodes || [];
  const centerSp = spring({ frame, fps, config: { damping: 14 } });

  return (
    <DefenseShell topLabel={scene.topLabel || 'INDUSTRIAL BASE & SUPPLY CHAIN'} sourceCitation={scene.sourceCitation} accent={THEME.red}>
      <div style={{ height: '100%', display: 'grid', gridTemplateColumns: '640px 1fr', alignItems: 'center', gap: 56 }}>
        {/* Center Hub Node */}
        <div
          style={{
            background: 'radial-gradient(circle at 50% 30%, rgba(239,68,68,0.22), rgba(15,23,42,0.92))',
            border: '3px solid #EF4444',
            borderRadius: 22,
            padding: '44px 38px',
            transform: `scale(${0.9 + 0.1 * centerSp})`,
            boxShadow: '0 0 60px rgba(239,68,68,0.24)',
          }}
        >
          <div style={{ display: 'inline-block', padding: '7px 18px', borderRadius: 999, background: '#EF4444', color: '#fff', fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 900, letterSpacing: '0.14em' }}>
            {center.tag || 'CRITICAL HUB'}
          </div>
          <div style={{ fontSize: 46, fontWeight: 900, marginTop: 22, lineHeight: 1.1 }}>{center.name}</div>
          <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 22, color: '#cbd5e1', marginTop: 14 }}>
            📍 {center.location}
          </div>
        </div>

        {/* Supplier Nodes */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {suppliers.map((sup, idx) => {
            const sp = spring({ frame: frame - (10 + idx * 9), fps, config: { damping: 14 } });
            const isBottleneck = sup.risk === 'bottleneck';
            const color = isBottleneck ? THEME.red : sup.risk === 'specialized' ? THEME.amber : THEME.blue;
            return (
              <div
                key={idx}
                style={{
                  background: THEME.panel,
                  border: `1.5px solid ${color}`,
                  borderRadius: 14,
                  padding: '22px 28px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  opacity: sp,
                  transform: `translateX(${(1 - sp) * 44}px)`,
                }}
              >
                <div>
                  <div style={{ fontSize: 27, fontWeight: 800, color: '#ffffff' }}>{sup.name}</div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 18, color: THEME.muted, marginTop: 6 }}>
                    {sup.states}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: 16,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    padding: '8px 16px',
                    borderRadius: 8,
                    background: `${color}22`,
                    color,
                    border: `1px solid ${color}`,
                  }}
                >
                  {isBottleneck ? '⚠ BOTTLENECK' : sup.risk}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </DefenseShell>
  );
};

/* 8. ReportQuoteCard */
export const ReportQuoteCardView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const sourceOrg: string = props.source_org || 'GOVERNMENT ACCOUNTABILITY OFFICE (GAO)';
  const reportId: string = props.report_id || 'OFFICIAL AUDIT REPORT';
  const quote: string = props.quote || scene.narration;
  const highlights: string[] = props.highlight_words || [];
  const footnote: string = props.footnote || '';
  const cardSp = spring({ frame, fps, config: { damping: 15 } });
  const highlightReveal = interpolate(frame, [18, 65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Split quote to wrap highlight_words in animated amber highlighter
  const renderHighlightedQuote = () => {
    if (!highlights.length) return quote;
    const escaped = highlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = quote.split(regex);
    return parts.map((part, i) => {
      const matched = highlights.some((h) => h.toLowerCase() === part.toLowerCase());
      if (!matched) return <span key={i}>{part}</span>;
      return (
        <span
          key={i}
          style={{
            background: `linear-gradient(90deg, rgba(245,158,11,0.85) ${highlightReveal * 100}%, transparent ${highlightReveal * 100}%)`,
            color: highlightReveal > 0.5 ? '#0B0F17' : '#FDE68A',
            padding: '2px 8px',
            borderRadius: 6,
            fontWeight: 900,
          }}
        >
          {part}
        </span>
      );
    });
  };

  return (
    <DefenseShell topLabel={scene.topLabel || 'PRIMARY SOURCE VERIFICATION'} sourceCitation={scene.sourceCitation} accent={THEME.amber}>
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            width: '100%',
            maxWidth: 1500,
            background: 'rgba(13, 19, 32, 0.94)',
            border: '2px solid rgba(245, 158, 11, 0.45)',
            borderTop: '8px solid #F59E0B',
            borderRadius: 18,
            padding: '48px 56px',
            opacity: cardSp,
            transform: `translateY(${(1 - cardSp) * 32}px)`,
            boxShadow: '0 30px 80px rgba(0,0,0,0.7)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(148,163,184,0.2)', paddingBottom: 20, marginBottom: 30 }}>
            <div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 22, fontWeight: 900, color: THEME.amber, letterSpacing: '0.12em' }}>
                {sourceOrg}
              </div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 17, color: THEME.muted, marginTop: 6 }}>
                {reportId}
              </div>
            </div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 800, color: THEME.green, background: 'rgba(16,185,129,0.14)', border: '1px solid #10B981', padding: '8px 16px', borderRadius: 8 }}>
              ✓ VERIFIED PRIMARY SOURCE
            </div>
          </div>

          <div style={{ fontSize: 40, fontWeight: 600, lineHeight: 1.48, color: '#f8fafc' }}>
            “{renderHighlightedQuote()}”
          </div>

          {footnote && (
            <div style={{ marginTop: 34, paddingTop: 22, borderTop: '1px solid rgba(148,163,184,0.2)', fontFamily: 'JetBrains Mono, monospace', fontSize: 22, color: THEME.blue, fontWeight: 700 }}>
              ▶ {footnote}
            </div>
          )}
        </div>
      </div>
    </DefenseShell>
  );
};

/* 9. CostExchangeScale */
export const CostExchangeScaleView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const props = scene.visualProps || {};
  const title: string = props.title || scene.title;
  const left = props.left_side || { label: 'OFFENSE', value: '$20K', sublabel: 'Low-cost drone' };
  const right = props.right_side || { label: 'DEFENSE', value: '$4.0M', sublabel: 'SM-6 Interceptor' };
  const verdict: string = props.verdict || 'ASYMMETRIC COST EXCHANGE';
  const spL = spring({ frame: frame - 8, fps, config: { damping: 14 } });
  const spR = spring({ frame: frame - 18, fps, config: { damping: 14 } });
  const spV = spring({ frame: frame - 32, fps, config: { damping: 14 } });

  return (
    <DefenseShell topLabel={scene.topLabel || 'COST-EXCHANGE RATIO ANALYSIS'} sourceCitation={scene.sourceCitation} accent={THEME.red}>
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ fontSize: 46, fontWeight: 900, textAlign: 'center', marginBottom: 40 }}>{title}</div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px 1fr', alignItems: 'center', gap: 24 }}>
          {/* Left Card */}
          <div
            style={{
              background: 'linear-gradient(145deg, rgba(239,68,68,0.16), rgba(15,23,42,0.92))',
              border: '2px solid #EF4444',
              borderRadius: 20,
              padding: '44px 36px',
              textAlign: 'center',
              opacity: spL,
              transform: `translateX(${(1 - spL) * -45}px)`,
            }}
          >
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 20, fontWeight: 800, color: '#FCA5A5', letterSpacing: '0.12em' }}>
              {left.label}
            </div>
            <div style={{ fontSize: 78, fontWeight: 900, color: '#ffffff', marginTop: 18, lineHeight: 1.05 }}>
              {left.value}
            </div>
            <div style={{ fontSize: 23, color: '#cbd5e1', marginTop: 18 }}>{left.sublabel}</div>
          </div>

          {/* Center VS */}
          <div style={{ textAlign: 'center', fontFamily: 'JetBrains Mono, monospace', fontSize: 44, fontWeight: 900, color: THEME.amber }}>
            VS
          </div>

          {/* Right Card */}
          <div
            style={{
              background: 'linear-gradient(145deg, rgba(16,185,129,0.16), rgba(15,23,42,0.92))',
              border: '2px solid #10B981',
              borderRadius: 20,
              padding: '44px 36px',
              textAlign: 'center',
              opacity: spR,
              transform: `translateX(${(1 - spR) * 45}px)`,
            }}
          >
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 20, fontWeight: 800, color: '#6EE7B7', letterSpacing: '0.12em' }}>
              {right.label}
            </div>
            <div style={{ fontSize: 78, fontWeight: 900, color: '#ffffff', marginTop: 18, lineHeight: 1.05 }}>
              {right.value}
            </div>
            <div style={{ fontSize: 23, color: '#cbd5e1', marginTop: 18 }}>{right.sublabel}</div>
          </div>
        </div>

        {/* Verdict Banner */}
        <div
          style={{
            marginTop: 40,
            textAlign: 'center',
            opacity: spV,
            transform: `translateY(${(1 - spV) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '16px 36px',
              borderRadius: 12,
              background: 'rgba(245,158,11,0.18)',
              border: '2px solid #F59E0B',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 24,
              fontWeight: 900,
              color: '#FDE68A',
              letterSpacing: '0.08em',
            }}
          >
            ⚖ VERDICT: {verdict}
          </div>
        </div>
      </div>
    </DefenseShell>
  );
};
