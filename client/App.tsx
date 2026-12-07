import React, { useEffect, useState } from 'react';
import { LayoutDashboard, Clapperboard, Volume2, Shield, CheckCircle2, Radio, Cpu } from 'lucide-react';
import type { KokoroVoice, Project } from '../shared/types';
import { api } from './api';
import { OfficeView } from './components/OfficeView';
import { StudioView } from './components/StudioView';
import { VoiceLabView } from './components/VoiceLabView';
import { PipelineView } from './components/PipelineView';

type ActiveTab = 'pipeline' | 'office' | 'studio' | 'voices';

export const App: React.FC = () => {
  const pathName = window.location.pathname;
  const initialTab: ActiveTab = pathName.includes('studio')
    ? 'studio'
    : pathName.includes('van-phong')
      ? 'office'
      : pathName.includes('voices')
        ? 'voices'
        : 'pipeline';

  const [tab, setTab] = useState<ActiveTab>(initialTab);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [voices, setVoices] = useState<KokoroVoice[]>([]);
  const [kokoroReady, setKokoroReady] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [projRes, voiceRes, healthRes] = await Promise.all([
        api.listProjects(),
        api.ttsVoices(),
        api.health(),
      ]);
      setProjects(projRes.projects);
      if (projRes.projects.length > 0 && !activeProjectId) {
        setActiveProjectId(projRes.projects[0].id);
      }
      setVoices(voiceRes.voices || []);
      setKokoroReady(Boolean(healthRes.kokoroReady));
    } catch (err) {
      console.error('Failed to load initial data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const refreshHealth = () => {
    api.health().then((h) => setKokoroReady(Boolean(h.kokoroReady))).catch(() => {});
  };

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  const handleOpenStudio = async (id: string) => {
    await loadAll();
    setActiveProjectId(id);
    setTab('studio');
    window.history.replaceState(null, '', '/studio');
  };

  const handleSwitchTab = (next: ActiveTab) => {
    setTab(next);
    if (next === 'office') window.history.replaceState(null, '', '/van-phong.html');
    else if (next === 'studio') window.history.replaceState(null, '', '/studio');
    else if (next === 'pipeline') window.history.replaceState(null, '', '/pipeline');
    else if (next === 'voices') window.history.replaceState(null, '', '/voices');
  };

  const handleProjectUpdated = (updated: Project) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0b0e14]">
      {/* Dark Left Sidebar */}
      <nav className="w-[225px] bg-[#0e121b] border-r border-slate-800/90 flex flex-col justify-between shrink-0">
        <div>
          <div className="px-4 py-4 border-b border-slate-800/80 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-white tracking-wide">DEFENSE AI FACTORY</div>
              <div className="text-[10px] text-slate-400 font-mono">Unified Studio A–Z</div>
            </div>
          </div>

          <div className="p-2.5 space-y-1">
            <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Trung tâm điều hành
            </div>

            <button
              onClick={() => handleSwitchTab('pipeline')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                tab === 'pipeline'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4" />
                Tổng AI Agent (A–Z)
              </span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-slate-950">
                AUTO
              </span>
            </button>

            <button
              onClick={() => handleSwitchTab('office')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                tab === 'office'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                Tiến độ video
              </span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950">
                {projects.length}
              </span>
            </button>

            <button
              onClick={() => handleSwitchTab('studio')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                tab === 'studio'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <Clapperboard className="w-4 h-4" />
              Xưởng Dựng Video
            </button>

            <button
              onClick={() => handleSwitchTab('voices')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                tab === 'voices'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              Kho giọng Kokoro
            </button>
          </div>
        </div>

        {/* Bottom Engine Status */}
        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <div className="rounded-xl bg-[#141a27] border border-slate-800 p-2.5 text-[11px] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">2 Skill Defense</span>
              <span className="text-emerald-400 font-bold text-[10px]">Đã nối ✓</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">Kokoro-82M TTS</span>
              {kokoroReady ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" /> Bật
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400 font-bold text-[10px]">
                  <Radio className="w-3 h-3" /> Chờ
                </span>
              )}
            </div>
          </div>
          <div className="text-[10px] text-slate-500 text-center font-mono">localhost:8765</div>
        </div>
      </nav>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          Đang tải hệ thống Xưởng Video Quân Sự AI...
        </div>
      ) : tab === 'pipeline' ? (
        <PipelineView
          voices={voices}
          onOpenStudio={handleOpenStudio}
          onOpenOffice={() => handleSwitchTab('office')}
          onProjectsChanged={loadAll}
        />
      ) : tab === 'office' ? (
        <OfficeView
          projects={projects}
          voices={voices}
          onOpenStudio={handleOpenStudio}
          onRefresh={loadAll}
          onProjectUpdated={handleProjectUpdated}
        />
      ) : tab === 'voices' ? (
        <VoiceLabView voices={voices} kokoroReady={kokoroReady} onStatusRefresh={refreshHealth} />
      ) : activeProject ? (
        <StudioView
          project={activeProject}
          projects={projects}
          voices={voices}
          onSelectProject={(id) => setActiveProjectId(id)}
          onProjectSaved={handleProjectUpdated}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          Chưa có dự án nào. Hãy chạy Tổng AI Agent hoặc tạo dự án ở mục Tiến độ video.
        </div>
      )}
    </div>
  );
};
