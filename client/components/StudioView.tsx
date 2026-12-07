import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, PlayerRef } from '@remotion/player';
import {
  Play,
  Pause,
  Save,
  Download,
  Mic,
  Plus,
  Trash2,
  Copy,
  Upload,
  Sparkles,
  Loader2,
  CheckCircle2,
  Film,
  Volume2,
  Layers,
  Wand2,
  X,
  Music,
  ChevronUp,
  ChevronDown,
  AlertCircle,
} from 'lucide-react';
import type { KokoroVoice, Project, Scene, SceneType } from '../../shared/types';
import { MilitaryVideo } from '../../remotion/MilitaryVideo';
import { api } from '../api';

interface Props {
  project: Project;
  projects: Project[];
  voices: KokoroVoice[];
  onSelectProject: (id: string) => void;
  onProjectSaved: (project: Project) => void;
}

const SCENE_TYPE_META: Record<SceneType, { label: string; color: string; badge: string }> = {
  'chapter-title': { label: 'Mở đầu chương', color: '#64748b', badge: 'bg-slate-600/30 text-slate-200 border-slate-500/40' },
  'tactical-map': { label: 'Bản đồ chiến thuật', color: '#f59e0b', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  'stat-counter': { label: 'Số liệu đếm tăng', color: '#f43f5e', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  'line-chart': { label: 'Biểu đồ đường', color: '#3b82f6', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  'weapon-compare': { label: 'So sánh khí tài', color: '#a855f7', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  'footage-overlay': { label: 'Footage + Thông số', color: '#10b981', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  KineticHeroCounter: { label: 'KineticHeroCounter', color: '#f59e0b', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  TacticalChapterHUD: { label: 'TacticalChapterHUD', color: '#38bdf8', badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  UnitCostBreakdown: { label: 'UnitCostBreakdown', color: '#fbbf24', badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' },
  SankeyMoneyFlow: { label: 'SankeyMoneyFlow', color: '#10b981', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  AnimatedDataChart: { label: 'AnimatedDataChart', color: '#3b82f6', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  GlobalLogisticsMap: { label: 'GlobalLogisticsMap', color: '#06b6d4', badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
  SupplyChainGraph: { label: 'SupplyChainGraph', color: '#ef4444', badge: 'bg-red-500/20 text-red-300 border-red-500/40' },
  ReportQuoteCard: { label: 'ReportQuoteCard', color: '#f59e0b', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  CostExchangeScale: { label: 'CostExchangeScale', color: '#f43f5e', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
};

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const StudioView: React.FC<Props> = ({
  project: initialProject,
  projects,
  voices,
  onSelectProject,
  onProjectSaved,
}) => {
  const [project, setProject] = useState<Project>(initialProject);
  const [selectedSceneId, setSelectedSceneId] = useState<string>(initialProject.scenes[0]?.id || '');
  const [leftTab, setLeftTab] = useState<'scenes' | 'assets' | 'exports'>('scenes');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [ttsLoadingSceneId, setTtsLoadingSceneId] = useState<string | null>(null);
  const [assets, setAssets] = useState<{ filename: string; url: string; kind: string; sizeMb: number }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Active background job (batch Kokoro TTS or MP4 Render)
  const [activeJob, setActiveJob] = useState<{
    id: string;
    type: string;
    status: 'running' | 'done' | 'error';
    progress: number;
    message: string;
    result?: any;
  } | null>(null);

  // Auto-split script modal
  const [showScriptModal, setShowScriptModal] = useState(false);
  const [rawScript, setRawScript] = useState('');
  const [splitting, setSplitting] = useState(false);

  const playerRef = useRef<PlayerRef>(null);

  useEffect(() => {
    setProject(initialProject);
    setSelectedSceneId(initialProject.scenes[0]?.id || '');
    setDirty(false);
    setCurrentFrame(0);
    api.listAssets(initialProject.id).then((r) => setAssets(r.assets)).catch(() => {});
  }, [initialProject.id]);

  // Listen to Remotion Player frame updates
  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onFrame = (e: any) => setCurrentFrame(e.detail.frame);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);
    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
    };
  }, [project.id]);

  // Poll active job
  useEffect(() => {
    if (!activeJob || activeJob.status !== 'running') return;
    const timer = setInterval(async () => {
      try {
        const { job } = await api.getJob(activeJob.id);
        setActiveJob(job);
        if (job.status === 'done') {
          if (job.result?.project) {
            setProject(job.result.project);
            onProjectSaved(job.result.project);
            setDirty(false);
          }
          if (job.type === 'render') {
            setLeftTab('exports');
          }
          showToast('ok', job.message);
        } else if (job.status === 'error') {
          showToast('err', job.message);
        }
      } catch {
        // ignore transient poll error
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeJob]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const fps = project.fps || 30;
  const sceneTimeline = useMemo(() => {
    let cursorFrame = 0;
    return project.scenes.map((scene) => {
      const frames = Math.max(Math.round((scene.durationSec || 5) * fps), 15);
      const startFrame = cursorFrame;
      cursorFrame += frames;
      return { scene, startFrame, frames, startSec: startFrame / fps, endSec: cursorFrame / fps };
    });
  }, [project.scenes, fps]);

  const totalFrames = Math.max(
    sceneTimeline.reduce((sum, item) => sum + item.frames, 0),
    30
  );
  const totalSec = totalFrames / fps;

  const selectedScene = project.scenes.find((s) => s.id === selectedSceneId) || project.scenes[0];

  const updateProjectLocal = (updater: (p: Project) => Project) => {
    setProject((prev) => updater(prev));
    setDirty(true);
  };

  const updateScene = (patch: Partial<Scene>) => {
    if (!selectedScene) return;
    updateProjectLocal((p) => ({
      ...p,
      scenes: p.scenes.map((s) => (s.id === selectedScene.id ? { ...s, ...patch } : s)),
    }));
  };

  const handleSave = async (): Promise<Project> => {
    setSaving(true);
    try {
      const res = await api.saveProject(project);
      setProject(res.project);
      onProjectSaved(res.project);
      setDirty(false);
      showToast('ok', 'Đã lưu dự án thành công');
      return res.project;
    } catch (err: any) {
      showToast('err', err.message);
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleSeekToScene = (sceneId: string) => {
    setSelectedSceneId(sceneId);
    const entry = sceneTimeline.find((t) => t.scene.id === sceneId);
    if (entry && playerRef.current) {
      playerRef.current.seekTo(entry.startFrame);
      setCurrentFrame(entry.startFrame);
    }
  };

  const handleAddScene = () => {
    const newId = `s-${Date.now()}`;
    const newScene: Scene = {
      id: newId,
      partId: selectedScene?.partId || 'P0',
      title: `Cảnh ${project.scenes.length + 1} · Phân tích mới`,
      type: 'footage-overlay',
      durationSec: 6.0,
      transition: 'fade',
      narration: 'Describe the weapon system capabilities, range, and strategic role here.',
      voice: project.defaultVoice || 'bm_george',
      speed: 1.0,
      showSubtitles: true,
      topLabel: 'MILITARY ANALYSIS // NEW SCENE',
      headline: 'NEW TACTICAL INSIGHT',
      subtext: 'Key combat performance overview',
      accentColor: '#f59e0b',
      overlayConfig: {
        classification: 'DEFENSE BRIEFING',
        stat1Label: 'RANGE',
        stat1Value: '1,200 KM',
        stat2Label: 'SPEED',
        stat2Value: 'MACH 1.8',
      },
    };
    updateProjectLocal((p) => ({ ...p, scenes: [...p.scenes, newScene] }));
    setSelectedSceneId(newId);
  };

  const handleDuplicateScene = (scene: Scene) => {
    const clone: Scene = {
      ...JSON.parse(JSON.stringify(scene)),
      id: `s-${Date.now()}`,
      title: `${scene.title} (bản sao)`,
    };
    const idx = project.scenes.findIndex((s) => s.id === scene.id);
    updateProjectLocal((p) => {
      const next = [...p.scenes];
      next.splice(idx + 1, 0, clone);
      return { ...p, scenes: next };
    });
    setSelectedSceneId(clone.id);
  };

  const handleDeleteScene = (sceneId: string) => {
    if (project.scenes.length <= 1) {
      showToast('err', 'Video cần ít nhất 1 cảnh');
      return;
    }
    const nextScenes = project.scenes.filter((s) => s.id !== sceneId);
    updateProjectLocal((p) => ({ ...p, scenes: nextScenes }));
    if (selectedSceneId === sceneId) {
      setSelectedSceneId(nextScenes[0].id);
    }
  };

  const handleMoveScene = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.scenes.length) return;
    updateProjectLocal((p) => {
      const arr = [...p.scenes];
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...p, scenes: arr };
    });
  };

  const handleSynthesizeScene = async () => {
    if (!selectedScene) return;
    setTtsLoadingSceneId(selectedScene.id);
    try {
      if (dirty) await handleSave();
      const res = await api.synthesizeScene(project.id, selectedScene.id, {
        narration: selectedScene.narration,
        voice: selectedScene.voice || project.defaultVoice,
        speed: selectedScene.speed || 1.0,
      });
      setProject(res.project);
      onProjectSaved(res.project);
      setDirty(false);
      showToast('ok', `Đã tạo giọng Kokoro (${res.scene.durationSec}s) & căn chữ tự động!`);
    } catch (err: any) {
      showToast('err', `Lỗi Kokoro TTS: ${err.message}`);
    } finally {
      setTtsLoadingSceneId(null);
    }
  };

  const handleSynthesizeAll = async () => {
    try {
      if (dirty) await handleSave();
      const { jobId } = await api.synthesizeAll(project.id);
      setActiveJob({
        id: jobId,
        type: 'tts-all',
        status: 'running',
        progress: 5,
        message: 'Đang khởi chạy Kokoro TTS hàng loạt...',
      });
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleRenderMp4 = async (partId?: string) => {
    try {
      if (dirty) await handleSave();
      const { jobId } = await api.renderVideo(project.id, partId);
      setActiveJob({
        id: jobId,
        type: 'render',
        status: 'running',
        progress: 5,
        message: partId ? `Đang xuất MP4 phần ${partId}...` : 'Đang xuất toàn bộ video MP4...',
      });
    } catch (err: any) {
      showToast('err', err.message);
    }
  };

  const handleUploadAsset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadAsset(project.id, file);
      setAssets((prev) => [res.asset, ...prev]);
      showToast('ok', `Đã tải lên: ${res.asset.filename}`);
    } catch (err: any) {
      showToast('err', err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAutoSplit = async () => {
    if (!rawScript.trim()) return;
    setSplitting(true);
    try {
      const res = await api.autoSplitScript(project.id, rawScript, project.defaultVoice);
      setProject(res.project);
      onProjectSaved(res.project);
      setSelectedSceneId(res.project.scenes[0]?.id || '');
      setDirty(false);
      setShowScriptModal(false);
      setRawScript('');
      showToast('ok', `Đã tự động tách thành ${res.sceneCount} phân cảnh! Bấm "Tạo giọng tất cả" để lồng tiếng Kokoro.`);
    } catch (err: any) {
      showToast('err', err.message);
    } finally {
      setSplitting(false);
    }
  };

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) playerRef.current.pause();
    else playerRef.current.play();
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0b0f17] text-slate-100 h-screen overflow-hidden">
      {/* Top Studio Header Bar (matches user video toolbar!) */}
      <header className="h-14 bg-[#111723] border-b border-slate-800 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <select
            value={project.id}
            onChange={(e) => onSelectProject(e.target.value)}
            className="bg-[#1b2333] border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-semibold text-white max-w-[340px] truncate focus:outline-none focus:ring-1 focus:ring-amber-400"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.title}
              </option>
            ))}
          </select>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 font-mono bg-[#0b0f17] px-2.5 py-1 rounded-md border border-slate-800">
            <span>{project.scenes.length} cảnh</span>
            <span>·</span>
            <span className="text-amber-400 font-bold">{fmtTime(totalSec)}</span>
            <span>·</span>
            <span>1920×1080 · {fps}fps</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowScriptModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 text-xs font-semibold transition"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Tự chia kịch bản
          </button>

          <button
            onClick={handleSynthesizeAll}
            disabled={activeJob?.status === 'running'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-semibold disabled:opacity-50 transition"
          >
            <Mic className="w-3.5 h-3.5" />
            Tạo giọng tất cả (Kokoro)
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              dirty
                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                : 'bg-[#1b2333] hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {dirty ? 'Lưu thay đổi*' : 'Đã lưu'}
          </button>

          <button
            onClick={() => handleRenderMp4()}
            disabled={activeJob?.status === 'running'}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-sm disabled:opacity-50 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất video (.mp4)
          </button>
        </div>
      </header>

      {/* Active Job / Toast Banner */}
      {(activeJob || toast) && (
        <div className="px-4 py-2 bg-[#161f30] border-b border-slate-800 flex items-center justify-between gap-4 text-xs shrink-0">
          {activeJob ? (
            <div className="flex items-center gap-3 flex-1">
              {activeJob.status === 'running' ? (
                <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
              ) : activeJob.status === 'done' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <span className="font-medium text-slate-200">{activeJob.message}</span>
              <div className="w-48 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    activeJob.status === 'error' ? 'bg-red-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${activeJob.progress}%` }}
                />
              </div>
              <span className="font-mono text-amber-300 font-bold">{activeJob.progress}%</span>
              {activeJob.status === 'done' && activeJob.result?.exportRecord && (
                <a
                  href={activeJob.result.exportRecord.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400"
                >
                  Tải / Xem MP4 ngay
                </a>
              )}
              {activeJob.status !== 'running' && (
                <button onClick={() => setActiveJob(null)} className="text-slate-400 hover:text-white ml-auto">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : toast ? (
            <div className={`flex items-center gap-2 ${toast.type === 'ok' ? 'text-emerald-300' : 'text-red-300'}`}>
              {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{toast.text}</span>
            </div>
          ) : null}
        </div>
      )}

      {/* Middle 3-Column Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT PANEL: Scenes / Assets / Exports */}
        <aside className="w-[270px] bg-[#101622] border-r border-slate-800 flex flex-col shrink-0">
          <div className="grid grid-cols-3 border-b border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setLeftTab('scenes')}
              className={`py-2.5 border-b-2 transition ${
                leftTab === 'scenes' ? 'border-amber-400 text-amber-300 bg-[#151d2d]' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Phân cảnh
            </button>
            <button
              onClick={() => setLeftTab('assets')}
              className={`py-2.5 border-b-2 transition ${
                leftTab === 'assets' ? 'border-amber-400 text-amber-300 bg-[#151d2d]' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Tư liệu ({assets.length})
            </button>
            <button
              onClick={() => setLeftTab('exports')}
              className={`py-2.5 border-b-2 transition ${
                leftTab === 'exports' ? 'border-amber-400 text-amber-300 bg-[#151d2d]' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Đã xuất ({project.exports?.length || 0})
            </button>
          </div>

          {leftTab === 'scenes' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-2.5 border-b border-slate-800/80">
                <button
                  onClick={handleAddScene}
                  className="w-full py-2 rounded-lg bg-[#1a2234] hover:bg-[#232f47] border border-slate-700 text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm cảnh mới
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {project.scenes.map((sc, idx) => {
                  const active = sc.id === selectedScene?.id;
                  const meta = SCENE_TYPE_META[sc.type] || SCENE_TYPE_META['footage-overlay'];
                  return (
                    <div
                      key={sc.id}
                      onClick={() => handleSeekToScene(sc.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition group ${
                        active
                          ? 'bg-[#1a2438] border-amber-500/70 shadow-sm'
                          : 'bg-[#131a27] border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.badge}`}>
                          {sc.partId} · {meta.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{sc.durationSec}s</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-100 line-clamp-1">{sc.title}</div>
                      <div className="flex items-center justify-between mt-2">
                        <span
                          className={`text-[10px] inline-flex items-center gap-1 ${
                            sc.audioUrl ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          <Volume2 className="w-3 h-3" />
                          {sc.audioUrl ? 'Đã có Kokoro' : 'Chưa tạo giọng'}
                        </span>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleMoveScene(idx, -1); }}
                            className="p-1 text-slate-400 hover:text-white"
                            title="Lên"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleMoveScene(idx, 1); }}
                            className="p-1 text-slate-400 hover:text-white"
                            title="Xuống"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDuplicateScene(sc); }}
                            className="p-1 text-slate-400 hover:text-white"
                            title="Nhân bản"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteScene(sc.id); }}
                            className="p-1 text-slate-400 hover:text-red-400"
                            title="Xóa"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {leftTab === 'assets' && (
            <div className="flex-1 flex flex-col min-h-0 p-3 space-y-3 overflow-y-auto">
              <label className="w-full py-3 px-3 rounded-xl border border-dashed border-slate-600 hover:border-amber-400 bg-[#141c2b] flex flex-col items-center justify-center gap-1.5 cursor-pointer text-xs text-slate-300">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin text-amber-400" /> : <Upload className="w-5 h-5 text-amber-400" />}
                <span className="font-semibold">{uploading ? 'Đang tải lên...' : 'Tải lên Footage / Ảnh / Nhạc'}</span>
                <span className="text-[10px] text-slate-500">MP4, JPG, PNG, MP3, WAV</span>
                <input type="file" className="hidden" onChange={handleUploadAsset} accept="video/*,image/*,audio/*" />
              </label>

              {assets.length === 0 && (
                <div className="text-xs text-slate-500 text-center py-6">
                  Chưa có file tư liệu nào. Tải clip quân sự (DVIDS / stock) hoặc nhạc nền để chèn vào cảnh.
                </div>
              )}

              <div className="space-y-2">
                {assets.map((a) => (
                  <div key={a.filename} className="p-2.5 rounded-xl bg-[#141c2b] border border-slate-800 text-xs">
                    <div className="font-medium text-slate-200 truncate" title={a.filename}>{a.filename}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 uppercase font-mono">
                      {a.kind} · {a.sizeMb} MB
                    </div>
                    <div className="flex gap-1.5 mt-2">
                      {(a.kind === 'video' || a.kind === 'image') && (
                        <button
                          onClick={() => {
                            updateScene({ mediaUrl: a.url, mediaType: a.kind as 'video' | 'image' });
                            showToast('ok', `Đã gắn vào cảnh: ${selectedScene?.title}`);
                          }}
                          className="flex-1 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold text-[11px]"
                        >
                          Gắn nền cảnh đang chọn
                        </button>
                      )}
                      {a.kind === 'audio' && (
                        <button
                          onClick={() => {
                            updateProjectLocal((p) => ({ ...p, bgmUrl: a.url }));
                            showToast('ok', 'Đã đặt làm nhạc nền (BGM) toàn video');
                          }}
                          className="flex-1 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-semibold text-[11px]"
                        >
                          Đặt làm Nhạc nền (BGM)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {leftTab === 'exports' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              <div className="text-[11px] text-slate-400 mb-1">
                Xuất nhanh từng phần (tối ưu cho video 30 phút):
              </div>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {project.parts.map((pt) => (
                  <button
                    key={pt.id}
                    onClick={() => handleRenderMp4(pt.id)}
                    disabled={activeJob?.status === 'running'}
                    className="px-2.5 py-1 rounded-lg bg-[#1a2436] hover:bg-amber-500 hover:text-slate-950 border border-slate-700 text-xs font-bold transition disabled:opacity-50"
                  >
                    Xuất {pt.id}
                  </button>
                ))}
              </div>

              {(project.exports || []).length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-6">
                  Chưa có file MP4 nào được xuất. Bấm nút <strong>Xuất video (.mp4)</strong> ở góc trên phải.
                </div>
              ) : (
                (project.exports || []).map((ex) => (
                  <div key={ex.filename} className="p-2.5 rounded-xl bg-[#141c2b] border border-slate-800 text-xs">
                    <div className="font-semibold text-emerald-300 truncate">{ex.filename}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5 font-mono">{ex.sizeMb} MB</div>
                    <a
                      href={ex.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 font-semibold text-[11px]"
                    >
                      <Download className="w-3 h-3" /> Mở / Tải về MP4
                    </a>
                  </div>
                ))
              )}
            </div>
          )}
        </aside>

        {/* CENTER STAGE: Remotion Live Preview */}
        <main className="flex-1 flex flex-col bg-[#080b12] min-w-0">
          <div className="flex-1 flex items-center justify-center p-4 min-h-0">
            <div className="w-full max-w-[960px] aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-slate-800/90 relative">
              <Player
                ref={playerRef}
                component={MilitaryVideo}
                inputProps={{ project, assetBaseUrl: '' }}
                durationInFrames={totalFrames}
                compositionWidth={1920}
                compositionHeight={1080}
                fps={fps}
                style={{ width: '100%', height: '100%' }}
                controls={false}
                clickToPlay
              />
            </div>
          </div>

          {/* Transport Bar */}
          <div className="h-11 bg-[#101622] border-t border-slate-800 px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="w-8 h-8 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center transition"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <div className="font-mono text-xs text-slate-300">
                <span className="text-amber-400 font-bold">{fmtTime(currentFrame / fps)}</span>
                <span className="text-slate-600 mx-1.5">/</span>
                <span>{fmtTime(totalSec)}</span>
                <span className="text-slate-500 ml-2 text-[11px]">(Frame {currentFrame})</span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-400">
              {selectedScene && (
                <span className="truncate max-w-[340px]">
                  Đang chọn: <strong className="text-slate-200">{selectedScene.title}</strong>
                </span>
              )}
            </div>
          </div>
        </main>

        {/* RIGHT PANEL: Inspector (matches video right-side panel in Vietnamese!) */}
        <aside className="w-[350px] bg-[#101622] border-l border-slate-800 overflow-y-auto p-4 shrink-0">
          {selectedScene ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                  <Layers className="w-4 h-4" />
                  Thuộc tính cảnh
                </div>
                <span className="text-[11px] font-mono text-slate-500">{selectedScene.id}</span>
              </div>

              {/* Basic Scene Metadata */}
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Tên cảnh</label>
                  <input
                    type="text"
                    value={selectedScene.title}
                    onChange={(e) => updateScene({ title: e.target.value })}
                    className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Loại đồ họa</label>
                    <select
                      value={selectedScene.visualComponent || selectedScene.type}
                      onChange={(e) => {
                        const val = e.target.value as SceneType;
                        const isDefense9 = [
                          'KineticHeroCounter',
                          'TacticalChapterHUD',
                          'UnitCostBreakdown',
                          'SankeyMoneyFlow',
                          'AnimatedDataChart',
                          'GlobalLogisticsMap',
                          'SupplyChainGraph',
                          'ReportQuoteCard',
                          'CostExchangeScale',
                        ].includes(val);
                        updateScene({
                          type: val,
                          visualComponent: isDefense9 ? (val as any) : undefined,
                        });
                      }}
                      className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                    >
                      {(Object.keys(SCENE_TYPE_META) as SceneType[]).map((t) => (
                        <option key={t} value={t}>
                          {SCENE_TYPE_META[t].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Phần (Chapter)</label>
                    <input
                      type="text"
                      value={selectedScene.partId}
                      onChange={(e) => updateScene({ partId: e.target.value })}
                      className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Thời lượng (s)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1.5"
                      max="120"
                      value={selectedScene.durationSec}
                      onChange={(e) => updateScene({ durationSec: Number(e.target.value) || 5 })}
                      className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Chuyển cảnh</label>
                    <select
                      value={selectedScene.transition}
                      onChange={(e) => updateScene({ transition: e.target.value as Scene['transition'] })}
                      className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                    >
                      <option value="fade">Mờ dần (Fade)</option>
                      <option value="zoom">Phóng nhẹ (Zoom)</option>
                      <option value="slide">Trượt (Slide)</option>
                      <option value="cut">Cắt thẳng (Cut)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Màu nhấn</label>
                    <input
                      type="color"
                      value={selectedScene.accentColor || '#f59e0b'}
                      onChange={(e) => updateScene({ accentColor: e.target.value })}
                      className="w-full h-[30px] bg-[#172030] border border-slate-700 rounded-lg p-0.5 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Kokoro Voice Section */}
              <div className="p-3 rounded-xl bg-[#141c2c] border border-emerald-500/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5" /> Giọng đọc Kokoro-82M
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedScene.showSubtitles}
                      onChange={(e) => updateScene({ showSubtitles: e.target.checked })}
                      className="accent-amber-500"
                    />
                    Phụ đề highlight
                  </label>
                </div>

                <textarea
                  rows={3}
                  value={selectedScene.narration}
                  onChange={(e) => updateScene({ narration: e.target.value })}
                  placeholder="Nhập lời thoại tiếng Anh cho Kokoro đọc..."
                  className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-emerald-400"
                />

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={selectedScene.voice || project.defaultVoice}
                    onChange={(e) => updateScene({ voice: e.target.value })}
                    className="col-span-2 bg-[#0d1320] border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-white"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} · {v.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.05"
                    min="0.7"
                    max="1.4"
                    value={selectedScene.speed || 1.0}
                    onChange={(e) => updateScene({ speed: Number(e.target.value) || 1.0 })}
                    title="Tốc độ đọc"
                    className="bg-[#0d1320] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-mono"
                  />
                </div>

                <button
                  onClick={handleSynthesizeScene}
                  disabled={ttsLoadingSceneId === selectedScene.id}
                  className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-60 transition"
                >
                  {ttsLoadingSceneId === selectedScene.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {ttsLoadingSceneId === selectedScene.id ? 'Đang tổng hợp giọng...' : 'Tạo giọng Kokoro cảnh này'}
                </button>

                {selectedScene.audioUrl && (
                  <audio controls src={selectedScene.audioUrl} className="w-full h-8 mt-1" />
                )}
              </div>

              {/* Common Visual Labels */}
              <div className="space-y-2 pt-1 border-t border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Nội dung hiển thị trên khung hình
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Nhãn góc trên (HUD)</label>
                  <input
                    type="text"
                    value={selectedScene.topLabel || ''}
                    onChange={(e) => updateScene({ topLabel: e.target.value })}
                    className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                {(selectedScene.type === 'chapter-title' || selectedScene.type === 'footage-overlay') && (
                  <>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Tiêu đề chính</label>
                      <input
                        type="text"
                        value={selectedScene.headline || ''}
                        onChange={(e) => updateScene({ headline: e.target.value })}
                        className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Mô tả phụ</label>
                      <input
                        type="text"
                        value={selectedScene.subtext || ''}
                        onChange={(e) => updateScene({ subtext: e.target.value })}
                        className="w-full bg-[#172030] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Type-Specific Controls */}
              {selectedScene.type === 'tactical-map' && (
                <div className="p-3 rounded-xl bg-[#141c2c] border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-amber-300 uppercase">Cấu hình Bản đồ chiến thuật</div>
                  <select
                    value={selectedScene.mapConfig?.region || 'indo-pacific'}
                    onChange={(e) =>
                      updateScene({
                        mapConfig: {
                          region: e.target.value as any,
                          focusLabel: selectedScene.mapConfig?.focusLabel || 'CONTESTED ZONE',
                          metric: selectedScene.mapConfig?.metric || '~1,200 KM',
                          metricSub: selectedScene.mapConfig?.metricSub || 'COMBAT RADIUS',
                          targetX: selectedScene.mapConfig?.targetX ?? 46,
                          targetY: selectedScene.mapConfig?.targetY ?? 44,
                          originX: selectedScene.mapConfig?.originX ?? 24,
                          originY: selectedScene.mapConfig?.originY ?? 31,
                          rangeRadius: selectedScene.mapConfig?.rangeRadius ?? 230,
                        },
                      })
                    }
                    className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                  >
                    <option value="indo-pacific">Ấn Độ - Thái Bình Dương (Indo-Pacific)</option>
                    <option value="europe">Châu Âu / Đông Âu (Europe)</option>
                    <option value="middle-east">Trung Đông (Middle East)</option>
                    <option value="global">Bản đồ Toàn cầu (Global)</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Nhãn khu vực (VD: CONTESTED AIRSPACE)"
                    value={selectedScene.mapConfig?.focusLabel || ''}
                    onChange={(e) =>
                      updateScene({ mapConfig: { ...(selectedScene.mapConfig as any), focusLabel: e.target.value } })
                    }
                    className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Chỉ số lớn (VD: ~1,239 KM)"
                      value={selectedScene.mapConfig?.metric || ''}
                      onChange={(e) =>
                        updateScene({ mapConfig: { ...(selectedScene.mapConfig as any), metric: e.target.value } })
                      }
                      className="bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-bold"
                    />
                    <input
                      type="text"
                      placeholder="Đơn vị phụ"
                      value={selectedScene.mapConfig?.metricSub || ''}
                      onChange={(e) =>
                        updateScene({ mapConfig: { ...(selectedScene.mapConfig as any), metricSub: e.target.value } })
                      }
                      className="bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}

              {selectedScene.type === 'stat-counter' && (
                <div className="p-3 rounded-xl bg-[#141c2c] border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-rose-300 uppercase">Cấu hình Số liệu đếm tăng</div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Tiền tố ($)"
                      value={selectedScene.counterConfig?.prefix || ''}
                      onChange={(e) =>
                        updateScene({ counterConfig: { ...(selectedScene.counterConfig as any), prefix: e.target.value } })
                      }
                      className="bg-[#0d1320] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      placeholder="Số đích"
                      value={selectedScene.counterConfig?.endValue ?? 82}
                      onChange={(e) =>
                        updateScene({
                          counterConfig: { ...(selectedScene.counterConfig as any), endValue: Number(e.target.value) },
                        })
                      }
                      className="bg-[#0d1320] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Hậu tố (M / B / KM)"
                      value={selectedScene.counterConfig?.suffix || ''}
                      onChange={(e) =>
                        updateScene({ counterConfig: { ...(selectedScene.counterConfig as any), suffix: e.target.value } })
                      }
                      className="bg-[#0d1320] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Chú thích bên dưới"
                    value={selectedScene.counterConfig?.caption || ''}
                    onChange={(e) =>
                      updateScene({ counterConfig: { ...(selectedScene.counterConfig as any), caption: e.target.value } })
                    }
                    className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Nhãn Badge phía trên"
                    value={selectedScene.counterConfig?.badgeText || ''}
                    onChange={(e) =>
                      updateScene({ counterConfig: { ...(selectedScene.counterConfig as any), badgeText: e.target.value } })
                    }
                    className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              )}

              {selectedScene.type === 'line-chart' && (
                <div className="p-3 rounded-xl bg-[#141c2c] border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-blue-300 uppercase">Cấu hình Biểu đồ đường</div>
                  <input
                    type="text"
                    placeholder="Tiêu đề biểu đồ"
                    value={selectedScene.chartConfig?.title || ''}
                    onChange={(e) =>
                      updateScene({ chartConfig: { ...(selectedScene.chartConfig as any), title: e.target.value } })
                    }
                    className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Đơn vị trục Y"
                    value={selectedScene.chartConfig?.unit || ''}
                    onChange={(e) =>
                      updateScene({ chartConfig: { ...(selectedScene.chartConfig as any), unit: e.target.value } })
                    }
                    className="w-full bg-[#0d1320] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="space-y-1.5 pt-1">
                    {(selectedScene.chartConfig?.points || []).map((pt, i) => (
                      <div key={i} className="grid grid-cols-5 gap-1.5">
                        <input
                          type="text"
                          value={pt.label}
                          onChange={(e) => {
                            const nextPts = [...(selectedScene.chartConfig?.points || [])];
                            nextPts[i] = { ...nextPts[i], label: e.target.value };
                            updateScene({ chartConfig: { ...(selectedScene.chartConfig as any), points: nextPts } });
                          }}
                          className="col-span-2 bg-[#0d1320] border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                        />
                        <input
                          type="number"
                          value={pt.value}
                          onChange={(e) => {
                            const nextPts = [...(selectedScene.chartConfig?.points || [])];
                            nextPts[i] = { ...nextPts[i], value: Number(e.target.value) };
                            updateScene({ chartConfig: { ...(selectedScene.chartConfig as any), points: nextPts } });
                          }}
                          className="col-span-2 bg-[#0d1320] border border-slate-700 rounded px-2 py-1 text-xs text-white font-mono"
                        />
                        <button
                          onClick={() => {
                            const nextPts = (selectedScene.chartConfig?.points || []).filter((_, idx) => idx !== i);
                            updateScene({ chartConfig: { ...(selectedScene.chartConfig as any), points: nextPts } });
                          }}
                          className="text-slate-500 hover:text-red-400 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => {
                        const pts = selectedScene.chartConfig?.points || [];
                        updateScene({
                          chartConfig: {
                            title: selectedScene.chartConfig?.title || 'Defense Growth',
                            unit: selectedScene.chartConfig?.unit || 'Units',
                            points: [...pts, { label: String(2026 + pts.length), value: 1500 }],
                          },
                        });
                      }}
                      className="text-[11px] text-blue-300 hover:underline font-semibold"
                    >
                      + Thêm mốc dữ liệu
                    </button>
                  </div>
                </div>
              )}

              {selectedScene.type === 'weapon-compare' && (
                <div className="p-3 rounded-xl bg-[#141c2c] border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-purple-300 uppercase">So sánh 2 Hệ thống vũ khí</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Bên trái (F-35A)"
                      value={selectedScene.compareConfig?.leftName || ''}
                      onChange={(e) =>
                        updateScene({
                          compareConfig: { ...(selectedScene.compareConfig as any), leftName: e.target.value },
                        })
                      }
                      className="bg-[#0d1320] border border-sky-500/40 rounded-lg px-2 py-1.5 text-xs text-sky-300 font-bold"
                    />
                    <input
                      type="text"
                      placeholder="Bên phải (Su-57)"
                      value={selectedScene.compareConfig?.rightName || ''}
                      onChange={(e) =>
                        updateScene({
                          compareConfig: { ...(selectedScene.compareConfig as any), rightName: e.target.value },
                        })
                      }
                      className="bg-[#0d1320] border border-red-500/40 rounded-lg px-2 py-1.5 text-xs text-red-300 font-bold"
                    />
                  </div>
                  {(selectedScene.compareConfig?.rows || []).map((row, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-[#0d1320] border border-slate-800 space-y-1.5">
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) => {
                          const rows = [...(selectedScene.compareConfig?.rows || [])];
                          rows[idx] = { ...rows[idx], label: e.target.value };
                          updateScene({ compareConfig: { ...(selectedScene.compareConfig as any), rows } });
                        }}
                        className="w-full bg-transparent border-b border-slate-800 pb-1 text-[11px] font-bold text-slate-200 focus:outline-none"
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={row.leftText}
                          onChange={(e) => {
                            const rows = [...(selectedScene.compareConfig?.rows || [])];
                            rows[idx] = { ...rows[idx], leftText: e.target.value };
                            updateScene({ compareConfig: { ...(selectedScene.compareConfig as any), rows } });
                          }}
                          className="bg-[#151e30] rounded px-2 py-1 text-[11px] text-sky-200"
                        />
                        <input
                          type="text"
                          value={row.rightText}
                          onChange={(e) => {
                            const rows = [...(selectedScene.compareConfig?.rows || [])];
                            rows[idx] = { ...rows[idx], rightText: e.target.value };
                            updateScene({ compareConfig: { ...(selectedScene.compareConfig as any), rows } });
                          }}
                          className="bg-[#151e30] rounded px-2 py-1 text-[11px] text-red-200"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-slate-500">Chọn một cảnh để chỉnh sửa.</div>
          )}
        </aside>
      </div>

      {/* BOTTOM MULTI-TRACK TIMELINE (matches video bottom timeline!) */}
      <section className="h-[175px] bg-[#0e131e] border-t border-slate-800 flex flex-col shrink-0 select-none">
        {/* Timeline Ruler */}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - 110) / (rect.width - 110)));
            const targetFrame = Math.round(ratio * totalFrames);
            playerRef.current?.seekTo(targetFrame);
            setCurrentFrame(targetFrame);
          }}
          className="h-7 bg-[#141b29] border-b border-slate-800 flex items-center cursor-pointer relative"
        >
          <div className="w-[110px] px-3 text-[10px] font-bold uppercase text-slate-500 border-r border-slate-800 h-full flex items-center">
            TIMELINE
          </div>
          <div className="flex-1 flex justify-between px-3 text-[10px] font-mono text-slate-500">
            {[0, 0.25, 0.5, 0.75, 1].map((r, i) => (
              <span key={i}>{fmtTime(totalSec * r)}</span>
            ))}
          </div>
        </div>

        {/* Tracks Container */}
        <div className="flex-1 relative overflow-hidden flex flex-col justify-evenly py-1.5">
          {/* Playhead Red Line */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none"
            style={{
              left: `calc(110px + (100% - 110px) * ${Math.min(1, currentFrame / Math.max(totalFrames, 1))})`,
            }}
          >
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full -ml-[4px] -mt-1 shadow" />
          </div>

          {/* Track 1: Video / Graphics Scenes */}
          <div className="flex items-center h-11">
            <div className="w-[110px] px-3 text-[11px] font-semibold text-sky-300 flex items-center gap-1.5 shrink-0">
              <Film className="w-3.5 h-3.5" /> Video
            </div>
            <div className="flex-1 flex gap-1 pr-2 h-9">
              {sceneTimeline.map(({ scene, frames }) => {
                const widthPct = (frames / totalFrames) * 100;
                const active = scene.id === selectedScene?.id;
                const meta = SCENE_TYPE_META[scene.type] || SCENE_TYPE_META['footage-overlay'];
                return (
                  <button
                    key={scene.id}
                    onClick={() => handleSeekToScene(scene.id)}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: active ? `${meta.color}44` : `${meta.color}22`,
                      borderColor: active ? meta.color : `${meta.color}66`,
                    }}
                    title={`${scene.title} (${scene.durationSec}s)`}
                    className="h-full rounded-md border px-2 text-left overflow-hidden transition hover:brightness-125"
                  >
                    <div className="text-[11px] font-bold text-white truncate">{scene.title}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 2: Kokoro Voice Audio */}
          <div className="flex items-center h-10">
            <div className="w-[110px] px-3 text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5 shrink-0">
              <Mic className="w-3.5 h-3.5" /> Kokoro
            </div>
            <div className="flex-1 flex gap-1 pr-2 h-8">
              {sceneTimeline.map(({ scene, frames }) => {
                const widthPct = (frames / totalFrames) * 100;
                return (
                  <div
                    key={scene.id}
                    onClick={() => handleSeekToScene(scene.id)}
                    style={{ width: `${widthPct}%` }}
                    className={`h-full rounded-md px-2 flex items-center cursor-pointer overflow-hidden text-[10px] font-mono ${
                      scene.audioUrl
                        ? 'bg-emerald-500/25 border border-emerald-500/60 text-emerald-200'
                        : 'bg-slate-800/40 border border-dashed border-slate-700 text-slate-500'
                    }`}
                  >
                    <span className="truncate">
                      {scene.audioUrl ? `🎙 ${scene.voice} · ${scene.durationSec}s` : 'Chưa tạo giọng'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Track 3: BGM */}
          <div className="flex items-center h-9">
            <div className="w-[110px] px-3 text-[11px] font-semibold text-amber-300 flex items-center gap-1.5 shrink-0">
              <Music className="w-3.5 h-3.5" /> Nhạc nền
            </div>
            <div className="flex-1 pr-2 flex items-center gap-3">
              <div className="flex-1 h-7 rounded-md bg-amber-500/15 border border-amber-500/35 px-3 flex items-center justify-between text-[11px] text-amber-200">
                <span className="truncate">
                  {project.bgmUrl ? project.bgmUrl.split('/').pop() : 'Chưa gắn nhạc nền (vào tab Tư liệu để tải file MP3)'}
                </span>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className="text-[10px] text-slate-400">Âm lượng:</span>
                  <input
                    type="range"
                    min="0"
                    max="0.5"
                    step="0.02"
                    value={project.bgmVolume ?? 0.14}
                    onChange={(e) => updateProjectLocal((p) => ({ ...p, bgmVolume: Number(e.target.value) }))}
                    className="w-20 accent-amber-400"
                  />
                  <span className="font-mono text-[10px] w-8">{Math.round((project.bgmVolume ?? 0.14) * 100)}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Auto-Split Script Modal */}
      {showScriptModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121926] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-indigo-400" />
                Tự động tách kịch bản (5 phút – 30 phút) thành phân cảnh
              </h3>
              <button onClick={() => setShowScriptModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              Dán toàn bộ kịch bản tiếng Anh vào đây (mỗi đoạn cách nhau 1 dòng trống, dùng <code className="text-amber-300"># PART 1: Title</code> để tách chương). Hệ thống sẽ tự động chia <code className="text-amber-300">P0, P1, P2...</code>, chọn mẫu đồ họa quân sự phù hợp (Bản đồ, Số liệu, Biểu đồ, So sánh), sau đó bạn chỉ cần bấm <strong>Tạo giọng tất cả (Kokoro)</strong>!
            </p>
            <textarea
              rows={11}
              value={rawScript}
              onChange={(e) => setRawScript(e.target.value)}
              placeholder={`# PART 1: The Stealth Revolution\n\nModern air combat is decided long before enemy fighters ever enter visual range.\n\nAcross a 1,200 km contested zone in the Indo-Pacific, stealth jets rely on radar cross-sections smaller than a metal marble.\n\n# PART 2: Cost and Production Scale\n\nAt $82 million per aircraft, allied deliveries surged past 1,100 operational units.`}
              className="w-full bg-[#0a0f18] border border-slate-700 rounded-xl p-3 text-xs text-slate-100 font-mono leading-relaxed focus:outline-none focus:border-indigo-400"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowScriptModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Hủy
              </button>
              <button
                onClick={handleAutoSplit}
                disabled={splitting || !rawScript.trim()}
                className="px-5 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {splitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                {splitting ? 'Đang phân tích...' : 'Tự chia phân cảnh ngay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
