import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Project, Scene } from '../shared/types';
import { SubtitleBar } from './components/SubtitleBar';
import { TacticalMapScene } from './scenes/TacticalMapScene';
import { StatCounterScene } from './scenes/StatCounterScene';
import { LineChartScene } from './scenes/LineChartScene';
import { WeaponCompareScene } from './scenes/WeaponCompareScene';
import { FootageOverlayScene } from './scenes/FootageOverlayScene';
import { ChapterTitleScene } from './scenes/ChapterTitleScene';
import {
  KineticHeroCounterView,
  TacticalChapterHUDView,
  UnitCostBreakdownView,
  SankeyMoneyFlowView,
  AnimatedDataChartView,
  GlobalLogisticsMapView,
  SupplyChainGraphView,
  ReportQuoteCardView,
  CostExchangeScaleView,
} from './scenes/DefenseComponents';

export type MilitaryVideoProps = {
  project: Project;
  assetBaseUrl?: string;
};

const SceneRenderer: React.FC<{
  scene: Scene;
  resolveUrl: (u?: string) => string | undefined;
}> = ({ scene, resolveUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = Math.max(Math.round(scene.durationSec * fps), 15);

  const fadeIn =
    scene.transition === 'cut'
      ? 1
      : interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut =
    scene.transition === 'cut'
      ? 1
      : interpolate(frame, [totalFrames - 8, totalFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const slideX =
    scene.transition === 'slide'
      ? interpolate(frame, [0, 12], [60, 0], { extrapolateRight: 'clamp' })
      : 0;
  const zoomScale =
    scene.transition === 'zoom'
      ? interpolate(frame, [0, 12], [1.06, 1], { extrapolateRight: 'clamp' })
      : 1;

  const audioSrc = resolveUrl(scene.audioUrl);

  const renderVisual = () => {
    const key = scene.visualComponent || scene.type;
    switch (key) {
      case 'KineticHeroCounter':
        return <KineticHeroCounterView scene={scene} />;
      case 'TacticalChapterHUD':
        return <TacticalChapterHUDView scene={scene} />;
      case 'UnitCostBreakdown':
        return <UnitCostBreakdownView scene={scene} />;
      case 'SankeyMoneyFlow':
        return <SankeyMoneyFlowView scene={scene} />;
      case 'AnimatedDataChart':
        return <AnimatedDataChartView scene={scene} />;
      case 'GlobalLogisticsMap':
        return <GlobalLogisticsMapView scene={scene} />;
      case 'SupplyChainGraph':
        return <SupplyChainGraphView scene={scene} />;
      case 'ReportQuoteCard':
        return <ReportQuoteCardView scene={scene} />;
      case 'CostExchangeScale':
        return <CostExchangeScaleView scene={scene} />;
      case 'tactical-map':
        return <TacticalMapScene scene={scene} />;
      case 'stat-counter':
        return <StatCounterScene scene={scene} resolveUrl={resolveUrl} />;
      case 'line-chart':
        return <LineChartScene scene={scene} />;
      case 'weapon-compare':
        return <WeaponCompareScene scene={scene} />;
      case 'footage-overlay':
        return <FootageOverlayScene scene={scene} resolveUrl={resolveUrl} />;
      case 'chapter-title':
      default:
        return <ChapterTitleScene scene={scene} />;
    }
  };

  return (
    <AbsoluteFill
      style={{
        opacity: Math.min(fadeIn, fadeOut),
        transform: `translateX(${slideX}px) scale(${zoomScale})`,
      }}
    >
      {renderVisual()}

      {scene.showSubtitles && (
        <SubtitleBar
          words={scene.words}
          narration={scene.narration}
          durationSec={scene.durationSec}
          accentColor={scene.accentColor || '#f59e0b'}
        />
      )}

      {audioSrc && <Audio src={audioSrc} volume={1.0} />}
    </AbsoluteFill>
  );
};

export const MilitaryVideo: React.FC<MilitaryVideoProps> = ({ project, assetBaseUrl = '' }) => {
  const { fps } = useVideoConfig();

  const resolveUrl = React.useCallback(
    (url?: string) => {
      if (!url) return undefined;
      if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
        return url;
      }
      if (!assetBaseUrl) return url;
      return `${assetBaseUrl.replace(/\/$/, '')}${url.startsWith('/') ? url : `/${url}`}`;
    },
    [assetBaseUrl]
  );

  let cursorFrame = 0;
  const bgmSrc = resolveUrl(project.bgmUrl);

  return (
    <AbsoluteFill style={{ backgroundColor: '#05080f' }}>
      {bgmSrc && <Audio src={bgmSrc} volume={project.bgmVolume ?? 0.14} loop />}
      {project.scenes.map((scene) => {
        const durationInFrames = Math.max(Math.round((scene.durationSec || 5) * fps), 15);
        const from = cursorFrame;
        cursorFrame += durationInFrames;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={durationInFrames} name={scene.title}>
            <SceneRenderer scene={scene} resolveUrl={resolveUrl} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
