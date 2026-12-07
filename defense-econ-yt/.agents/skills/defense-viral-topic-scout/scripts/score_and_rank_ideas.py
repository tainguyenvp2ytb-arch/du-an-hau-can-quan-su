#!/usr/bin/env python3
"""
Defense Economics Viral Topic Statistical Scorer & Handoff Compiler.

Validates raw multi-signal research (`01_viral_ideas_raw.json`), applies hard
viral/search/RPM qualification gates, computes weighted statistical priority
scores, and compiles:
- 02_viral_ideas_report.md       (Executive Statistical Dashboard)
- 03_scriptwriter_handoff.json   (Direct handoff payload for defense-econ-scriptwriter)
"""

import json
import statistics
import sys
from pathlib import Path

WEIGHTS = {
    "viral_outlier_score": 0.25,
    "search_demand_score": 0.25,
    "evergreen_longevity_score": 0.15,
    "rpm_monetization_safety": 0.15,
    "code_visualizability_score": 0.10,
    "longform_depth_score": 0.10,
}

MIN_GATES = {
    "viral_outlier_score": 65,
    "search_demand_score": 65,
    "rpm_monetization_safety": 75,
}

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


def tier_label(score: float) -> str:
    if score >= 88.0:
        return "S-TIER (PRODUCE IMMEDIATELY)"
    if score >= 80.0:
        return "A-TIER (HIGH PRIORITY)"
    if score >= 75.0:
        return "B-TIER (STRONG BACKLOG)"
    return "REJECTED (<75)"


def bar(val: float, width: int = 10) -> str:
    filled = int(round((val / 100.0) * width))
    return "#" * filled + "-" * (width - filled)


def run_scorer(raw_path: Path) -> int:
    data = json.loads(raw_path.read_text(encoding="utf-8"))
    candidates = data.get("candidates", [])
    produced = set(data.get("already_produced_slugs", []))

    errors: list[str] = []
    qualified: list[dict] = []
    rejected: list[dict] = []

    if not candidates:
        errors.append("No candidates found in raw JSON.")

    for c in candidates:
        iid = c.get("idea_id", "UNKNOWN")
        slug = c.get("slug", "")
        scores = c.get("scores", {})
        outliers = c.get("youtube_outliers", [])
        demand = c.get("search_demand_signals", [])
        sources = c.get("primary_sources_to_pull", [])
        comps = c.get("recommended_remotion_components", [])

        # Schema validation
        for k in WEIGHTS:
            if k not in scores or not isinstance(scores[k], (int, float)):
                errors.append(f"[{iid}] Missing or non-numeric score '{k}'.")
            elif not (0 <= scores[k] <= 100):
                errors.append(f"[{iid}] Score '{k}' out of 0-100 range: {scores[k]}.")

        for comp in comps:
            if comp not in ALLOWED_COMPONENTS:
                errors.append(f"[{iid}] Invalid Remotion component '{comp}'.")

        if not outliers:
            errors.append(f"[{iid}] Missing real youtube_outliers evidence.")
        if len(demand) < 2:
            errors.append(f"[{iid}] Requires at least 2 search_demand_signals.")
        if len(sources) < 2:
            errors.append(f"[{iid}] Requires at least 2 primary_sources_to_pull.")

        if errors:
            continue

        composite = round(sum(scores[k] * w for k, w in WEIGHTS.items()), 2)

        fail_reasons: list[str] = []
        if slug in produced:
            fail_reasons.append(f"Duplicate of already produced episode '{slug}'")
        for gk, gmin in MIN_GATES.items():
            if scores[gk] < gmin:
                fail_reasons.append(f"{gk}={scores[gk]} < min gate {gmin}")
        if composite < 75.0:
            fail_reasons.append(f"composite_score={composite} < 75.0")

        enriched = {
            **c,
            "composite_score": composite,
            "tier": tier_label(composite) if not fail_reasons else "REJECTED",
            "fail_reasons": fail_reasons,
        }

        if fail_reasons:
            rejected.append(enriched)
        else:
            qualified.append(enriched)

    if errors:
        print("=== SCHEMA VALIDATION FAILED ===")
        for e in errors:
            print(f"  [FAIL] {e}")
        return 1

    # Rank qualified by composite_score desc, then viral+search desc
    qualified.sort(
        key=lambda x: (
            x["composite_score"],
            x["scores"]["viral_outlier_score"] + x["scores"]["search_demand_score"],
        ),
        reverse=True,
    )

    for rank, item in enumerate(qualified, start=1):
        item["rank"] = rank

    # Statistical summary across qualified pool
    comp_scores = [q["composite_score"] for q in qualified]
    viral_scores = [q["scores"]["viral_outlier_score"] for q in qualified]
    search_scores = [q["scores"]["search_demand_score"] for q in qualified]

    stats_summary = {
        "total_scanned": len(candidates),
        "qualified_count": len(qualified),
        "rejected_count": len(rejected),
        "pass_rate_pct": round((len(qualified) / len(candidates)) * 100, 1) if candidates else 0.0,
        "mean_composite": round(statistics.mean(comp_scores), 2) if comp_scores else 0.0,
        "median_composite": round(statistics.median(comp_scores), 2) if comp_scores else 0.0,
        "top_composite": max(comp_scores) if comp_scores else 0.0,
        "mean_viral_score": round(statistics.mean(viral_scores), 1) if viral_scores else 0.0,
        "mean_search_score": round(statistics.mean(search_scores), 1) if search_scores else 0.0,
    }

    # Compile Markdown Executive Dashboard
    md: list[str] = [
        f"# Viral Topic Statistical Report — {data.get('run_date', '')}",
        "",
        f"- **Market / Niche:** {data.get('market', 'US')} — {data.get('niche', '')}",
        f"- **Scanned:** {stats_summary['total_scanned']} candidates | **Qualified:** {stats_summary['qualified_count']} ({stats_summary['pass_rate_pct']}%) | **Rejected:** {stats_summary['rejected_count']}",
        f"- **Pool Stats (Qualified):** Mean Score `{stats_summary['mean_composite']}` | Median `{stats_summary['median_composite']}` | Top `{stats_summary['top_composite']}` | Avg Viral `{stats_summary['mean_viral_score']}` | Avg Search `{stats_summary['mean_search_score']}`",
        "",
        "---",
        "",
        "## 1. Ranked Shortlist (Statistical Leaderboard)",
        "",
        "| Rank | ID | Pillar | Recommended US Title | Viral (25%) | Search (25%) | Evergreen (15%) | RPM Safe (15%) | Code Viz (10%) | Depth (10%) | **Total** | Tier |",
        "| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |",
    ]

    for q in qualified:
        s = q["scores"]
        md.append(
            f"| **#{q['rank']}** | `{q['idea_id']}` | {q['pillar']} | {q['recommended_title']} | "
            f"{s['viral_outlier_score']} | {s['search_demand_score']} | {s['evergreen_longevity_score']} | "
            f"{s['rpm_monetization_safety']} | {s['code_visualizability_score']} | {s['longform_depth_score']} | "
            f"**{q['composite_score']}** | {q['tier']} |"
        )

    md.extend(["", "---", "", "## 2. Deep Statistical Evidence & Scriptwriter Handoff Cards", ""])

    for q in qualified:
        s = q["scores"]
        md.extend([
            f"### #{q['rank']} — [{q['idea_id']}] {q['recommended_title']}",
            f"- **Slug:** `{q['slug']}` | **Score:** `{q['composite_score']}/100` (`{q['tier']}`) | **RPM:** {q.get('estimated_rpm_tier', 'High US RPM')}",
            f"- **Score Profile:** Viral `[{bar(s['viral_outlier_score'])}] {s['viral_outlier_score']}` | Search `[{bar(s['search_demand_score'])}] {s['search_demand_score']}` | Evergreen `{s['evergreen_longevity_score']}` | RPM Safe `{s['rpm_monetization_safety']}`",
            f"- **Hook Paradox:** {q['hook_paradox']}",
            f"- **Thumbnail Concept:** {q['thumbnail_concept']}",
            f"- **High-Intent US Search Keywords:** {', '.join(f'`{kw}`' for kw in q.get('target_search_keywords', []))}",
            "- **Proven YouTube Outliers:**",
        ])
        for o in q["youtube_outliers"]:
            md.append(f"  - **{o['channel']}** — *\"{o['video_title']}\"* ({o['views_signal']}) -> *Our edge:* {o['angle_gap']}")
        md.append("- **Active Search & Demand Signals:**")
        for d in q["search_demand_signals"]:
            md.append(f"  - **[{d['source']}]** {d['signal']}")
        md.extend([
            f"- **Primary Sources to Pull (for Scriptwriter):** {', '.join(q['primary_sources_to_pull'])}",
            f"- **Remotion Components:** {', '.join(f'`<{c} />`' for c in q['recommended_remotion_components'])}",
            f"- **Rationale:** {q['score_rationale']}",
            "",
            "---",
            "",
        ])

    if rejected:
        md.extend(["## 3. Rejected Candidates (Filtered Out by Hard Gates)", ""])
        for r in rejected:
            md.append(f"- `{r['idea_id']}` **{r['recommended_title']}** (Score `{r['composite_score']}`) — Failed: {'; '.join(r['fail_reasons'])}")
        md.append("")

    out_dir = raw_path.parent
    report_path = out_dir / "02_viral_ideas_report.md"
    handoff_path = out_dir / "03_scriptwriter_handoff.json"

    report_path.write_text("\n".join(md), encoding="utf-8")

    handoff_payload = {
        "handoff_version": "1.0",
        "target_skill": "defense-econ-scriptwriter",
        "run_date": data.get("run_date"),
        "market": data.get("market", "US"),
        "statistical_summary": stats_summary,
        "ranked_topics": [
            {
                "rank": q["rank"],
                "idea_id": q["idea_id"],
                "slug": q["slug"],
                "composite_score": q["composite_score"],
                "tier": q["tier"],
                "pillar": q["pillar"],
                "recommended_title": q["recommended_title"],
                "alt_titles": q.get("alt_titles", []),
                "thumbnail_concept": q["thumbnail_concept"],
                "hook_paradox": q["hook_paradox"],
                "target_search_keywords": q.get("target_search_keywords", []),
                "scores": q["scores"],
                "primary_sources_to_pull": q["primary_sources_to_pull"],
                "recommended_remotion_components": q["recommended_remotion_components"],
                "youtube_outliers": q["youtube_outliers"],
                "search_demand_signals": q["search_demand_signals"],
            }
            for q in qualified
        ],
    }

    handoff_path.write_text(json.dumps(handoff_payload, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"=== VIRAL TOPIC SCOUT REPORT: {raw_path.name} ===")
    print(f"Scanned:   {stats_summary['total_scanned']} | Qualified: {stats_summary['qualified_count']} | Rejected: {stats_summary['rejected_count']}")
    print(f"Pool Mean: {stats_summary['mean_composite']} | Top Score: {stats_summary['top_composite']}")
    print(f"Dashboard: {report_path}")
    print(f"Handoff:   {handoff_path}")
    print("\nTOP RANKED IDEAS:")
    for q in qualified[:5]:
        print(f"  #{q['rank']} [{q['composite_score']}] {q['idea_id']} — {q['recommended_title']}")
    print("\nSTATUS: PASS (Ready for handoff to defense-econ-scriptwriter)")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python score_and_rank_ideas.py <path/to/01_viral_ideas_raw.json>")
        sys.exit(2)
    sys.exit(run_scorer(Path(sys.argv[1])))
