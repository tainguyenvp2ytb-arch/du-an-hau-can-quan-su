---
name: defense-viral-topic-scout
description: >-
  Use this skill when the user wants to discover, validate, and statistically rank
  viral, high-search-volume, high-interest YouTube video ideas for the US-market
  Defense Economics & Military Logistics channel (20–30 min programmatic videos),
  producing structured statistical reports and a direct handoff JSON for the
  `defense-econ-scriptwriter` skill.
---

# Defense Economics Viral Topic Scout (Agent + Automation Skill)

Discover ONLY **proven viral, high-search-volume, high-interest** video ideas for the US Defense Economics & Military Logistics market, score them with real statistical signals, filter out weak/short-lived/demonetizable ideas, and export a direct handoff package for `defense-econ-scriptwriter`.

## Hard Qualification Gates (Never Compromise)
Every candidate topic MUST pass ALL 4 gates before entering the final ranked shortlist:
1. **Proven Viral / Outlier Demand (`viral_outlier_score >= 65`):** Backed by real YouTube outlier videos (high views relative to channel baseline or 300k–5M+ proven views in adjacent US defense/logistics channels) OR explosive cross-platform discussion.
2. **High Active Search & Interest (`search_demand_score >= 65`):** Active US search queries, high-frequency congressional/Pentagon/news catalysts, or intense debate on US defense forums (`r/CredibleDefense`, `r/WarCollege`, USNI, Defense News).
3. **Green-Dollar RPM Safety (`rpm_monetization_safety >= 75`):** 100% advertiser-friendly (economics, budgets, logistics, engineering, industrial base) — ZERO gore, graphic combat, or demonetization traps.
4. **20–30 Min Code-Video Fit:** Rich enough primary-source data (GAO, CRS, CBO, DoD, RAND, CSIS) to sustain 3,400–4,300 words and map cleanly onto the 9 Remotion components.

## Step-by-Step Execution Procedure

### Step 1: Multi-Signal Market Scanning (Live Web Research)
Consult [Benchmark Channels & Signal Matrix](./references/benchmark_channels_and_signals.md) and run parallel searches across 4 live signal channels:
1. **YouTube Breakout & Outlier Scan:** Search top-performing recent and evergreen outlier videos from benchmark US defense/logistics channels (`Perun`, `Wendover Productions`, `Real Engineering`, `Task & Purpose`, `Sandboxx`, `The Operations Room`, `PolyMatter`, `Covert Cabal`, `HypOps`). Record real video titles, view counts, and hooks.
2. **US Search Demand & Controversy Scan:** Identify the highest-searched defense cost/logistics questions Americans are typing into YouTube/Google right now (cost breakdowns, "why can't the US build...", "$X vs $Y" asymmetric cost traps, budget crises).
3. **Fresh Primary-Source Catalysts (GAO / CRS / CBO / DoD):** Find recent headline-making audits, shipbuilding/munitions bottlenecks, or weapon cost explosions that give a timely hook to an evergreen structural topic.
4. **Deduplication:** Check existing folders in `episodes/` so already-produced topics are never pitched again.

### Step 2: Build Raw Statistical Evidence File
Create directory `research/topic_runs/<YYYY-MM-DD>/` and write `01_viral_ideas_raw.json` following [Idea Schema & Scoring Formula](./references/scoring_methodology.md) with 6–10 high-conviction candidate topics, each containing:
- Real cited `youtube_outliers[]` (channel, title, approx_views, why_it_worked)
- Real `search_demand_signals[]` (high-intent US search queries + active news/forum catalysts)
- Objective sub-scores (`0–100`) justified by concrete evidence (`score_rationale`)
- Direct scriptwriter packaging (`recommended_title`, `alt_titles`, `thumbnail_concept`, `hook_paradox`, `primary_sources_to_pull`, `recommended_remotion_components`)

### Step 3: Run Deterministic Statistical Scoring & Ranking Engine
Execute the bundled Python scorer:
```powershell
python .agents/skills/defense-viral-topic-scout/scripts/score_and_rank_ideas.py "research/topic_runs/<YYYY-MM-DD>/01_viral_ideas_raw.json"
```
Fix any schema errors or missing evidence fields until exit code is `0` (`STATUS: PASS`).

### Step 4: Present Statistical Dashboard & Handoff to Scriptwriter
The script automatically compiles:
- `02_viral_ideas_report.md` — Ranked statistical dashboard (Composite Score, 6-metric matrix, outlier proof, search keywords, rejected ideas log).
- `03_scriptwriter_handoff.json` — Clean machine-readable payload for `defense-econ-scriptwriter`.

Present the Top 5 ranked ideas to the user with their exact statistical breakdown and ask which `idea_id` they want to send directly to **`defense-econ-scriptwriter`**.
