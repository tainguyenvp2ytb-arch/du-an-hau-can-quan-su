import React, { useState } from 'react';
import {
  Search,
  Plus,
  Film,
  FolderOpen,
  Clock,
  ArrowRight,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import type { KokoroVoice, PartProgress, Project, StageCell, StageStatus } from '../../shared/types';
import { api } from '../api';

interface Props {
  projects: Project[];
  voices: KokoroVoice[];
  onOpenStudio: (projectId: string) => void;
  onRefresh: () => Promise<void>;
  onProjectUpdated: (project: Project) => void;
}

const STAGES: { key: keyof Pick<PartProgress, 'packaging' | 'script' | 'voice' | 'footage' | 'edit'>; label: string }[] = [
  { key: 'packaging', label: 'Đóng gói' },
  { key: 'script', label: 'Kịch bản' },
  { key: 'voice', label: 'Giọng' },
  { key: 'footage', label: 'Tư liệu' },
  { key: 'edit', label: 'Dựng' },
];

const STATUS_CYCLE: StageStatus[] = ['pending', 'review', 'returned', 'locked'];

function renderStageCell(cell: StageCell) {
  if (cell.status === 'locked') {
    return {
      bg: 'bg-[#cdebd6] border-[#a5dcb6] text-[#17592d]',
      title: 'Khóa',
      sub: cell.scores.length ? cell.scores.join(' → ') : '≥ 9.5',
    };
  }
  if (cell.status === 'review') {
    return {
      bg: 'bg-[#fef3c7] border-[#fcd34d] text-[#854d0e]',
      title: 'Đang chấm',
      sub: cell.scores.length ? cell.scores.join(' → ') : 'Chờ duyệt',
    };
  }
  if (cell.status === 'returned') {
    return {
      bg: 'bg-[#fde2e1] border-[#f8b4b4] text-[#9b1c1c]',
      title: `Trả lại ×${Math.max(cell.returns, 1)}`,
      sub: cell.scores.length ? cell.scores.join(' → ') : 'Cần sửa',
    };
  }
  return {
    bg: 'bg-[#eef1f5] border-[#dfe5ec] text-slate-400',
    title: '-',
    sub: '',
  };
}

function formatTotalDuration(project: Project): string {
  const sec = Math.round(project.scenes.reduce((s, sc) => s + (sc.durationSec || 0), 0));
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return `${m}p ${String(r).padStart(2, '0')}s`;
}

export const OfficeView: React.FC<Props> = ({
  projects,
  voices,
  onOpenStudio,
  onRefresh,
  onProjectUpdated,
}) => {
  const [query, setQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newVoice, setNewVoice] = useState('bm_george');
  const [creating, setCreating] = useState(false);

  const filtered = projects.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.folderPath.toLowerCase().includes(q)
    );
  });

  const handleCycleStage = async (
    project: Project,
    partId: string,
    stageKey: keyof Pick<PartProgress, 'packaging' | 'script' | 'voice' | 'footage' | 'edit'>
  ) => {
    const updated: Project = {
      ...project,
      parts: project.parts.map((part) => {
        if (part.id !== partId) return part;
        const curr = part[stageKey];
        const nextIdx = (STATUS_CYCLE.indexOf(curr.status) + 1) % STATUS_CYCLE.length;
        const nextStatus = STATUS_CYCLE[nextIdx];
        const nextCell: StageCell = {
          ...curr,
          status: nextStatus,
          returns: nextStatus === 'returned' ? curr.returns + 1 : curr.returns,
          scores:
            nextStatus === 'locked' && curr.scores.length === 0
              ? [9.5]
              : nextStatus === 'returned' && curr.scores.length === 0
                ? [8.6]
                : curr.scores,
        };
        return { ...part, [stageKey]: nextCell };
      }),
    };
    onProjectUpdated(updated);
    await api.saveProject(updated);
  };

  const handleToggleThumb = async (project: Project, thumbId: string) => {
    const updated: Project = {
      ...project,
      thumbnails: project.thumbnails.map((t) => {
        if (t.id !== thumbId) return t;
        const isLocked = t.status === 'locked';
        return {
          ...t,
          status: isLocked ? 'returned' : 'locked',
          returns: isLocked ? Math.max(t.returns, 1) : t.returns,
          score: isLocked ? 9.2 : 9.6,
        };
      }),
    };
    onProjectUpdated(updated);
    await api.saveProject(updated);
  };

  const handleAddPart = async (project: Project) => {
    const nextNum = project.parts.length;
    const id = `P${nextNum}`;
    const updated: Project = {
      ...project,
      parts: [
        ...project.parts,
        {
          id,
          label: `${id} · Phần mới`,
          packaging: { status: 'pending', returns: 0, scores: [] },
          script: { status: 'pending', returns: 0, scores: [] },
          voice: { status: 'pending', returns: 0, scores: [] },
          footage: { status: 'pending', returns: 0, scores: [] },
          edit: { status: 'pending', returns: 0, scores: [] },
        },
      ],
    };
    onProjectUpdated(updated);
    await api.saveProject(updated);
  };

  const handleAddThumb = async (project: Project) => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nextLabel = letters[project.thumbnails.length % letters.length];
    const updated: Project = {
      ...project,
      thumbnails: [
        ...project.thumbnails,
        {
          id: `t-${Date.now()}`,
          label: nextLabel,
          status: 'review',
          returns: 0,
          score: 9.1,
          concept: `Phương án ${nextLabel}`,
        },
      ],
    };
    onProjectUpdated(updated);
    await api.saveProject(updated);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const res = await api.createProject({
        title: newTitle.trim(),
        summary: newSummary.trim(),
        defaultVoice: newVoice,
      });
      setShowCreate(false);
      setNewTitle('');
      setNewSummary('');
      await onRefresh();
      onOpenStudio(res.project.id);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (project: Project) => {
    if (!window.confirm(`Xóa dự án "${project.code} · ${project.title}"?`)) return;
    await api.deleteProject(project.id);
    await onRefresh();
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#f2f4f7] text-slate-900">
      <div className="max-w-[1220px] mx-auto px-7 py-6">
        {/* Top Search & Create Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="relative flex-1 min-w-[260px] max-w-2xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm video, mã dự án, chủ đề vũ khí, báo cáo..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            Tạo video quân sự mới
          </button>
        </div>

        {/* Section Title */}
        <div className="mb-5">
          <h1 className="text-[28px] font-extrabold text-slate-900 tracking-tight">Tiến độ video</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Phần × khâu · <span className="text-emerald-700 font-semibold">xanh = khóa</span> ·{' '}
            <span className="text-amber-700 font-semibold">vàng = đang chấm</span> ·{' '}
            <span className="text-red-700 font-semibold">đỏ = trả lại (số lần)</span> · bấm vào từng ô để đổi trạng thái duyệt.
          </p>
        </div>

        {/* Project Cards */}
        <div className="space-y-6">
          {filtered.map((project) => {
            const audioDone = project.scenes.filter((s) => Boolean(s.audioUrl)).length;
            return (
              <div
                key={project.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900">
                        {project.code} · {project.title}
                      </h2>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        Kokoro: {project.defaultVoice}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
                      {project.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenStudio(project.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm transition"
                    >
                      <Film className="w-4 h-4" />
                      Mở Xưởng Dựng
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteProject(project)}
                      title="Xóa dự án"
                      className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Table (Phần × Khâu) */}
                <div className="overflow-x-auto mt-4">
                  <table className="w-full border-separate border-spacing-x-2 border-spacing-y-1.5 text-left">
                    <thead>
                      <tr className="text-[12px] font-semibold text-slate-500">
                        <th className="py-1.5 px-2 w-[190px]">Phần</th>
                        {STAGES.map((st) => (
                          <th key={st.key} className="py-1.5 px-2 text-center">
                            {st.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {project.parts.map((part) => (
                        <tr key={part.id}>
                          <td className="py-1.5 px-2 font-semibold text-sm text-slate-800 whitespace-nowrap">
                            {part.label}
                          </td>
                          {STAGES.map((st) => {
                            const cell = part[st.key];
                            const style = renderStageCell(cell);
                            return (
                              <td key={st.key} className="p-0">
                                <button
                                  onClick={() => handleCycleStage(project, part.id, st.key)}
                                  title="Bấm để chuyển trạng thái: Chưa làm → Đang chấm → Trả lại → Khóa"
                                  className={`w-full min-h-[44px] px-2.5 py-1.5 rounded-lg border text-center transition hover:brightness-95 ${style.bg}`}
                                >
                                  <div className="text-xs font-bold leading-tight">{style.title}</div>
                                  {style.sub && (
                                    <div className="text-[11px] opacity-80 font-mono mt-0.5 leading-tight">
                                      {style.sub}
                                    </div>
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-2 px-2">
                  <button
                    onClick={() => handleAddPart(project)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm phần (P{project.parts.length})
                  </button>
                </div>

                {/* A/B Thumbnails Row */}
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      ẢNH BÌA A/B (≥ 9,5)
                    </div>
                    <button
                      onClick={() => handleAddThumb(project)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Thêm phương án
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {project.thumbnails.map((tb) => {
                      const locked = tb.status === 'locked';
                      return (
                        <button
                          key={tb.id}
                          onClick={() => handleToggleThumb(project, tb.id)}
                          title={`${tb.concept || ''} — Bấm để khóa/trả lại`}
                          className="text-left group"
                        >
                          <div className="text-[11px] font-bold text-slate-600 mb-1 px-0.5">{tb.label}</div>
                          <div
                            className={`px-3 py-1.5 rounded-lg border text-xs min-w-[78px] transition group-hover:brightness-95 ${
                              locked
                                ? 'bg-[#cdebd6] border-[#a5dcb6] text-[#17592d]'
                                : 'bg-[#fde2e1] border-[#f8b4b4] text-[#9b1c1c]'
                            }`}
                          >
                            <div className="font-bold leading-tight">
                              {locked ? 'Khóa' : `Trả lại ×${Math.max(tb.returns, 1)}`}
                            </div>
                            <div className="font-mono text-[11px] mt-0.5">{tb.score}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Info */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-4 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                      Thư mục: {project.folderPath}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {project.scenes.length} cảnh · {formatTotalDuration(project)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      Giọng Kokoro: {audioDone}/{project.scenes.length} cảnh
                    </span>
                  </div>
                  {project.exports && project.exports.length > 0 && (
                    <a
                      href={project.exports[0].url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-700 font-semibold hover:underline"
                    >
                      MP4 mới nhất: {project.exports[0].filename} ({project.exports[0].sizeMb} MB)
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Tạo dự án video quân sự mới</h3>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Tên video / Chủ đề vũ khí
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="VD: B-21 Raider vs B-2 Spirit: Inside America's New Stealth Bomber"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Tóm tắt góc phân tích (Ghi chú nội bộ)
                </label>
                <textarea
                  rows={3}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="VD: Tập trung vào chi phí vận hành, cấu trúc cánh bay tàng hình và khả năng xuyên thủng lưới phòng không A2/AD..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                  Giọng đọc Kokoro mặc định
                </label>
                <select
                  value={newVoice}
                  onChange={(e) => setNewVoice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id} — {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold disabled:opacity-60"
                >
                  {creating ? 'Đang tạo...' : 'Tạo & Mở Xưởng Dựng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
