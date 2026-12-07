export type StageStatus = 'pending' | 'review' | 'returned' | 'locked';

export interface StageCell {
  status: StageStatus;
  returns: number;
  scores: number[];
  note?: string;
}

export interface PartProgress {
  id: string;
  label: string;
  packaging: StageCell;
  script: StageCell;
  voice: StageCell;
  footage: StageCell;
  edit: StageCell;
}

export interface ThumbnailCandidate {
  id: string;
  label: string;
  status: 'returned' | 'locked' | 'review';
  returns: number;
  score: number;
  concept?: string;
}

export type DefenseComponentName =
  | 'KineticHeroCounter'
  | 'TacticalChapterHUD'
  | 'UnitCostBreakdown'
  | 'SankeyMoneyFlow'
  | 'AnimatedDataChart'
  | 'GlobalLogisticsMap'
  | 'SupplyChainGraph'
  | 'ReportQuoteCard'
  | 'CostExchangeScale';

export type SceneType =
  | 'tactical-map'
  | 'stat-counter'
  | 'line-chart'
  | 'weapon-compare'
  | 'footage-overlay'
  | 'chapter-title'
  | DefenseComponentName;

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface SubBeat {
  trigger_phrase: string;
  action: string;
  triggerSec?: number;
}

export interface MapConfig {
  region: 'indo-pacific' | 'europe' | 'middle-east' | 'global';
  focusLabel: string;
  metric: string;
  metricSub: string;
  targetX: number;
  targetY: number;
  originX: number;
  originY: number;
  rangeRadius: number;
}

export interface CounterConfig {
  prefix: string;
  startValue: number;
  endValue: number;
  suffix: string;
  caption: string;
  badgeText?: string;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface ChartConfig {
  title: string;
  unit: string;
  badgeText?: string;
  points: ChartPoint[];
}

export interface CompareRow {
  label: string;
  leftVal: number;
  rightVal: number;
  leftText: string;
  rightText: string;
}

export interface CompareConfig {
  title: string;
  leftName: string;
  rightName: string;
  leftColor?: string;
  rightColor?: string;
  rows: CompareRow[];
}

export interface OverlayConfig {
  classification: string;
  stat1Label: string;
  stat1Value: string;
  stat2Label: string;
  stat2Value: string;
}

export interface Scene {
  id: string;
  partId: string;
  title: string;
  type: SceneType;
  durationSec: number;
  transition: 'fade' | 'slide' | 'zoom' | 'cut';
  narration: string;
  voice: string;
  speed: number;
  audioUrl?: string;
  words?: WordTiming[];
  showSubtitles: boolean;
  topLabel?: string;
  headline?: string;
  subtext?: string;
  accentColor?: string;
  bgColor?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'none';
  // Native defense-econ-scriptwriter fields
  visualComponent?: DefenseComponentName;
  visualProps?: Record<string, any>;
  subBeats?: SubBeat[];
  sourceCitation?: string;
  sfxCue?: string;
  musicMood?: string;
  // Legacy custom studio configs
  mapConfig?: MapConfig;
  counterConfig?: CounterConfig;
  chartConfig?: ChartConfig;
  compareConfig?: CompareConfig;
  overlayConfig?: OverlayConfig;
}

export interface ExportRecord {
  filename: string;
  url: string;
  createdAt: string;
  sizeMb: number;
}

export interface Project {
  id: string;
  code: string;
  title: string;
  summary: string;
  channel: string;
  folderPath: string;
  fps: number;
  width: number;
  height: number;
  defaultVoice: string;
  bgmUrl?: string;
  bgmVolume: number;
  parts: PartProgress[];
  thumbnails: ThumbnailCandidate[];
  scenes: Scene[];
  exports?: ExportRecord[];
  sourceIdeaId?: string;
  sourceEpisodeDir?: string;
  updatedAt: string;
}

export interface KokoroVoice {
  id: string;
  name: string;
  lang: string;
  gender: string;
}

export interface ViralIdea {
  rank: number;
  idea_id: string;
  slug: string;
  composite_score: number;
  tier: string;
  pillar: string;
  recommended_title: string;
  alt_titles?: string[];
  thumbnail_concept?: string;
  hook_paradox?: string;
  target_search_keywords?: string[];
  scores: {
    viral_outlier_score: number;
    search_demand_score: number;
    evergreen_longevity_score: number;
    rpm_monetization_safety: number;
    code_visualizability_score: number;
    longform_depth_score: number;
  };
  primary_sources_to_pull?: string[];
  recommended_remotion_components?: string[];
  youtube_outliers?: { channel: string; video_title: string; views_signal: string; angle_gap: string }[];
  search_demand_signals?: { source: string; signal: string }[];
}

export interface AgentStepState {
  id: string;
  name: string;
  role: string;
  skill: string;
  status: 'pending' | 'running' | 'done' | 'error' | 'skipped';
  progress: number;
  summary: string;
  startedAt?: string;
  finishedAt?: string;
  metrics?: string[];
}

export interface PipelineRun {
  id: string;
  status: 'running' | 'done' | 'error';
  mode: string;
  topicLabel: string;
  createdAt: string;
  finishedAt?: string;
  projectId?: string;
  exportUrl?: string;
  agents: AgentStepState[];
  logs: { ts: string; agent: string; level: 'info' | 'ok' | 'warn' | 'err'; text: string }[];
  error?: string;
}

export interface AiSettings {
  provider: 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'local';
  apiKey: string;
  model: string;
  defenseRepoPath: string;
  defaultVoice: string;
  hasApiKey?: boolean;
}
