#!/usr/bin/env python3
"""
Kokoro-82M TTS Service for Military Video Studio.
Uses the official hexgrad/kokoro package (https://github.com/hexgrad/kokoro).
Supports both CLI single-shot mode and persistent HTTP daemon mode (keeps model warm).
"""

import argparse
import json
import os
import re
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
import soundfile as sf

SAMPLE_RATE = 24000

AVAILABLE_VOICES = [
    {"id": "bm_george", "name": "George (Anh - Nam, Tài liệu trầm ấm)", "lang": "b", "gender": "male"},
    {"id": "bm_lewis", "name": "Lewis (Anh - Nam, Đanh thép)", "lang": "b", "gender": "male"},
    {"id": "bm_daniel", "name": "Daniel (Anh - Nam, Tin tức BBC)", "lang": "b", "gender": "male"},
    {"id": "bm_fable", "name": "Fable (Anh - Nam, Kể chuyện)", "lang": "b", "gender": "male"},
    {"id": "am_michael", "name": "Michael (Mỹ - Nam, Phân tích quân sự)", "lang": "a", "gender": "male"},
    {"id": "am_adam", "name": "Adam (Mỹ - Nam, Sâu lắng)", "lang": "a", "gender": "male"},
    {"id": "am_fenrir", "name": "Fenrir (Mỹ - Nam, Mạnh mẽ)", "lang": "a", "gender": "male"},
    {"id": "am_onyx", "name": "Onyx (Mỹ - Nam, Trầm dày)", "lang": "a", "gender": "male"},
    {"id": "am_eric", "name": "Eric (Mỹ - Nam, Rõ ràng)", "lang": "a", "gender": "male"},
    {"id": "am_liam", "name": "Liam (Mỹ - Nam, Trẻ trung)", "lang": "a", "gender": "male"},
    {"id": "bf_emma", "name": "Emma (Anh - Nữ, Chuyên nghiệp)", "lang": "b", "gender": "female"},
    {"id": "af_heart", "name": "Heart (Mỹ - Nữ, Tự nhiên)", "lang": "a", "gender": "female"},
    {"id": "af_bella", "name": "Bella (Mỹ - Nữ, Sắc nét)", "lang": "a", "gender": "female"},
]

_pipelines: Dict[str, object] = {}
_pipeline_lock = threading.Lock()


def get_pipeline(lang_code: str):
    """Lazily initialize and cache KPipeline per language code."""
    with _pipeline_lock:
        if lang_code not in _pipelines:
            from kokoro import KPipeline
            print(f"[Kokoro] Loading KPipeline(lang_code='{lang_code}')...", flush=True)
            _pipelines[lang_code] = KPipeline(lang_code=lang_code, repo_id="hexgrad/Kokoro-82M")
        return _pipelines[lang_code]


def _proportional_word_timings(text: str, start_offset: float, duration: float) -> List[Dict]:
    """Fallback proportional word timing estimator based on spoken weight."""
    raw_words = [w for w in re.split(r"\s+", text.strip()) if w]
    if not raw_words or duration <= 0:
        return []

    def weight(w: str) -> float:
        clean = re.sub(r"[^A-Za-z0-9]", "", w)
        base = max(len(clean), 1)
        if w.endswith((".", "!", "?")):
            base += 3.5
        elif w.endswith((",", ";", ":")):
            base += 1.8
        return float(base)

    weights = [weight(w) for w in raw_words]
    total_w = sum(weights) or 1.0
    cursor = start_offset
    timings = []
    for w, wt in zip(raw_words, weights):
        dur = (wt / total_w) * duration
        timings.append({
            "word": w,
            "start": round(cursor, 3),
            "end": round(cursor + dur, 3),
        })
        cursor += dur
    return timings


def _extract_tokens_timings(result, text_chunk: str, start_offset: float, chunk_duration: float) -> List[Dict]:
    """Extract word timestamps from Kokoro result.tokens if available; fallback otherwise."""
    tokens = getattr(result, "tokens", None)
    if tokens:
        words = []
        for tok in tokens:
            t_text = getattr(tok, "text", None)
            s_ts = getattr(tok, "start_ts", None)
            e_ts = getattr(tok, "end_ts", None)
            if t_text and t_text.strip() and s_ts is not None and e_ts is not None:
                clean = t_text.strip()
                if words and re.match(r"^[.,!?;:'\")\]]+$", clean):
                    words[-1]["word"] += clean
                    words[-1]["end"] = round(start_offset + float(e_ts), 3)
                else:
                    words.append({
                        "word": clean,
                        "start": round(start_offset + float(s_ts), 3),
                        "end": round(start_offset + float(e_ts), 3),
                    })
        if words:
            return words
    return _proportional_word_timings(text_chunk, start_offset, chunk_duration)


def synthesize(
    text: str,
    voice: str = "bm_george",
    speed: float = 1.0,
    out_wav: str = "",
    out_meta: str = "",
) -> Dict:
    """Synthesize speech using Kokoro-82M and return duration + word timestamps."""
    text = (text or "").strip()
    if not text:
        raise ValueError("Text cannot be empty")

    lang_code = voice[0].lower() if voice and voice[0].lower() in ("a", "b", "j", "z", "e", "f", "h", "i", "p") else "a"
    pipeline = get_pipeline(lang_code)

    t0 = time.time()
    audio_segments: List[np.ndarray] = []
    all_words: List[Dict] = []
    pause_samples = int(0.14 * SAMPLE_RATE)
    pause_arr = np.zeros(pause_samples, dtype=np.float32)

    current_time = 0.0
    generator = pipeline(text, voice=voice, speed=float(speed), split_pattern=r"\n+")

    for idx, result in enumerate(generator):
        # Support both Result object (kokoro>=0.9) and 3-tuple (gs, ps, audio)
        if hasattr(result, "audio"):
            gs = result.graphemes or ""
            audio = result.audio
        else:
            gs, _ps, audio = result

        if audio is None:
            continue

        if hasattr(audio, "detach"):
            audio_np = audio.detach().cpu().numpy().astype(np.float32)
        else:
            audio_np = np.asarray(audio, dtype=np.float32)

        if audio_np.size == 0:
            continue

        if idx > 0 and audio_segments:
            audio_segments.append(pause_arr)
            current_time += pause_samples / SAMPLE_RATE

        chunk_dur = float(len(audio_np)) / SAMPLE_RATE
        words = _extract_tokens_timings(result, gs or text, current_time, chunk_dur)
        all_words.extend(words)
        audio_segments.append(audio_np)
        current_time += chunk_dur

    if not audio_segments:
        raise RuntimeError("Kokoro produced no audio output.")

    full_audio = np.concatenate(audio_segments, axis=0)
    # Normalize peak slightly to avoid clipping while keeping punchy broadcast loudness
    peak = float(np.max(np.abs(full_audio)))
    if peak > 0.001:
        full_audio = (full_audio / peak) * 0.92

    duration = round(float(len(full_audio)) / SAMPLE_RATE, 3)

    if out_wav:
        Path(out_wav).parent.mkdir(parents=True, exist_ok=True)
        sf.write(out_wav, full_audio, SAMPLE_RATE, subtype="PCM_16")

    meta = {
        "voice": voice,
        "speed": float(speed),
        "sampleRate": SAMPLE_RATE,
        "duration": duration,
        "elapsedSec": round(time.time() - t0, 2),
        "outWav": out_wav,
        "words": all_words,
    }

    if out_meta:
        Path(out_meta).parent.mkdir(parents=True, exist_ok=True)
        Path(out_meta).write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

    return meta


class KokoroHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        print(f"[Kokoro HTTP] {args[0]}", flush=True)

    def _send_json(self, code: int, payload: Dict):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {"ok": True, "engine": "hexgrad/kokoro", "loadedLangs": list(_pipelines.keys())})
        elif self.path == "/voices":
            self._send_json(200, {"voices": AVAILABLE_VOICES})
        else:
            self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/synthesize":
            self._send_json(404, {"error": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            meta = synthesize(
                text=body.get("text", ""),
                voice=body.get("voice", "bm_george"),
                speed=float(body.get("speed", 1.0)),
                out_wav=body.get("outWav", ""),
                out_meta=body.get("outMeta", ""),
            )
            self._send_json(200, {"ok": True, **meta})
        except Exception as e:
            print(f"[Kokoro ERROR] {e}", file=sys.stderr, flush=True)
            self._send_json(500, {"ok": False, "error": str(e)})


def main():
    parser = argparse.ArgumentParser(description="Kokoro-82M TTS Service")
    parser.add_argument("--serve", action="store_true", help="Run persistent HTTP server")
    parser.add_argument("--port", type=int, default=8766, help="HTTP server port")
    parser.add_argument("--preload", type=str, default="b", help="Preload lang code(s), e.g. 'b,a'")
    parser.add_argument("--text", type=str, default="", help="Text to synthesize")
    parser.add_argument("--voice", type=str, default="bm_george", help="Voice ID")
    parser.add_argument("--speed", type=float, default=1.0, help="Speech speed")
    parser.add_argument("--out", type=str, default="", help="Output WAV path")
    parser.add_argument("--meta", type=str, default="", help="Output JSON metadata path")
    args = parser.parse_args()

    if args.serve:
        for lc in [c.strip() for c in args.preload.split(",") if c.strip()]:
            try:
                get_pipeline(lc)
            except Exception as e:
                print(f"[Kokoro] Preload warning ({lc}): {e}", flush=True)
        server = ThreadingHTTPServer(("127.0.0.1", args.port), KokoroHandler)
        print(f"[Kokoro] Listening on http://127.0.0.1:{args.port}", flush=True)
        server.serve_forever()
    else:
        meta = synthesize(
            text=args.text,
            voice=args.voice,
            speed=args.speed,
            out_wav=args.out,
            out_meta=args.meta,
        )
        print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    main()
