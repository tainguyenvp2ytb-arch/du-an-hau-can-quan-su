import React from 'react';
import { Composition } from 'remotion';
import { MilitaryVideo, MilitaryVideoProps } from './MilitaryVideo';

const FALLBACK_PROJECT: MilitaryVideoProps = {
  assetBaseUrl: 'http://127.0.0.1:8765',
  project: {
    id: 'default',
    code: 'Video 001',
    title: 'Military Video Preview',
    summary: '',
    channel: 'Defense Analysis',
    folderPath: 'data/projects/default',
    fps: 30,
    width: 1920,
    height: 1080,
    defaultVoice: 'bm_george',
    bgmVolume: 0.14,
    parts: [],
    thumbnails: [],
    scenes: [
      {
        id: 's1',
        partId: 'P0',
        title: 'Intro',
        type: 'chapter-title',
        durationSec: 5,
        transition: 'fade',
        narration: 'Modern air dominance begins long before a missile is ever fired.',
        voice: 'bm_george',
        speed: 1.0,
        showSubtitles: true,
        headline: 'F-35 VS SU-57',
      },
    ],
    updatedAt: new Date().toISOString(),
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MilitaryVideo"
      component={MilitaryVideo}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={150}
      defaultProps={FALLBACK_PROJECT}
      calculateMetadata={({ props }) => {
        const typed = props as MilitaryVideoProps;
        const fps = typed.project?.fps || 30;
        const totalFrames = (typed.project?.scenes || []).reduce(
          (sum, s) => sum + Math.max(Math.round((s.durationSec || 5) * fps), 15),
          0
        );
        return {
          fps,
          width: typed.project?.width || 1920,
          height: typed.project?.height || 1080,
          durationInFrames: Math.max(totalFrames, 30),
        };
      }}
    />
  );
};
