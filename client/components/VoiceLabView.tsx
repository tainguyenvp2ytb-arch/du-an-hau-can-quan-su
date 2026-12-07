import React, { useState } from 'react';
import { Volume2, Play, Loader2, CheckCircle2, Radio, Sparkles } from 'lucide-react';
import type { KokoroVoice } from '../../shared/types';
import { api } from '../api';

interface Props {
  voices: KokoroVoice[];
  kokoroReady: boolean;
  onStatusRefresh: () => void;
}

export const VoiceLabView: React.FC<Props> = ({ voices, kokoroReady, onStatusRefresh }) => {
  const [sampleText, setSampleText] = useState(
    'Right now, stealth fifth-generation fighters control the modern battlespace long before an enemy radar ever registers their presence.'
  );
  const [speed, setSpeed] = useState(1.0);
  const [loadingVoice, setLoadingVoice] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [audioMap, setAudioMap] = useState<Record<string, { url: string; duration: number; elapsed: number }>>({});
  const [error, setError] = useState<string | null>(null);

  const handleStartDaemon = async () => {
    setStarting(true);
    setError(null);
    try {
      await api.ttsStart();
      onStatusRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  };

  const handleTestVoice = async (voiceId: string) => {
    setLoadingVoice(voiceId);
    setError(null);
    try {
      const res = await api.ttsPreview(voiceId, speed, sampleText);
      setAudioMap((prev) => ({
        ...prev,
        [voiceId]: { url: res.audioUrl, duration: res.duration, elapsed: res.elapsedSec },
      }));
      onStatusRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingVoice(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#f4f6f9] text-slate-900 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <Volume2 className="w-6 h-6 text-amber-600" />
              Kho Giọng Đọc Kokoro-82M (Local GPU/CPU)
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Nguồn: <code className="bg-slate-200/70 px-1.5 py-0.5 rounded text-xs">hexgrad/kokoro</code> · Miễn phí 100%, không giới hạn ký tự, tự động trích xuất mốc thời gian từng từ.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {kokoroReady ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
                Kokoro Engine đang chạy
              </span>
            ) : (
              <button
                onClick={handleStartDaemon}
                disabled={starting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm shadow-sm disabled:opacity-60"
              >
                {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radio className="w-4 h-4" />}
                {starting ? 'Đang nạp model Kokoro...' : 'Khởi động Kokoro Engine'}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <strong>Lỗi Kokoro:</strong> {error}
          </div>
        )}

        {/* Test Script Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Câu mẫu đọc thử (Tiếng Anh tài liệu quân sự)
            </label>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>Tốc độ đọc:</span>
              <input
                type="range"
                min="0.8"
                max="1.25"
                step="0.05"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-24 accent-amber-500"
              />
              <span className="font-mono font-bold w-10">{speed.toFixed(2)}x</span>
            </div>
          </div>
          <textarea
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            rows={2}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Gợi ý kênh phân tích quân sự giống video mẫu: <strong>bm_george</strong> (giọng Anh trầm ấm) hoặc <strong>bm_lewis</strong> / <strong>am_michael</strong>.
          </div>
        </div>

        {/* Voice Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {voices.map((v) => {
            const generated = audioMap[v.id];
            const isLoading = loadingVoice === v.id;
            return (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-400">
                        {v.id}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                        {v.lang === 'b' ? 'Anh - UK' : 'Mỹ - US'}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-900 mt-1.5 text-sm">{v.name}</div>
                  </div>

                  <button
                    onClick={() => handleTestVoice(v.id)}
                    disabled={Boolean(loadingVoice)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 shrink-0"
                  >
                    {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    {isLoading ? 'Đang tạo...' : 'Nghe thử'}
                  </button>
                </div>

                {generated && (
                  <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                    <audio controls src={generated.url} autoPlay className="w-full h-8" />
                    <div className="text-[11px] text-slate-500 mt-1 flex justify-between font-mono">
                      <span>Thời lượng: {generated.duration}s</span>
                      <span>Tốc độ tạo: {generated.elapsed}s</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
