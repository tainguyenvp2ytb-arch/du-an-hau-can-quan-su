---
name: defense-econ-scriptwriter
description: >-
  Use this skill when the user wants to research, outline, and write a 20–30 minute
  English YouTube documentary script for a US-market Defense Economics & Military
  Logistics channel, outputting both a human-readable script (.md) and structured
  automation files (script.json + tts_manifest.json) ready for TTS and programmatic
  Remotion video rendering.
---

# Defense Economics YouTube Scriptwriter (A–Z Automation Skill)

Produce authoritative, 20–30 minute (~3,400–4,300 words @ 155 WPM) English documentary scripts tailored for the US Defense Economics & Military Logistics niche, designed to feed directly into an automated **TTS + Remotion code-video** pipeline.

## Workflow (Mandatory 2-Step Gate)

### Step 1: Primary-Source Research & 25-Minute Outline (Await Approval)
1. Consult [Primary Sources Guide](./references/primary_sources.md) and search for verified figures from authoritative sources (**CRS, GAO, CBO, DoD Comptroller, RAND, CSIS, USNI, SIPRI**). Never fabricate statistics, unit costs, or report numbers.
2. Create the episode directory: `episodes/<episode-slug>/`.
3. Write `episodes/<episode-slug>/01_research_and_outline.md` containing:
   - 2 high-CTR US-market English titles + dark-mode blueprint thumbnail concept.
   - A **Verified Fact Sheet** table mapping every statistic to its primary source and target Remotion component.
   - A **6-Chapter Minute-by-Minute Outline** (~23–27 minutes total):
     - `00 // COLD OPEN` (Paradox hook — never open with graphic violence)
     - `01 // THE STICKER PRICE / SCALE` (Quantify the full system)
     - `02 // THE OPERATING MECHANICS` (Logistics, daily burn, real-world friction)
     - `03 // STRUCTURAL BOTTLENECKS` (Industrial base, monopolies, procurement traps)
     - `04 // HIDDEN LIFECYCLE / MULTIPLIERS` (O&S iceberg, force-generation math, historical case study)
     - `05 // THE PLOT TWIST & COST-EXCHANGE RATIO` (Why the math makes sense — and where asymmetric economics breaks it)
     - `06 // STRATEGIC TAKEAWAY` (Close the cold-open loop + bridge to next episode)
4. **STOP and ask the user to approve or adjust `01_research_and_outline.md` before proceeding to Step 2.**

### Step 2: Single-Source-of-Truth `03_script.json` & Automated Compilation
1. Before drafting, load:
   - [Voice & Style Guide](./references/voice_and_style_guide.md) (Hybrid Wendover pacing + Perun analytical depth, zero AI-slop, advertiser-safe framing).
   - [Remotion Component Catalog](./references/component_catalog.md) (allowed `visual_component` enum, `visual_props` schemas, and `sub_beats` synchronization rules).
   - [Sample Scene](./examples/ep01_sample_scene.json) for exact JSON structure.
2. Author `episodes/<episode-slug>/03_script.json` with 18–24 scenes (~160–220 words per scene) totaling **3,400–4,300 spoken words** (~22–28 minutes @ 155 WPM).
3. Ensure every `sub_beats[].trigger_phrase` is an **exact verbatim substring** of that scene's `narration_text` so downstream Whisper forced-alignment triggers Remotion animations deterministically.
4. Run the validation and compilation script:
   ```powershell
   python .agents/skills/defense-econ-scriptwriter/scripts/compile_and_validate.py "episodes/<episode-slug>/03_script.json"
   ```
5. **Validation Gate:** Fix every `[FAIL]` error and `[WARN]` warning (length gate, banned AI-slop phrases, unregistered component names, missing `trigger_phrase` substring matches) and re-run until the script outputs `STATUS: PASS` with **0 warnings and 0 errors**.

## Final Deliverables Per Episode
- `01_research_and_outline.md` — Verified fact sheet & approved blueprint
- `03_script.json` — Single source of truth for Remotion video coding
- `02_full_script.md` — Auto-compiled human review script with `MM:SS` timestamps
- `04_tts_manifest.json` — Auto-compiled clean narration chunks ready for ElevenLabs / Kokoro TTS
