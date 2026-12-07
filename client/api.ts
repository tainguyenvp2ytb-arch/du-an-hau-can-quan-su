import type { AiSettings, KokoroVoice, PipelineRun, Project, Scene, ViralIdea } from '../shared/types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: options?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Lỗi HTTP ${res.status}`);
  }
  return data as T;
}

export interface DefenseHubPayload {
  repoPath: string;
  repoExists: boolean;
  skills: {
    topicScout: { name: string; installed: boolean; skillPath: string; scriptPath: string };
    scriptwriter: { name: string; installed: boolean; skillPath: string; scriptPath: string };
  };
  latestRunDate: string | null;
  statisticalSummary: Record<string, any> | null;
  rankedTopics: ViralIdea[];
  episodes: {
    slug: string;
    episode_id: string;
    title: string;
    alt_title: string;
    chapterCount: number;
    sceneCount: number;
    wordCount: number;
    estMinutes: number;
    scriptPath: string;
  }[];
}

export const api = {
  health: () => request<{ ok: boolean; kokoroReady: boolean; port: number }>('/api/health'),

  ttsStatus: () => request<{ ok: boolean; ready: boolean; starting: boolean; error?: string }>('/api/tts/status'),
  ttsStart: () => request<{ ok: boolean; ready: boolean }>('/api/tts/start', { method: 'POST' }),
  ttsVoices: () => request<{ voices: KokoroVoice[] }>('/api/tts/voices'),
  ttsPreview: (voice: string, speed: number, text: string) =>
    request<{ ok: boolean; audioUrl: string; duration: number; elapsedSec: number }>('/api/tts/preview', {
      method: 'POST',
      body: JSON.stringify({ voice, speed, text }),
    }),

  listProjects: () => request<{ projects: Project[] }>('/api/projects'),
  getProject: (id: string) => request<{ project: Project }>(`/api/projects/${id}`),
  createProject: (payload: { title: string; summary?: string; defaultVoice?: string }) =>
    request<{ ok: boolean; project: Project }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveProject: (project: Project) =>
    request<{ ok: boolean; project: Project }>(`/api/projects/${project.id}`, {
      method: 'PUT',
      body: JSON.stringify(project),
    }),
  deleteProject: (id: string) =>
    request<{ ok: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),

  autoSplitScript: (projectId: string, scriptText: string, voice?: string) =>
    request<{ ok: boolean; project: Project; sceneCount: number }>(`/api/projects/${projectId}/auto-split`, {
      method: 'POST',
      body: JSON.stringify({ scriptText, voice }),
    }),

  synthesizeScene: (projectId: string, sceneId: string, payload: { narration: string; voice: string; speed: number }) =>
    request<{ ok: boolean; scene: Scene; project: Project }>(`/api/projects/${projectId}/scenes/${sceneId}/tts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  synthesizeAll: (projectId: string, partId?: string) =>
    request<{ ok: boolean; jobId: string }>(`/api/projects/${projectId}/tts-all`, {
      method: 'POST',
      body: JSON.stringify({ partId }),
    }),

  renderVideo: (projectId: string, partId?: string) =>
    request<{ ok: boolean; jobId: string }>(`/api/projects/${projectId}/render`, {
      method: 'POST',
      body: JSON.stringify({ partId }),
    }),

  getJob: (jobId: string) =>
    request<{
      job: {
        id: string;
        type: string;
        status: 'running' | 'done' | 'error';
        progress: number;
        message: string;
        result?: any;
        error?: string;
      };
    }>(`/api/jobs/${jobId}`),

  listAssets: (projectId: string) =>
    request<{ assets: { filename: string; url: string; kind: string; sizeMb: number }[] }>(
      `/api/projects/${projectId}/assets`
    ),

  uploadAsset: (projectId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ ok: boolean; asset: { filename: string; url: string; kind: string; sizeMb: number } }>(
      `/api/projects/${projectId}/upload`,
      { method: 'POST', body: fd }
    );
  },

  // Unified Skills Hub & Master 5-Agent Pipeline
  getHubStatus: () => request<{ ok: boolean; hub: DefenseHubPayload; settings: AiSettings }>('/api/hub/status'),
  saveSettings: (settings: Partial<AiSettings>) =>
    request<{ ok: boolean; settings: AiSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  startPipeline: (payload: {
    mode: 'from-idea' | 'from-episode' | 'custom-topic' | 'scan-and-produce';
    ideaId?: string;
    episodeSlug?: string;
    customTopic?: string;
    voice?: string;
    voiceScope?: 'p0' | 'first-5' | 'all';
    autoRenderMp4?: boolean;
  }) =>
    request<{ ok: boolean; run: PipelineRun }>('/api/pipeline/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listPipelineRuns: () => request<{ ok: boolean; runs: PipelineRun[] }>('/api/pipeline/runs'),
  getPipelineRun: (runId: string) => request<{ ok: boolean; run: PipelineRun }>(`/api/pipeline/runs/${runId}`),
};
