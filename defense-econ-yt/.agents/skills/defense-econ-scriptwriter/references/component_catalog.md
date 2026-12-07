# Remotion Visual Component Catalog (`defense-intelligence-dark`)

Visual theme tokens:
- Background: `#0B0F17` (deep navy-charcoal grid)
- Primary / Allied System: `#38BDF8` (Radar Blue)
- Money / Highlight / Focus: `#F59E0B` (Amber)
- Bottleneck / Overrun / Threat: `#EF4444` (Alert Red)
- Efficiency / Savings: `#10B981` (Signal Green)
- Typography: `Space Grotesk` / `Inter` (headings) + `JetBrains Mono` (numbers, coordinates, HUD labels)

## Registered `visual_component` Values

| Component | Best Used For | Key `visual_props` Fields |
| :--- | :--- | :--- |
| `KineticHeroCounter` | Cold open escalating numbers over a silhouette | `blueprint`, `counter_steps[{label, value, color}]` |
| `TacticalChapterHUD` | Thesis boards, chapter summaries, next-episode bridge | `headline`, `stats_strip[{label, value}]`, `next_episode_tease` |
| `UnitCostBreakdown` | Splitting a weapon, air wing, or platform into cost buckets | `asset_name`, `total_label`, `items[{name, value?, share_pct, color}]` |
| `SankeyMoneyFlow` | Capital stacks, budget splits, fleet force-generation flows | `title`, `total`, `nodes[{source, target, value, unit, color}]` |
| `AnimatedDataChart` | Cost overruns, 50-year lifecycle curves, daily burn bars | `chart_type`, `title`, `subtitle`, `series` or `milestones` |
| `GlobalLogisticsMap` | Base networks, sea lanes, UNREP routes, range rings | `region`, `routes[{from, to, type, color}]`, `callout` |
| `SupplyChainGraph` | Prime contractors, sole-source shipyards, tier-2/3 bottlenecks | `center_node{name, location, tag}`, `supplier_nodes[{name, states, risk}]` |
| `ReportQuoteCard` | Verbatim GAO / CBO / CRS / RAND findings with yellow highlighter | `source_org`, `report_id`, `quote`, `highlight_words[]`, `footnote` |
| `CostExchangeScale` | Asymmetric tradeoffs (R&D vs. savings; missile vs. carrier; drone vs. SAM) | `title`, `left_side{label, value, sublabel}`, `right_side{...}`, `verdict` |

## Sub-Beat Synchronization Rule (`sub_beats`)
Every scene should define **2 to 4 `sub_beats`** (roughly one visual shift every 12–20 seconds) so the video never looks static:
```json
"sub_beats": [
  { "trigger_phrase": "exact substring from narration_text", "action": "snake_case_animation_cue" }
]
```
The downstream Whisper forced-alignment script matches `trigger_phrase` directly against the TTS transcript to stamp exact frame numbers for Remotion. **Never paraphrase `trigger_phrase` — copy it verbatim from `narration_text`.**
