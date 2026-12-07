# Exam coverage and the learning ladder

**Goal:** a classmate who finishes the campaign can score well on the 15.414 final. The exam is open book, so the game trains *which* formula to use, *which numbers* to feed it, the *order of steps*, and the *one-line interpretation* graders reward, not memorisation.

Sources reviewed: Sample Finals I–III with solutions, and the Dec 4 recitation "Valuation Review." Game content stays original: same skills and exhibit shapes, new companies and numbers. No exam text or answer keys ship in the game.

## What the final looks like

Every sample final has the same two halves.

| Part | Weight | Shape |
|---|---|---|
| 1. Cash management and financing | about 40–50 pts | One company's statements. Compute ratios, cash cycle, sources and uses, a pro forma plug, sustainable growth, NWC, net assets, EVA. Then true/false/uncertain and "explain" items on capital structure. |
| 2. Valuation | about 50–60 pts | A project or acquisition with exhibits: pick comparables, unlever and relever beta, CAPM, WACC; build a 3-year FCF table; terminal value; NPV or EV → equity → per share; sometimes multiples, an option to wait, or a maximum price. Exams often say "use 10% WACC for the rest" so one early error does not sink part 2. |

## The ladder

Every exam skill appears at least three times, with new numbers each time.

| Rung | Name in game | What the player sees | Help available | Counts as |
|---|---|---|---|---|
| 1 | **Learn it** (assisted) | Happens inside the story. An advisor walks the calculation step by step. Each step shows the formula card and highlights which exhibit numbers to use. The player types each intermediate value. | Hint 1 points to the inputs. Hint 2 shows the formula with numbers substituted. Then a worked reveal. No penalty. | Learned |
| 2 | **Your turn** (practice) | Same structure, different situation and numbers. Steps are listed but inputs are not highlighted. | One hint per step, which costs points. Worked solution after submitting. | Practised |
| 3 | **On your own** (solo) | Exam-style: exhibits plus the question, final answers only, and one twist the player must spot. | None before submitting. Full worked solution and a "where you went wrong" diff afterwards. | Exam-ready |

**Variation.** Each exercise is a template with seeded number ranges, so replays and classmates get different numbers. Every template also has a *twist pool*, and the solo rung always draws one:

- FCF: an investment tax credit; negative working capital (customers prepay); capex given as Net PP&E, so capex = ΔNet PP&E + depreciation; an overhead allocation or sunk cost to exclude; a salvage value.
- WACC: three candidate comparables with one poor fit; equity market value given as price × shares; a debt beta of 0.2 instead of 0; picking the long bond from a yield table with T-bill and historical decoys; cost of debt from a rating table.
- Terminal value: g = 0 using net assets; TV from a multiple instead of growth; a TV that must be discounted to a different year.
- Part 1: ROE on beginning versus ending equity; a payout ratio inferred from the change in equity; no inventory (service firm); a minimum cash floor in the pro forma.

**Exam-readiness meter.** The menu shows every skill below with its rung, so a player can see what is left before the exam. Wrong answers at rung 3 send that skill back for one more practice round.

## Skill map

Columns: where the skill is tested on the sample finals → where each rung happens in the game. Chapters are from `design-spec.md`.

### A. Statements and cash (Part 1)

| # | Skill | Tested in | Learn it | Your turn | On your own |
|---|---|---|---|---|---|
| A1 | Ratios: growth, gross and net margin, ROA, ROE, inventory days, leverage, coverage, with the denominator stated | III Q2 | Ch2 | Ch2 side job | Ch6 |
| A2 | Why ROE > ROA (leverage) | III Q3 | Ch2 | Ch3 | Final board exam |
| A3 | Collection period, payables period, inventory days, cash cycle, plus interpretation | I Q1 | Ch1 (idea), Ch2 | Ch2 side job | Ch9 |
| A4 | Sources and uses: the two biggest of each | I Q2 | Ch2 | Ch6 | Final board exam |
| A5 | Pro forma plug: minimum cash → notes payable → total assets | III Q1 | Ch2 | Ch6 | Ch9 |
| A6 | Sustainable growth = ROE × (1 − payout); growing faster raises leverage | III Q4 | Ch2 | Ch7 | Final board exam |
| A7 | Net working capital and net assets | III Q5 | Ch7 | Ch8 | Ch9 |
| A8 | EVA = EBIT(1 − t) − r × NA; does growth add value; a growth cut raising the price | III Q6, II Q3 | Ch7 | Ch9 | Final board exam |

### B. Financing (Part 1 short answers)

| # | Skill | Tested in | Learn it | Your turn | On your own |
|---|---|---|---|---|---|
| B1 | Cheap-debt fallacy | I Q5, III Q7 | Ch3 | Ch7 | Final board exam |
| B2 | Tax shield vs. distress costs; which firms have high distress costs | III Q8, II Q1 | Ch3 | Ch6 | Final board exam |
| B3 | Asymmetric information: equity issues as a negative signal; innovative firms hold cash or issue convertibles | II Q7 | Ch3 | Ch7 | Final board exam |
| B4 | Paying down debt lowers r_D and r_E (CAPM, βE falls) | II Q6 | Ch3 | Ch6 | Ch10 |
| B5 | Inflation views: fixed vs. floating, long vs. short debt | II Q4 | Ch6 | Ch8 | Final board exam |
| B6 | All-equity WACC = r_A; compare and recommend | I Q4 | Ch3 | Ch5 | Ch10 |

### C. Cost of capital (Part 2, about 28 pts)

| # | Skill | Tested in | Learn it | Your turn | On your own |
|---|---|---|---|---|---|
| C1 | Choose pure-play comparables, reject poor fits, blend by revenue mix | I, II, III | Ch5 | Ch8 | Ch10 |
| C2 | Comparable's market D/V (book debt, equity = price × shares) | I, II | Ch5 | Ch8 | Ch10 |
| C3 | Unlever: βA = E/V × βE (+ D/V × βD); average | all | Ch5 | Ch8 | Ch10 |
| C4 | Target capital structure for the project | all | Ch5 | Ch8 | Ch10 |
| C5 | Relever: βE = βA × V/E | all | Ch5 | Ch8 | Ch10 |
| C6 | r_f = current long-term bond; market risk premium as given | all | Ch5 | Ch8 | Ch10 |
| C7 | r_D from the quote or rating table; marginal tax rate | all | Ch5 | Ch8 | Ch10 |
| C8 | WACC | all | Ch5 | Ch8 | Ch10 |
| C9 | Concepts: βE ≥ βA; no premium for idiosyncratic volatility; a firm-wide WACC overinvests in risky projects and underinvests in safe ones; a project-specific rate beats one hurdle rate | III, II Q5 | Ch5 | Ch7 | Final board exam |

### D. Cash flows and valuation (Part 2, about 30–45 pts)

| # | Skill | Tested in | Learn it | Your turn | On your own |
|---|---|---|---|---|---|
| D1 | FCF table: EBIT(1 − t) + D − capex − ΔNWC; capex from Net PP&E; NWC = AR + Inv − AP; tax credits; exclude overhead and sunk costs | all | Ch4 | Ch5 | Ch8 |
| D2 | NPV and the decision; IRR vs. NPV; payback | II Q5, III | Ch4 | Ch5 | Ch9 |
| D3 | Terminal value: FCF(T+1)/(r − g), in year-T money; g = 0 with net assets | all | Ch8 | Ch9 | Ch10 |
| D4 | EV → equity (+ excess cash − debt) → per share; maximum price to pay | I, II | Ch8 | Ch10 | Final board exam |
| D5 | Multiples cross-check (EV/EBITDA) | I | Ch8 | Ch10 | Final board exam |
| D6 | Real option to delay: value each scenario, exercise only when NPV > 0 | I | Ch10 | Final board exam | Final board exam |
| D7 | Real vs. nominal consistency | I Q5 | Ch4 | Ch9 | Final board exam |
| D8 | APV and financing side effects: below-market loans, warrants, fixed vs. constant-ratio debt | recitation | Ch8 | Ch10 | Final board exam |
| D9 | Incremental thinking: synergies or complements turning two negative projects into a positive package | recitation | Ch4 | Ch8 | Ch9 |

## The final board exam

After Chapter 10 the board sits you an exam: two full, original mock finals in the real format (Part 1 company plus Part 2 valuation), with exhibits, point weights matching the sample finals, an optional 3-hour timer, and the "use 10% for the rest" convention. Answers are scored with partial credit by step, then a worked solution with every step is shown. Any skill below "Exam-ready" is offered as a targeted drill with fresh numbers.

## Practice arena

From the menu, any unlocked skill can be drilled at any rung with new seeded numbers. This is for the night before the exam.

## Grading philosophy carried into the game

The course rewards a clear, internally consistent recommendation over a correct-looking number with no reasoning. So every calculation exercise ends with an interpretation step ("So what? Pick the sentence you would write"), scored separately, as the exams do.
