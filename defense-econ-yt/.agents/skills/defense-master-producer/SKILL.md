---
name: defense-master-producer
description: >-
  Master A-Z autonomous producer skill that chains defense-viral-topic-scout,
  defense-econ-scriptwriter, QA packaging, Kokoro-82M TTS voice & word-timestamp
  sync, and Remotion 9-component MP4 video rendering via the local Defense AI
  Factory dashboard (localhost:8765).
---

# Master AI Producer — Defense Economics YouTube Factory (A → Z)

Orchestrate the complete 5-agent sequential production pipeline from viral topic discovery to finished 1080p MP4 video:

1. **Agent 1 (`defense-viral-topic-scout`)**:
   - Follow `.agents/skills/defense-viral-topic-scout/SKILL.md`.
   - Validate via `python .agents/skills/defense-viral-topic-scout/scripts/score_and_rank_ideas.py <raw_json>` -> outputs `03_scriptwriter_handoff.json`.
2. **Agent 2 (`defense-econ-scriptwriter`)**:
   - Follow `.agents/skills/defense-econ-scriptwriter/SKILL.md` and `references/component_catalog.md` (all 9 Remotion components).
   - Author `episodes/<slug>/03_script.json` and validate via `python .agents/skills/defense-econ-scriptwriter/scripts/compile_and_validate.py <03_script.json>` until `STATUS: PASS`.
3. **Agent 3 (QA & Packaging Board)**:
   - Sync `03_script.json` + A/B Thumbnail candidates directly to the local **Defense AI Factory** dashboard (`http://localhost:8765/van-phong.html`).
4. **Agent 4 (`Kokoro-82M TTS` — `hexgrad/kokoro`)**:
   - Synthesize narration WAVs via `POST http://127.0.0.1:8765/api/pipeline/start` (or `/api/projects/:id/tts-all`) with `bm_george` / `bm_lewis` / `am_michael`, stamping exact word timestamps onto every `sub_beats[].trigger_phrase`.
5. **Agent 5 (Remotion 9-Component Video Producer)**:
   - Render 1080p 30fps H.264 MP4 using the 9 registered `defense-intelligence-dark` components (`KineticHeroCounter`, `TacticalChapterHUD`, `UnitCostBreakdown`, `SankeyMoneyFlow`, `AnimatedDataChart`, `GlobalLogisticsMap`, `SupplyChainGraph`, `ReportQuoteCard`, `CostExchangeScale`).

## One-Click Web Trigger
- Master AI Dashboard: `http://localhost:8765/pipeline`
- Văn phòng tiến độ: `http://localhost:8765/van-phong.html`
- Xưởng Dựng Video: `http://localhost:8765/studio`
