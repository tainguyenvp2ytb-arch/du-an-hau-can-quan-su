# Voice, Style & US-Market Safety Guide

## 1. Tone: Hybrid Wendover + Perun
- **Opening & Transitions (Wendover):** Immediate financial or logistical paradox in the first 15 seconds. Crisp momentum, visual comparisons that turn billions of dollars into concrete mental images.
- **Analytical Core (Perun):** Intellectual honesty, explicit accounting caveats (*"Before we analyze that number, let us do a quick fact-check..."*), steel-manning why militaries make seemingly expensive decisions, and occasional dry, understated wit.
- **Spoken TTS Cadence:** Target **~155 words per minute**. Write for the ear, not a print journal:
  - Vary sentence length (pair a 22-word explanation with a punchy 5-word verdict).
  - Use em-dashes (`—`) to cue natural TTS breathing pauses.
  - Spell out tricky spoken numbers cleanly (e.g., `13.3 billion dollars`, `20,000-dollar drones`, `Title 10, Section 8062`).
  - Keep `narration_text` 100% free of markdown bolding, brackets, URLs, or `[VISUAL]` tags.

## 2. Hard Ban on AI-Slop Cliches
The validator script automatically fails any script containing these phrases:
- `in the ever-evolving`, `ever-evolving landscape`
- `delve into`, `let's unpack`, `buckle up`, `without further ado`
- `rich tapestry`, `tapestry of`, `testament to`
- `game-changer`, `game changer`
- `in today's fast-paced`, `at the end of the day`, `it's worth noting that`, `in conclusion,`

## 3. US YouTube Monetization & Credibility Guardrails
- **First 60 Seconds (Green-Dollar Safe):** Frame exclusively around budgets, supply chains, engineering constraints, and force-generation math. Avoid graphic descriptions of casualties, gore, or sensationalist war-mongering.
- **Fact-Checking Discipline:** Always distinguish between:
  - *Flyaway cost* vs. *Program acquisition unit cost (PAUC)* vs. *Lifecycle cost*.
  - *Single-hull cost* vs. *Full Strike Group / Squadron cost*.
  - *Then-year dollars* vs. *Inflation-adjusted constant dollars*.
- **Audience Respect:** Assume US veterans, defense engineers, and policy analysts are in the comments. Never invent numbers; if a figure is an estimate or range, explicitly say *"roughly"*, *"estimated"*, or *"according to [Source]"*.
