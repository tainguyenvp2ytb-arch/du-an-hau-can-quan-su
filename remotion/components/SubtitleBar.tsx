import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { WordTiming } from '../../shared/types';

interface Props {
  words?: WordTiming[];
  narration?: string;
  durationSec: number;
  accentColor?: string;
}

export const SubtitleBar: React.FC<Props> = ({
  words,
  narration,
  durationSec,
  accentColor = '#f59e0b',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  // Fallback: compute simple even timings if Kokoro words haven't been generated yet
  const resolvedWords: WordTiming[] = React.useMemo(() => {
    if (words && words.length > 0) return words;
    const tokens = (narration || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (tokens.length === 0) return [];
    const span = Math.max(durationSec - 0.3, 0.5);
    const step = span / tokens.length;
    return tokens.map((w, i) => ({
      word: w,
      start: i * step,
      end: (i + 1) * step,
    }));
  }, [words, narration, durationSec]);

  if (resolvedWords.length === 0) return null;

  // Group into readable 7-word chunks
  const CHUNK_SIZE = 7;
  const chunks: WordTiming[][] = [];
  for (let i = 0; i < resolvedWords.length; i += CHUNK_SIZE) {
    chunks.push(resolvedWords.slice(i, i + CHUNK_SIZE));
  }

  let activeChunk = chunks[0];
  for (const ch of chunks) {
    const start = ch[0].start;
    const end = ch[ch.length - 1].end;
    if (currentSec >= start - 0.08 && currentSec <= end + 0.25) {
      activeChunk = ch;
      break;
    }
    if (currentSec > end) {
      activeChunk = ch;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 64,
        left: 120,
        right: 120,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      <div
        style={{
          background: 'rgba(6, 9, 15, 0.78)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          backdropFilter: 'blur(8px)',
          borderRadius: 12,
          padding: '14px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '10px',
          maxWidth: 1400,
          boxShadow: '0 12px 40px rgba(0,0,0,0.65)',
        }}
      >
        {activeChunk.map((w, idx) => {
          const isCurrent = currentSec >= w.start - 0.04 && currentSec <= w.end + 0.06;
          const isPast = currentSec > w.end + 0.06;
          return (
            <span
              key={`${w.word}-${idx}`}
              style={{
                fontFamily: 'Inter, Segoe UI, sans-serif',
                fontSize: 38,
                fontWeight: isCurrent ? 800 : 600,
                lineHeight: 1.25,
                color: isCurrent ? accentColor : isPast ? '#f8fafc' : 'rgba(226, 232, 240, 0.65)',
                textShadow: isCurrent ? `0 0 18px ${accentColor}99` : '0 2px 6px rgba(0,0,0,0.9)',
                transform: isCurrent ? 'scale(1.06)' : 'scale(1)',
                display: 'inline-block',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
