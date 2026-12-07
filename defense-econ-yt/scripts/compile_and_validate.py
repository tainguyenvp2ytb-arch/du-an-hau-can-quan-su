#!/usr/bin/env python3
"""
Defense Economics YouTube Script Validator & Compiler.

Validates a single-source-of-truth `script.json` against quality gates:
1. Valid JSON schema & registered Remotion components.
2. Target length for 20-30 minute YouTube videos (3,100 - 4,700 spoken words @ ~155 WPM).
3. Zero banned AI-slop phrases ("tapestry", "delve", "testament to", etc.).
4. Source citation coverage and sub_beat trigger verification.

Outputs:
- 02_full_script.md      (human-readable production script with timestamps & visual cues)
- 04_tts_manifest.json   (clean per-scene narration payload for ElevenLabs / Kokoro TTS)
"""

import json
import re
import sys
from pathlib import Path

ALLOWED_COMPONENTS = {
    "TacticalChapterHUD",
    "KineticHeroCounter",
    "UnitCostBreakdown",
    "SankeyMoneyFlow",
    "AnimatedDataChart",
    "GlobalLogisticsMap",
    "SupplyChainGraph",
    "ReportQuoteCard",
    "CostExchangeScale",
}

BANNED_SLOP_PHRASES = [
    "in the ever-evolving",
    "ever-evolving landscape",
    "delve into",
    "rich tapestry",
    "tapestry of",
    "testament to",
    "game-changer",
    "game changer",
    "let's unpack",
    "in today's fast-paced",
    "at the end of the day",
    "it's worth noting that",
    "in conclusion,",
    "buckle up",
    "without further ado",
]


def format_mmss(total_seconds: float) -> str:
    secs = int(round(total_seconds))
    return f"{secs // 60:02d}:{secs % 60:02d}"


def count_words(text: str) -> int:
    return len(re.findall(r"\b[\w'-]+\b", text))


def validate_and_compile(json_path: Path) -> int:
    data = json.loads(json_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    warnings: list[str] = []

    wpm = float(data.get("target_wpm", 155))
    chapters = {c["id"]: c for c in data.get("chapters", [])}
    scenes = data.get("scenes", [])

    if not scenes:
        errors.append("No scenes found in script.json.")

    total_words = 0
    total_seconds = 0.0
    md_lines: list[str] = [
        f"# {data.get('title', 'Untitled Episode')}",
        "",
        f"- **Episode ID:** `{data.get('episode_id', '')}`",
        f"- **Alternative Title:** {data.get('alt_title', '')}",
        f"- **Tone:** `{data.get('tone', '')}` | **Visual Theme:** `{data.get('visual_theme', '')}`",
        f"- **Target Pacing:** {int(wpm)} WPM",
        "",
        "---",
        "",
    ]

    tts_chunks = []
    current_chapter_id = None

    for idx, scene in enumerate(scenes, start=1):
        sid = scene.get("scene_id", f"S{idx:02d}")
        comp = scene.get("visual_component", "")
        narration = scene.get("narration_text", "").strip()
        citation = scene.get("source_citation", "").strip()
        sub_beats = scene.get("sub_beats", [])
        cid = scene.get("chapter_id")

        if comp not in ALLOWED_COMPONENTS:
            errors.append(f"[{sid}] Unknown visual_component '{comp}'. Allowed: {sorted(ALLOWED_COMPONENTS)}")

        if not narration:
            errors.append(f"[{sid}] Empty narration_text.")

        if not citation:
            warnings.append(f"[{sid}] Missing source_citation.")

        if not scene.get("visual_props"):
            errors.append(f"[{sid}] Empty visual_props.")

        # Slop phrase detection
        lower_text = narration.lower()
        for phrase in BANNED_SLOP_PHRASES:
            if phrase in lower_text:
                errors.append(f"[{sid}] Banned AI-slop phrase detected: '{phrase}'")

        # Verify sub_beat trigger phrases exist in narration
        for beat in sub_beats:
            trig = beat.get("trigger_phrase", "").strip()
            if trig and trig.lower() not in lower_text:
                warnings.append(f"[{sid}] sub_beat trigger_phrase not found in narration: '{trig}'")

        words = count_words(narration)
        # Add ~1.5s natural pause between scenes, ~2.5s on chapter breaks
        pause_sec = 2.5 if cid != current_chapter_id else 1.2
        scene_dur = (words / wpm) * 60.0 + pause_sec

        start_ts = format_mmss(total_seconds)
        end_ts = format_mmss(total_seconds + scene_dur)

        if cid != current_chapter_id:
            current_chapter_id = cid
            ch = chapters.get(cid, {"code": f"CH {cid}", "title": ""})
            md_lines.extend([
                f"## {ch['code']} — {ch['title']}",
                "",
            ])

        md_lines.extend([
            f"### {sid}: {scene.get('title', '')} (`{start_ts} – {end_ts}` | {words} words)",
            f"- **Visual Component:** `<{comp} />`",
            f"- **SFX:** `{scene.get('sfx_cue', 'none')}` | **Music:** `{scene.get('music_mood', 'none')}`",
            f"- **Source:** {citation}",
        ])
        if sub_beats:
            beat_summary = " | ".join(
                f"\"{b.get('trigger_phrase')}\" -> `{b.get('action')}`" for b in sub_beats
            )
            md_lines.append(f"- **Visual Beats:** {beat_summary}")
        md_lines.extend(["", narration, "", "---", ""])

        tts_chunks.append({
            "scene_id": sid,
            "chapter_id": cid,
            "estimated_start_sec": round(total_seconds, 2),
            "estimated_duration_sec": round(scene_dur, 2),
            "pause_after_ms": int(pause_sec * 1000),
            "word_count": words,
            "text": narration,
        })

        total_words += words
        total_seconds += scene_dur

    est_minutes = total_seconds / 60.0

    # Length gate: 20 - 30 minutes
    if est_minutes < 20.0:
        errors.append(
            f"Script too short: {total_words} words (~{est_minutes:.1f} min @ {int(wpm)} WPM). "
            f"Target is 20–30 minutes (minimum ~3,100 words)."
        )
    elif est_minutes > 31.0:
        warnings.append(
            f"Script slightly long: {total_words} words (~{est_minutes:.1f} min @ {int(wpm)} WPM). "
            f"Target is 20–30 minutes."
        )

    # Insert summary header right after metadata
    summary_block = [
        f"- **Total Scenes:** {len(scenes)} | **Total Words:** {total_words:,} | **Estimated Duration:** {format_mmss(total_seconds)} (~{est_minutes:.1f} min)",
    ]
    md_lines.insert(6, summary_block[0])

    out_dir = json_path.parent
    md_path = out_dir / "02_full_script.md"
    tts_path = out_dir / "04_tts_manifest.json"

    md_path.write_text("\n".join(md_lines), encoding="utf-8")
    tts_path.write_text(
        json.dumps(
            {
                "episode_id": data.get("episode_id"),
                "title": data.get("title"),
                "target_wpm": wpm,
                "total_words": total_words,
                "estimated_total_seconds": round(total_seconds, 2),
                "chunks": tts_chunks,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    print(f"=== VALIDATION REPORT: {json_path.name} ===")
    print(f"Scenes:             {len(scenes)}")
    print(f"Total Words:        {total_words:,}")
    print(f"Estimated Duration: {format_mmss(total_seconds)} ({est_minutes:.1f} min @ {int(wpm)} WPM)")
    print(f"Compiled Markdown:  {md_path}")
    print(f"TTS Manifest:       {tts_path}")

    if warnings:
        print(f"\nWARNINGS ({len(warnings)}):")
        for w in warnings:
            print(f"  [WARN] {w}")

    if errors:
        print(f"\nERRORS ({len(errors)}):")
        for e in errors:
            print(f"  [FAIL] {e}")
        return 1

    print("\nSTATUS: PASS (Ready for TTS & Remotion Pipeline)")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python compile_and_validate.py <path/to/03_script.json>")
        sys.exit(2)
    sys.exit(validate_and_compile(Path(sys.argv[1])))
