# Quantitative Scoring Formula & JSON Schema

## 1. Weighted Composite Priority Score (0 – 100)
`score_and_rank_ideas.py` computes a deterministic composite score from 6 evidence-backed metrics (`0–100` each):

| Metric Key | Weight | Scoring Rubric |
| :--- | :---: | :--- |
| `viral_outlier_score` | **25%** | **90–100:** Multiple benchmark videos >1.5M views or >3x outlier ratio. **75–89:** Proven 400k–1.5M views + strong active controversy. **65–74:** Solid 150k–400k demand. **<65:** Auto-rejected. |
| `search_demand_score` | **25%** | **90–100:** High-volume recurring US search queries + active Pentagon/Congress/news surge. **75–89:** Strong evergreen search + recent GAO/CRS report. **65–74:** Moderate search intent. **<65:** Auto-rejected. |
| `evergreen_longevity_score` | **15%** | **90–100:** Structural economics/logistics (gets views for 5+ years). **70–89:** Multi-year program (2–5 years). **<60:** News-cycle dependent. |
| `rpm_monetization_safety` | **15%** | **90–100:** Pure budgets, factories, ships, supply chains (max US finance/tech RPM, zero yellow-dollar risk). **75–89:** Weapon systems framed analytically. **<75:** Auto-rejected. |
| `code_visualizability_score` | **10%** | **90–100:** Naturally drives 4+ Remotion components (Sankey, Map, SupplyChain, CostExchange, Charts). |
| `longform_depth_score` | **10%** | **90–100:** Abundant GAO/CRS/CBO quantitative data to support 22–28 minutes (~3,500–4,200 words) with zero filler. |

## 2. Qualification Thresholds (Enforced by Script)
- `viral_outlier_score >= 65`
- `search_demand_score >= 65`
- `rpm_monetization_safety >= 75`
- `composite_score >= 75.0` (Tier S >= 88, Tier A >= 80, Tier B >= 75)
- Minimum 1 real cited entry in `youtube_outliers` AND minimum 2 entries in `search_demand_signals` AND minimum 2 entries in `primary_sources_to_pull`.

## 3. Input Schema (`01_viral_ideas_raw.json`)
```json
{
  "run_date": "YYYY-MM-DD",
  "market": "US",
  "niche": "Defense Economics & Military Logistics",
  "already_produced_slugs": ["ep01-aircraft-carrier-economics"],
  "candidates": [
    {
      "idea_id": "IDEA-01",
      "slug": "ep02-drone-vs-missile-economics",
      "pillar": "Cost-Exchange Economics",
      "recommended_title": "...",
      "alt_titles": ["...", "..."],
      "thumbnail_concept": "...",
      "hook_paradox": "...",
      "target_search_keywords": ["...", "..."],
      "youtube_outliers": [
        {
          "channel": "Channel Name",
          "video_title": "Exact or verified video title",
          "views_signal": "e.g. 1.4M views / high outlier",
          "angle_gap": "What our coded 25-min video does better"
        }
      ],
      "search_demand_signals": [
        {
          "source": "US News / GAO / Reddit / YouTube Search",
          "signal": "Concrete verified demand catalyst or search trend"
        }
      ],
      "scores": {
        "viral_outlier_score": 94,
        "search_demand_score": 92,
        "evergreen_longevity_score": 86,
        "rpm_monetization_safety": 92,
        "code_visualizability_score": 96,
        "longform_depth_score": 92
      },
      "score_rationale": "Concise evidence-based justification.",
      "estimated_rpm_tier": "High ($12–$20 US RPM)",
      "primary_sources_to_pull": ["CRS ...", "GAO ..."],
      "recommended_remotion_components": ["CostExchangeScale", "SankeyMoneyFlow", "GlobalLogisticsMap", "ReportQuoteCard"]
    }
  ]
}
```
