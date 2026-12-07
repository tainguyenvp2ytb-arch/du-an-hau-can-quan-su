# EP01 — Research Brief & 25-Minute Outline

## 1. Metadata & Packaging (US Market)
- **Working Title (CTR Option A — Recommended):** `Why a Single US Aircraft Carrier Actually Costs $50 Billion`
- **Working Title (CTR Option B):** `The Insane Economics of a $13 Billion US Aircraft Carrier`
- **Thumbnail Concept:** Top-down blueprint silhouette of *USS Gerald R. Ford (CVN-78)* on dark navy-charcoal grid; callout lines pointing to `$13.3B HULL`, `$5.5B JETS`, `$5.1B REFUEL`, with bold amber text: **`$6.5M / DAY`**.
- **Target Duration:** ~25 minutes (~3,750–4,000 spoken words @ ~155 WPM documentary pacing).
- **Tone:** Hybrid — Wendover-style narrative hook & pacing + Perun-style analytical depth, precise caveats, and dry wit.

---

## 2. Verified Fact Sheet (Primary Sources Only)

| Metric | Verified Figure | Source / Caveat | Remotion Visual Component |
| :--- | :--- | :--- | :--- |
| **CVN-78 (*Gerald R. Ford*) Procurement Cost** | **$13.32 billion** (up ~23% from $10.5B initial mid-2000s estimate) | CRS Report RS20643. *Hull & R&D only — excludes air wing & escorts.* | `<UnitCostBreakdown />` |
| **Core Tech Cost Overruns (Concurrency Tax)** | **EMALS:** >100% procurement growth; **AAG:** >300% dev cost growth; **11 Weapons Elevators (AWE):** delivered incomplete in 2017, last certified late 2021 | GAO-17-575 & subsequent GAO CVN-78 assessments | `<AnimatedDataChart />` + `<ReportQuoteCard />` |
| **Carrier Air Wing (CVW) Hardware Value** | **~$5.0B – $6.0B** (~65–70 aircraft: ~12 F-35C @ $112M, ~24 F/A-18E/F @ $70M, ~5 EA-18G @ $75M, ~4 E-2D @ $205M, plus MH-60R/S & CMV-22B) | CRS / US Navy procurement lot estimates | `<UnitCostBreakdown />` |
| **Full Carrier Strike Group (CSG) Asset Value** | **~$28B – $32B** (CVN + Air Wing + 4–5 surface escorts + 1 *Virginia*-class SSN) | Aggregate US Navy procurement figures | `<SankeyMoneyFlow />` |
| **Daily Operating Burn Rate** | **~$6.5M/day** (2013 CNAS baseline for *entire CSG* incl. ~6,500–6,700 personnel; ~$8M+/day inflation-adjusted) | CNAS (Capt. Henry Hendrix, 2013); CBO O&S context. *Key caveat: entire CSG, not lone ship.* | `<AnimatedDataChart />` |
| **50-Year Lifecycle Cost (Single Hull)** | **$50+ billion** (acquisition + O&M + RCOH + disposal, excluding air wing/escorts) | US Navy / CBO lifecycle estimates | `<SankeyMoneyFlow />` |
| **Mid-Life Refueling & Overhaul (RCOH — Year 25)** | **$2.8B** (*USS George Washington*, 2,117 days) → **$5.1B** (*USS Harry S. Truman* contract to HII Newport News) | US Navy contract awards / Forbes / Jane's | `<AnimatedDataChart />` |
| **Sole-Source Monopoly** | **Newport News Shipbuilding (HII)** in Virginia is the *only* US shipyard capable of building or refueling nuclear carriers | CRS RS20643 | `<SupplyChainGraph />` |
| **Ford-Class Crew Savings** | **~600–700 fewer sailors** (~20% cut vs. *Nimitz*) → projected **$4B–$5B** 50-year lifecycle savings per ship | US Navy / Defense News | `<CostExchangeScale />` |
| **Nuclear Disposal / Dismantlement Cost** | *USS Enterprise (CVN-65)*: GAO-18-523 estimated **$1.05B–$1.55B** (public yard); final commercial fixed-price contract **$418M** (NorthStar, through 2030) | GAO-18-523 & US Navy contract award | `<ReportQuoteCard />` |

---

## 3. Minute-by-Minute Script Outline (~25 Minutes / ~3,850 Words)

### Chapter 0 — Cold Open: The $13 Billion Parking Garage (`0:00 – 1:45` | ~270 words)
- **Hook:** You've heard the headline: *USS Gerald R. Ford* is the most expensive warship in human history at **$13.3 billion**. Except that number is a lie — not because it's too high, but because it's **wildly too low**.
- **The Paradox:** For $13.3 billion, the US Navy gets an empty, floating nuclear parking garage. No jets. No escorts. No fuel for the planes. No sailors. And 25 years from now, they'll have to cut the ship open like a tin can for a **$5.1 billion** tune-up.
- **Thesis:** To understand why America pays **$50+ billion** over 50 years for a single supercarrier — and why the math is somehow *more rational than it looks* — you have to stop looking at the ship as a weapon, and start looking at it as a **floating sovereign economy**.
- **Visuals:** `<TacticalChapterHUD />`, kinetic typography counter ticking `$13.3B -> $19B -> $30B -> $50B+`, blueprint silhouette of CVN-78.

### Chapter 1 — The Sticker Price Illusion: What $13.3B Doesn't Buy (`1:45 – 5:30` | ~580 words)
- Break down the full **Carrier Strike Group (CSG)** balance sheet using real procurement math:
  1. Hull (`$13.3B`)
  2. Carrier Air Wing (`~$5.5B`, itemizing F-35C, Super Hornet, Growler, E-2D Hawkeye — pointing out the dry-wit fact that a prop-driven E-2D radar plane costs nearly *twice* as much as a stealth F-35C!)
  3. The Bodyguards: Cruisers, *Arleigh Burke* destroyers, and a *Virginia*-class submarine quietly lurking underneath (`~$10–13B`).
- **Visuals:** `<UnitCostBreakdown />` (Air Wing grid), `<SankeyMoneyFlow />` building the full ~$30B CSG asset stack.

### Chapter 2 — Inside the $6.5 Million/Day Burn Rate (`5:30 – 9:30` | ~620 words)
- **Fact-Check Moment (Perun credibility boost):** Immediately correct the common internet myth — the famous **$6.5 million/day** CNAS figure isn't just the carrier; it's the *entire Strike Group* (and in 2026 dollars, closer to $8M+).
- Break down the daily operating budget:
  - Aviation operations (JP-5 jet fuel, spare parts, flight-hour wear — the real money furnace).
  - Payroll & floating city logistics (~6,500–6,700 personnel, 18,000+ meals/day on the carrier alone, healthcare, training pipeline).
  - Ongoing maintenance & steaming hours.
- **Visuals:** `<AnimatedDataChart />` (daily burn breakdown pie/bar + hourly ticker `$270k/hr`), `<GlobalLogisticsMap />` showing underway replenishment (UNREP) oilers & supply ships feeding the CSG.

### Chapter 3 — Why Building One Costs $13.3B: The Monopoly & The Concurrency Trap (`9:30 – 14:30` | ~770 words)
- **Structural Reason #1 — The Sole-Source Monopoly:** Walk through **Newport News Shipbuilding (HII)** in Virginia — the *only* shipyard in America with the dry docks, cranes, nuclear certification, and multi-generational workforce to build a CVN. If the Navy stops buying, the workforce disappears and can't be restarted for a decade.
- **Structural Reason #2 — The "Concurrency Tax" (GAO-17-575):** Explain how the Navy tried to leapfrog four unproven technologies onto CVN-78 *at the same time* while building the hull:
  - EMALS (>100% procurement growth)
  - AAG (>300% development growth)
  - Dual Band Radar
  - 11 Electromagnetic Weapons Elevators (delivered in 2017 with elevators not working; final certification in late 2021).
- Explain the Navy's economic counter-move: **Two-ship Block Buys** (CVN-80 *Enterprise* + CVN-81 *Doris Miller*) to smooth the supply chain.
- **Visuals:** `<SupplyChainGraph />` (US defense industrial map converging on Newport News, VA), `<ReportQuoteCard />` quoting GAO-17-575, `<AnimatedDataChart />` (initial estimate $10.5B vs final $13.3B & system overruns).

### Chapter 4 — The 50-Year Iceberg: Refueling & Throwing Away a Nuclear City (`14:30 – 18:30` | ~620 words)
- **Rule #1 of Defense Economics:** Acquisition is never the biggest bill; **Operation & Support (O&S)** is ~70% of lifecycle cost (`$50B+` over 50 years).
- **The Mid-Life Surgery (RCOH at Year 25):** Cutting open the flight deck and nuclear compartments. Show the cost curve: *USS George Washington* (`$2.8B`, 2,117 days) → *USS Harry S. Truman* (`$5.1B` contract).
- **The Absurd Final Bill — Disposal:** You can't park a radioactive 100,000-ton ship in a scrapyard. Cite **GAO-18-523** (*USS Enterprise* CVN-65): `$1.05B–$1.55B` public shipyard estimate vs. the competitive commercial contract finally won at `$418M` (work running through 2030).
- **Visuals:** `<AnimatedDataChart />` (50-year cumulative cost curve with massive Year-25 RCOH spike and Year-50 disposal bump), `<ReportQuoteCard />` (GAO-18-523).

### Chapter 5 — The Plot Twist: Why the Math Actually Makes Sense (And Where It Breaks) (`18:30 – 23:30` | ~760 words)
- **Part A — The Hidden Savings of *Ford*:** Why pay $13.3B instead of keeping *Nimitz* designs? Because cutting **600–700 sailors** saves **$4B–$5B** in 50-year personnel costs, while A1B reactors deliver 3x electrical power for future directed-energy weapons and higher sortie generation rates.
- **Part B — The Economics of Sovereign Airfields:** Compare a carrier against land bases in the Indo-Pacific:
  - Land bases require host-nation diplomatic permission (which can be revoked overnight) and have fixed GPS coordinates.
  - A carrier moves 700+ miles in 24 hours across international waters — *4.5 acres of sovereign US territory*.
- **Part C — The Cost-Exchange Threat:** Now introduce the existential economic problem: an anti-ship ballistic missile costs ~$5M–$20M; a CSG costs ~$30B. Even if interception is 99% effective, defending a carrier forces the US to buy $4M+ SM-6 interceptors and longer-range air wings (MQ-25 unmanned tankers).
- **Visuals:** `<CostExchangeScale />` (Personnel savings vs. R&D overrun; AND Missile vs. Carrier cost-exchange ratio), `<GlobalLogisticsMap />` (Indo-Pacific sovereign reach radius vs. fixed bases).

### Chapter 6 — Strategic Takeaway (`23:30 – 25:00` | ~230 words)
- Close the loop back to the Cold Open: A US supercarrier isn't priced like a warship because it isn't one. It's an **insurance policy on global maritime trade, diplomatic leverage, and mobile airpower** — financed over half a century.
- The real question for the next 30 years isn't whether America can afford a $13 billion ship; it's whether the **cost-exchange math of the missile age** still favors concentrating $30 billion of capital into a single hull.
- Natural bridge/tease to Episode 02 (*The $20,000 Drone vs. $4 Million Missile Problem*).
- **Visuals:** `<TacticalChapterHUD />`, closing summary dashboard card with 4 key numbers (`$13.3B` Hull | `$30B` Strike Group | `$50B+` 50-Yr Lifecycle | `4.5 Acres` Sovereign Airspace).

---

## 4. Approval Checklist Before Step 2 (Full Script + `script.json`)
- [ ] Góc nhìn & mạch truyện 6 chương đã đủ "cuốn + sâu" chưa?
- [ ] Bạn muốn giữ tiêu đề **Option A** (`$50 Billion`) hay **Option B** (`$13 Billion`)?
- [ ] Có muốn thêm/bớt số liệu hay góc phân tích nào không?
