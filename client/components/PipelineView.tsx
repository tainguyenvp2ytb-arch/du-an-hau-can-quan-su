import React, { useEffect, useState } from 'react';
import {
  Rocket,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sparkles,
  FileText,
  Film,
  Settings,
  ArrowRight,
  Download,
  TrendingUp,
  Terminal,
  BookOpen,
  Cpu,
  X,
  RefreshCw,
} from 'lucide-react';
import type { AiSettings, KokoroVoice, PipelineRun } from '../../shared/types';
import { api, DefenseHubPayload } from '../api';

interface Props {
  voices: KokoroVoice[];
  onOpenStudio: (projectId: string) => void;
  onOpenOffice: () => void;
  onProjectsChanged: () => Promise<void>;
}

export const PipelineView: React.FC<Props> = ({
  voices,
  onOpenStudio,
  onOpenOffice,
  onProjectsChanged,
}) => {
  const [hub, setHub] = useState<DefenseHubPayload | null>(null);
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [sourceTab, setSourceTab] = useState<'ideas' | 'episodes' | 'custom'>('ideas');
  const [selectedIdeaId, setSelectedIdeaId] = useState<string>('');
  const [selectedEpisodeSlug, setSelectedEpisodeSlug] = useState<string>('');
  const [customTopic, setCustomTopic] = useState<string>('');
  const [voice, setVoice] = useState<string>('bm_george');
  const [voiceScope, setVoiceScope] = useState<'p0' | 'first-5' | 'all'>('p0');
  const [autoRenderMp4, setAutoRenderMp4] = useState<boolean>(true);

  const [activeRun, setActiveRun] = useState<PipelineRun | null>(null);
  const [starting, setStarting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Settings form state
  const [cfgProvider, setCfgProvider] = useState<AiSettings['provider']>('gemini');
  const [cfgApiKey, setCfgApiKey] = useState<string>('');
  const [cfgModel, setCfgModel] = useState<string>('gemini-2.5-flash');
  const [cfgRepo, setCfgRepo] = useState<string>('');
  const [savingCfg, setSavingCfg] = useState(false);

  const loadHub = async () => {
    setLoading(true);
    try {
      const [hubRes, runsRes] = await Promise.all([api.getHubStatus(), api.listPipelineRuns()]);
      setHub(hubRes.hub);
      setSettings(hubRes.settings);
      setCfgProvider(hubRes.settings.provider);
      setCfgApiKey(hubRes.settings.apiKey || '');
      setCfgModel(hubRes.settings.model || 'gemini-2.5-flash');
      setCfgRepo(hubRes.settings.defenseRepoPath || '');
      if (hubRes.hub.rankedTopics.length > 0 && !selectedIdeaId) {
        setSelectedIdeaId(hubRes.hub.rankedTopics[0].idea_id);
      }
      if (hubRes.hub.episodes.length > 0 && !selectedEpisodeSlug) {
        setSelectedEpisodeSlug(hubRes.hub.episodes[0].slug);
      }
      if (runsRes.runs.length > 0 && !activeRun) {
        setActiveRun(runsRes.runs[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, []);

  // Poll active run every 1s while running
  useEffect(() => {
    if (!activeRun || activeRun.status !== 'running') return;
    const timer = setInterval(async () => {
      try {
        const res = await api.getPipelineRun(activeRun.id);
        setActiveRun(res.run);
        if (res.run.status !== 'running') {
          await onProjectsChanged();
          loadHub();
        }
      } catch {
        // ignore transient poll
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeRun?.id, activeRun?.status]);

  const handleLaunchPipeline = async (overrideMode?: 'scan-and-produce') => {
    setStarting(true);
    try {
      const mode =
        overrideMode ||
        (sourceTab === 'ideas'
          ? 'from-idea'
          : sourceTab === 'episodes'
            ? 'from-episode'
            : 'custom-topic');

      const res = await api.startPipeline({
        mode,
        ideaId: selectedIdeaId,
        episodeSlug: selectedEpisodeSlug,
        customTopic: customTopic.trim(),
        voice,
        voiceScope,
        autoRenderMp4,
      });
      setActiveRun(res.run);
    } catch (err: any) {
      alert(`Không thể khởi chạy dây chuyền AI: ${err.message}`);
    } finally {
      setStarting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const res = await api.saveSettings({
        provider: cfgProvider,
        apiKey: cfgApiKey,
        model: cfgModel,
        defenseRepoPath: cfgRepo,
      });
      setSettings(res.settings);
      setShowSettings(false);
      await loadHub();
    } finally {
      setSavingCfg(false);
    }
  };

  if (loading && !hub) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#f2f4f7] text-slate-500 text-sm">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-amber-500" />
        Đang kết nối 2 Skill từ defense-econ-yt...
      </div>
    );
  }

  const isRunning = activeRun?.status === 'running';

  return (
    <div className="flex-1 overflow-y-auto bg-[#f2f4f7] text-slate-900">
      <div className="max-w-[1260px] mx-auto px-7 py-6 space-y-6">
        {/* Header + Connected Skills Status */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold mb-2">
              <Cpu className="w-3.5 h-3.5" />
              MASTER AI ORCHESTRATOR · TÍCH HỢP 2 SKILL + KOKORO + REMOTION
            </div>
            <h1 className="text-[28px] font-extrabold text-slate-900 tracking-tight">
              Tổng AI Agent Sản Xuất Tự Động (A → Z)
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Bấm tạo một lần — 5 AI Agent sẽ lần lượt chạy tuần tự từ săn ý tưởng viral, viết & kiểm định kịch bản, duyệt QA Văn phòng, tạo giọng Kokoro-82M cho đến xuất MP4 1080p.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadHub}
              className="p-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 shadow-sm"
              title="Làm mới kho ý tưởng & tập"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold shadow-sm"
            >
              <Settings className="w-4 h-4 text-amber-600" />
              Cài đặt AI Key ({settings?.hasApiKey ? `${settings.provider.toUpperCase()} ✓` : 'Chế độ cục bộ'})
            </button>
          </div>
        </div>

        {/* 4 Integrated Modules Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Skill 1 · Ý tưởng Viral</div>
              <div className="text-xs font-bold text-slate-900 font-mono mt-0.5">defense-viral-topic-scout</div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                hub?.skills.topicScout.installed
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {hub?.skills.topicScout.installed ? 'Đã nối ✓' : 'Thiếu'}
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Skill 2 · Kịch bản 25–30p</div>
              <div className="text-xs font-bold text-slate-900 font-mono mt-0.5">defense-econ-scriptwriter</div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                hub?.skills.scriptwriter.installed
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {hub?.skills.scriptwriter.installed ? 'Đã nối ✓' : 'Thiếu'}
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Giọng đọc & Word-Sync</div>
              <div className="text-xs font-bold text-slate-900 font-mono mt-0.5">Kokoro-82M (Local)</div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              Sẵn sàng ✓
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Đồ họa Code-Video</div>
              <div className="text-xs font-bold text-slate-900 font-mono mt-0.5">Remotion (9 Components)</div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              Đủ 9/9 ✓
            </span>
          </div>
        </div>

        {/* LIVE 5-AGENT SEQUENTIAL PIPELINE BOARD */}
        <div className="bg-[#0e131e] text-slate-100 rounded-2xl border border-slate-800 shadow-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <div>
                <div className="text-sm font-extrabold text-white">
                  Dây chuyền 5 AI Agent hoạt động tuần tự
                </div>
                <div className="text-xs text-slate-400">
                  {activeRun
                    ? `Phiên hiện tại: ${activeRun.topicLabel}`
                    : 'Chọn 1 ý tưởng bên dưới và bấm "Chạy Tổng AI Agent" để xem 5 AI lần lượt làm việc'}
                </div>
              </div>
            </div>

            {activeRun && activeRun.status === 'done' && (
              <div className="flex items-center gap-2 flex-wrap">
                {activeRun.projectId && (
                  <button
                    onClick={() => onOpenStudio(activeRun.projectId!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
                  >
                    <Film className="w-4 h-4" /> Mở Xưởng Dựng
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={onOpenOffice}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700"
                >
                  Xem bảng Văn phòng
                </button>
                {activeRun.exportUrl && (
                  <a
                    href={activeRun.exportUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold"
                  >
                    <Download className="w-4 h-4" /> Tải / Xem MP4 ngay
                  </a>
                )}
              </div>
            )}
          </div>

          {/* 5 Sequential Agent Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {(
              activeRun?.agents || [
                { id: 'topic-scout', name: 'AI 1 · Săn Ý Tưởng', skill: 'defense-viral-topic-scout', status: 'pending', progress: 0, summary: 'Chấm điểm & chọn ý tưởng S-Tier' },
                { id: 'scriptwriter', name: 'AI 2 · Viết Kịch Bản', skill: 'defense-econ-scriptwriter', status: 'pending', progress: 0, summary: 'Sinh 03_script.json + kiểm định' },
                { id: 'qa-director', name: 'AI 3 · QA & Ảnh Bìa', skill: 'van-phong-qa-board', status: 'pending', progress: 0, summary: 'Chấm điểm từng phần & ảnh bìa' },
                { id: 'kokoro-voice', name: 'AI 4 · Giọng Kokoro', skill: 'hexgrad/kokoro', status: 'pending', progress: 0, summary: 'Tạo WAV + đồng bộ sub-beat' },
                { id: 'remotion-producer', name: 'AI 5 · Xuất MP4', skill: 'remotion-9-components', status: 'pending', progress: 0, summary: 'Render 1080p đủ 9 đồ họa' },
              ]
            ).map((ag: any) => {
              const borderCls =
                ag.status === 'running'
                  ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                  : ag.status === 'done'
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : ag.status === 'error'
                      ? 'border-red-500 bg-red-500/10'
                      : 'border-slate-800 bg-[#131a28]';

              return (
                <div key={ag.id} className={`rounded-xl border p-3.5 flex flex-col justify-between transition ${borderCls}`}>
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[10px] font-mono text-slate-400 truncate">{ag.skill}</span>
                      {ag.status === 'running' ? (
                        <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                      ) : ag.status === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : ag.status === 'error' ? (
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-600 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs font-extrabold text-white leading-snug">{ag.name}</div>
                    <div className="text-[11px] text-slate-300 mt-1.5 leading-relaxed min-h-[34px]">
                      {ag.summary}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          ag.status === 'done'
                            ? 'bg-emerald-400'
                            : ag.status === 'error'
                              ? 'bg-red-500'
                              : 'bg-amber-400'
                        }`}
                        style={{ width: `${ag.progress || 0}%` }}
                      />
                    </div>
                    {ag.metrics && ag.metrics.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {ag.metrics.map((m: string, i: number) => (
                          <span
                            key={i}
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900/90 text-slate-300 border border-slate-700"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Execution Logs */}
          {activeRun && activeRun.logs.length > 0 && (
            <div className="mt-4 bg-[#070a10] border border-slate-800 rounded-xl p-3 max-h-[170px] overflow-y-auto font-mono text-[11px] space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 mb-1 pb-1 border-b border-slate-800/80">
                <Terminal className="w-3.5 h-3.5" /> NHẬT KÝ HOẠT ĐỘNG AI REALTIME
              </div>
              {activeRun.logs.map((lg, i) => (
                <div key={i} className="flex gap-2 leading-relaxed">
                  <span className="text-slate-600 shrink-0">[{lg.ts}]</span>
                  <span className="text-sky-400 font-bold shrink-0">{lg.agent}:</span>
                  <span
                    className={
                      lg.level === 'ok'
                        ? 'text-emerald-300'
                        : lg.level === 'warn'
                          ? 'text-amber-300'
                          : lg.level === 'err'
                            ? 'text-red-400'
                            : 'text-slate-300'
                    }
                  >
                    {lg.text}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SOURCE SELECTION & ONE-CLICK LAUNCH */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Tabs */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-200 px-5 pt-3 bg-slate-50/70 gap-3">
            <div className="flex gap-1">
              <button
                onClick={() => setSourceTab('ideas')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition inline-flex items-center gap-1.5 ${
                  sourceTab === 'ideas'
                    ? 'border-amber-500 text-slate-900 bg-white rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <TrendingUp className="w-4 h-4 text-amber-500" />
                Kho Ý Tưởng Viral ({hub?.rankedTopics.length || 0})
              </button>
              <button
                onClick={() => setSourceTab('episodes')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition inline-flex items-center gap-1.5 ${
                  sourceTab === 'episodes'
                    ? 'border-amber-500 text-slate-900 bg-white rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <BookOpen className="w-4 h-4 text-blue-500" />
                Kịch Bản Có Sẵn ({hub?.episodes.length || 0})
              </button>
              <button
                onClick={() => setSourceTab('custom')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition inline-flex items-center gap-1.5 ${
                  sourceTab === 'custom'
                    ? 'border-amber-500 text-slate-900 bg-white rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-4 h-4 text-purple-500" />
                Nhập Chủ Đề Mới
              </button>
            </div>

            {hub?.latestRunDate && (
              <span className="text-[11px] font-mono text-slate-500 pb-2">
                Topic Run mới nhất: {hub.latestRunDate} · Đạt chuẩn: {hub.statisticalSummary?.qualified_count}/{hub.statisticalSummary?.total_scanned}
              </span>
            )}
          </div>

          <div className="p-5">
            {/* TAB 1: Ranked Viral Ideas from defense-viral-topic-scout */}
            {sourceTab === 'ideas' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {(hub?.rankedTopics || []).map((idea) => {
                  const selected = selectedIdeaId === idea.idea_id;
                  return (
                    <div
                      key={idea.idea_id}
                      onClick={() => setSelectedIdeaId(idea.idea_id)}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                        selected
                          ? 'border-amber-500 bg-amber-50/50 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-400 font-mono text-[11px] font-bold">
                            #{idea.rank} · {idea.idea_id}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            {idea.tier}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-lg font-black text-slate-900 font-mono leading-none">
                            {idea.composite_score}
                          </div>
                          <div className="text-[10px] text-slate-400 font-semibold">ĐIỂM TỔNG</div>
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 mt-2 leading-snug">
                        {idea.recommended_title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                        {idea.hook_paradox}
                      </p>

                      {/* Sub-scores */}
                      <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-mono">
                        <div className="bg-slate-50 rounded px-2 py-1">
                          Viral: <strong className="text-amber-700">{idea.scores.viral_outlier_score}</strong>
                        </div>
                        <div className="bg-slate-50 rounded px-2 py-1">
                          Search: <strong className="text-blue-700">{idea.scores.search_demand_score}</strong>
                        </div>
                        <div className="bg-slate-50 rounded px-2 py-1">
                          RPM Safe: <strong className="text-emerald-700">{idea.scores.rpm_monetization_safety}</strong>
                        </div>
                      </div>

                      {idea.thumbnail_concept && (
                        <div className="mt-2 text-[11px] text-slate-500 truncate" title={idea.thumbnail_concept}>
                          🖼 <strong>Ảnh bìa:</strong> {idea.thumbnail_concept}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: Existing Validated Episodes (ep01-aircraft-carrier-economics!) */}
            {sourceTab === 'episodes' && (
              <div className="space-y-3">
                {(hub?.episodes || []).map((ep) => {
                  const selected = selectedEpisodeSlug === ep.slug;
                  return (
                    <div
                      key={ep.slug}
                      onClick={() => setSelectedEpisodeSlug(ep.slug)}
                      className={`p-4 rounded-xl border-2 cursor-pointer flex flex-wrap items-center justify-between gap-4 transition ${
                        selected
                          ? 'border-amber-500 bg-amber-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                            {ep.slug}
                          </span>
                          <span className="text-xs font-semibold text-emerald-700">
                            03_script.json đã sẵn sàng ✓
                          </span>
                        </div>
                        <div className="text-base font-bold text-slate-900 mt-1.5">{ep.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5 font-mono">
                          {ep.chapterCount} chương · {ep.sceneCount} cảnh · {ep.wordCount.toLocaleString('en-US')} từ (~{ep.estMinutes} phút @ 155 WPM)
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-700">
                        {selected ? '✓ Đang chọn' : 'Chọn tập này'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 3: Custom Topic */}
            {sourceTab === 'custom' && (
              <div className="space-y-3 max-w-2xl">
                <label className="block text-xs font-bold uppercase text-slate-600">
                  Nhập chủ đề vũ khí / kinh tế quốc phòng bạn muốn 5 AI tự làm từ đầu
                </label>
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="VD: Why the B-21 Raider Stealth Bomber Costs $700 Million Each"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <p className="text-xs text-slate-500">
                  Mẹo: Nếu đã nhập Gemini/OpenAI/Claude API Key ở mục <strong>Cài đặt AI Key</strong>, AI 1 & AI 2 sẽ tự viết kịch bản đầy đủ chuẩn <code>defense-econ-scriptwriter</code>. Nếu chưa có API key, hệ thống vẫn tự dựng khung chuẩn 7 cảnh để bạn chạy thử Kokoro + Remotion ngay!
                </p>
              </div>
            )}

            {/* Launch Controls Bar */}
            <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Giọng Kokoro-82M
                  </label>
                  <select
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} — {v.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Phạm vi tạo giọng & render
                  </label>
                  <select
                    value={voiceScope}
                    onChange={(e) => setVoiceScope(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="p0">Nhanh: Phần mở đầu P0 (~30–60s)</option>
                    <option value="first-5">Trung bình: 5 cảnh đầu (~2 phút)</option>
                    <option value="all">Toàn bộ 100% tập (Đủ 20–30 phút)</option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 mt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRenderMp4}
                    onChange={(e) => setAutoRenderMp4(e.target.checked)}
                    className="w-4 h-4 accent-amber-500"
                  />
                  Tự động xuất MP4 1080p ở bước cuối
                </label>
              </div>

              <div className="flex items-center gap-2.5">
                {settings?.hasApiKey && sourceTab === 'custom' && (
                  <button
                    onClick={() => handleLaunchPipeline('scan-and-produce')}
                    disabled={starting || isRunning}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    AI Tự Quét Viral + Tạo Video
                  </button>
                )}

                <button
                  onClick={() => handleLaunchPipeline()}
                  disabled={starting || isRunning}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-extrabold shadow-md disabled:opacity-50 transition"
                >
                  {starting || isRunning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Rocket className="w-4 h-4" />
                  )}
                  {isRunning ? 'Các AI Agent đang chạy...' : 'Bấm Tạo — Chạy 5 AI Tuần Tự (A → Z)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Provider Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Settings className="w-5 h-5 text-amber-500" />
                Cài đặt AI Engine & Đường dẫn 2 Skill
              </h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Nhà cung cấp AI viết kịch bản</label>
                <select
                  value={cfgProvider}
                  onChange={(e) => {
                    const p = e.target.value as AiSettings['provider'];
                    setCfgProvider(p);
                    if (p === 'gemini') setCfgModel('gemini-2.5-flash');
                    else if (p === 'openai') setCfgModel('gpt-4o-mini');
                    else if (p === 'anthropic') setCfgModel('claude-3-5-sonnet-latest');
                    else if (p === 'openrouter') setCfgModel('google/gemini-2.5-flash');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="gemini">Google Gemini API (Khuyên dùng · có gói miễn phí)</option>
                  <option value="openai">OpenAI API (GPT-4o / GPT-4.1)</option>
                  <option value="anthropic">Anthropic Claude API</option>
                  <option value="openrouter">OpenRouter API</option>
                  <option value="local">Chế độ cục bộ (Không cần API Key — dùng dữ liệu sẵn)</option>
                </select>
              </div>

              {cfgProvider !== 'local' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">API Key</label>
                    <input
                      type="password"
                      value={cfgApiKey}
                      onChange={(e) => setCfgApiKey(e.target.value)}
                      placeholder="Dán API Key (được lưu cục bộ trong data/settings.json)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Model</label>
                    <input
                      type="text"
                      value={cfgModel}
                      onChange={(e) => setCfgModel(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Thư mục chứa 2 Skill (`defense-econ-yt`)
                </label>
                <input
                  type="text"
                  value={cfgRepo}
                  onChange={(e) => setCfgRepo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingCfg}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold"
                >
                  {savingCfg ? 'Đang lưu...' : 'Lưu cài đặt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
