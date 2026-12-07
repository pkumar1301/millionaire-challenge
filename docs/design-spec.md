# Millionaire Challenge
## Game design and implementation specification

**Audience:** MIT Sloan 15.414 Financial Management classmates  
**Format:** Solo, laptop-first browser game, playable over several sessions  
**Campaign:** One company, ten chapters, roughly 3–4 hours at first-pass pacing  
**Player:** Co-founder and CFO of Relay Crate, a maker of reusable insulated crates for food producers  
**Status:** Gameplay specification ready for implementation. Final artwork requires approval.

### Brief for Codex

Build a playable simulation with the opening tutorial as the first executable milestone. Use the financial examples below as acceptance fixtures. Then extend the same engine and save state through all ten chapters. The player should always be able to trace a score or a chart to the underlying transactions and assumptions. Use illustrated workshop placeholders and functional location buttons during development. The asset manifest defines how the final images replace those placeholders.

Use original fictional data throughout. Match the course concepts and practice progression. Keep case packets and the sample-final answer keys out of the game bundle.

## 1. Experience and success conditions

The player opens a workshop, takes orders, raises capital, invests in capacity, manages a crisis, and finally compares selling with continuing independently. Decisions carry forward through cash, commitments, capacity, debt, ownership, and reputation. Later chapters inherit the consequences of the player’s previous choices.

- **Business outcome:** meet payroll and contractual cash obligations, preserve a viable operating plan, and grow the player’s founder proceeds plus remaining stake value to at least $1 million before personal taxes.
- **Learning outcome:** demonstrate the concepts in contextual checks with clear feedback and an opportunity to retry with changed inputs.
- **Finish screen:** distinguish realized founder distributions and secondary-sale proceeds from unrealized stake value. Display base, downside, and upside valuations and whether the million-dollar threshold is met using the declared base case. Company financing proceeds never count as personal wealth. Company debt belongs in the equity bridge. A full exit zeroes the retained stake.
- **Session structure:** complete one chapter at a time, resume on the next action, or replay from a chapter checkpoint in a separate branch. Compare two endings through their key decisions, cash, founder ownership, wealth, and concept results.

## 2. Main screen and player controls

| Area | Contents and interaction |
|---|---|
| Top bar | Week and chapter, bank cash, next committed payment, orders due, unused credit when applicable. Each figure expands its source. Resume and settings are available from the pause menu. |
| Central workshop | Illustrated isometric cutaway showing office, stockroom, production bench, dispatch bay, and eventually the fleet yard. Objects show state through sprites, counts, and plain-language labels. Select any object using the scene or a synchronized list of locations. |
| Dashboard | Compact cards on the right. Select one to reveal chart, assumptions, and source transactions. At narrower widths switch between Workshop and Dashboard tabs. |
| Advisors | Small portrait row above the time controls. An advisor with new advice has a labeled indicator. Select one to open a short message, highlight a location or chart, and present an action. |
| Timeline | Next eight weeks with payroll, supplier bills, collections, and loan obligations. Show actuals and forecasts with distinct line styles and labels. Let players inspect any date and advance time explicitly. |
| Decision sheet | Scenario, optional calculation pad, selectable options, preview of differences, and commit button. Use one decision per sheet. After commit show a short consequence and why it happened. |

At 1440 × 900, keep workshop and primary dashboard cards visible together. At 1024 × 768, prioritize the workshop and top metrics, with scrolling detail below the fold as needed. At small widths stack content with normal browser zoom and reflow. Use DOM controls for all actionable visuals. Give charts readable axis labels, a data-table view, and keyboard access. Do not convey status by color alone. Reduced-motion setting replaces animated movement with state changes. Audio is optional and off by default.

### Advisors and dialogue rules

| Advisor | Appears | Role and example |
|---|---|---|
| Priya, bookkeeper | Opening | Reconciles the ledger and points to where money went. “The order is shipped. Open customer invoices and look at the collection date.” |
| Mateo, operations lead | Opening | Explains working stock, capacity, quality, and deliveries. “Two routes account for half our fuel expense. Compare a combined run with the current schedule.” |
| Elena, sales lead | Opening | Brings orders and competitor moves. “They want 45 days to pay. I can ask for a deposit if we give them a delivery commitment.” |
| Sam, banker | Chapter 3 | Explains quoted terms, collateral, and covenant pressure from the lender perspective. “Show me which week you would need to draw on this line.” |
| Jordan, investor representative | On accepting equity, or during later fundraising | Discusses growth, return, and shareholder rights. “Show me what this distribution leaves available next quarter.” |

Each interaction has one or two lines, one highlighted object or chart, and one action. Write dialogue as an observation or question. The advice log retains visited guidance without interrupting play. A banker or investor can argue for their own interests. Advice can favor different choices, but all statements must agree with the underlying model. When an advisor is absent, show the equivalent data in the relevant dashboard tab.

## 3. Opening chapter — Open for Business

Open on a rented workshop, an office, empty shelves, and a dispatch bay. No emergency, timed challenge, or director briefing. The first objective is “Ship your first order.” Reveal each control as it becomes useful. A tutorial mistake produces a hint and retry.

**Canonical fixture.** Figures are USD. The player and co-founder each contribute $25,000, receiving 50,000 ordinary shares apiece. Start at day 0. Purchase 200 crate kits for $6,000 cash on day 0. Assemble and deliver 200 crates at $65 each on day 7. Invoice on shipment and collect 30 calendar days later, on day 37. Pay $2,000 of operating payroll on day 14 and $1,000 rent on day 21. Payroll in this chapter is operating overhead. Assume materials are the sole inventory cost, and exclude tax, shipping costs, and depreciation from this fixture. The workshop is rented.

| Beat | Action and visual feedback | Expected state |
|---|---|---|
| Receive the keys | Click the office, meet Priya, confirm both founder deposits. Bank balance and contributed equity rise together. | Cash and equity $50,000 each. |
| Stock the shelves | Click the stockroom and purchase kits. Shelves fill as the bank balance falls. | Cash $44,000, inventory $6,000, income $0. |
| Make and ship | Click the bench, then dispatch. Show 200 kits moving into 200 finished crates and the invoice appearing in the office. | Cash $44,000, receivables $13,000, inventory $0, cumulative profit $7,000. |
| Advance to payroll | Inspect the calendar and advance to day 14. “Where is the customer’s money recorded?” Player selects a workshop location or an equivalent accessible control. | Cash $42,000, receivables $13,000, cumulative profit $5,000. |
| Pay rent and collect | Advance through day 21 and day 37. Animate money moving from customer invoices to bank. | Before collection cash $41,000 and receivables $13,000. After collection cash $54,000, receivables $0, cumulative profit $4,000. |

After the reveal ask “If the customer pays ten days later, which line changes first?” Expected reasoning: cash arrives later and receivables remain outstanding longer. Recognized sales and profit from the shipment are unaffected under the stated assumptions. Tutorial takes roughly 10–15 minutes.

## 4. Dashboard and simulated markets

Market series are fictional and dated in game time. Display the unit, effective date, last movement and source, such as supplier quotes, signed contracts, or the market bulletin. Start with a fixed canonical baseline and authored events so every result is reproducible. Optional alternate scenario seeds may vary bounded events after the canonical path is tested. A replay checkpoint keeps the same external shocks.

| Card | Data shown | Player decisions | Unlock |
|---|---|---|---|
| Cash and commitments | Eight-week cash forecast, cash floor, forecast assumptions, dated payroll, rent, invoices and collections; committed and optional items separately | Adjust deposits, terms, payment schedule, drawing the credit line | 1 |
| Costs and fuel | Resin or kit cost per unit, overhead, variable fulfillment cost, diesel per gallon, route miles and fuel efficiency | Combine routes, charge for shipping, renegotiate terms, hedge with a fixed supplier quote when offered | 2 |
| Demand and competition | Firm orders versus pipeline, promised dates, implied capacity use, dated competitor quotes, win/loss history | Negotiate volume, price, deadlines and deposits; compare demand cases | 2 |
| Rates and credit | Benchmark, quoted bank spread, effective borrowing rate, fixed/floating flag, reset dates, maturity, coverage and headroom | Borrow, refinance, move to fixed rate, retain reserve | 3 |
| Shareholders | Cap table, new versus secondary shares, cash entering company, investor terms, personal liquidity | Compare dilution and financing, negotiate, propose dividends or buybacks | 3 |
| Markets and valuation | Fictional public peers, market caps, net debt, beta, multiples, risk-free rate and equity risk premium; Relay Crate valuation range | Benchmark cost of capital, price a deal, reconsider bid or go/no-go | 5 |

An alert changes inputs in the model on its effective date. Clicking it opens before and after values. Example: diesel rises from $3.20 to $4.00 per gallon. A 300-mile route at 15 MPG rises from $64 to $80 in fuel expense. A 240-mile combined route costs $64 at the new price, before labor and any delivery-window impact. Forecasts expose whether inputs are committed, estimated, or unavailable. Show three scenarios only where useful. Never give the player certainty about unaccepted demand or future surprises.

## 5. Campaign specifications

Every chapter follows brief → predict → inspect or calculate → preview → commit → consequence → concept check. Before the first graded prediction, the dashboard exposes source inputs. After submission, reveal the worked calculation and allow counterfactual previews without mutating the live company. Follow-on events can change the forecast. Decision scoring uses what the player could see when making the choice.

| Chapter and trigger | Decisions and data shown | Carry-forward and check |
|---|---|---|
| **1. Open for Business.** Incorporation and first customer. | Walk the shop, stock materials, ship, pay bills, collect using the fixture above. | Cash, cumulative profit, shares, concept mastery. Check profit versus cash and what receivables mean. |
| **2. The Order That Is Too Big.** Grocer wants 1,000 crates in five weeks. | Quote $62 per crate, kit cost $29, outsource above in-house capacity of 200 units/week at $8 extra per unit, ask for 20% deposit, offer staged shipments, or decline. Normal customer payment at shipment + 45 days. Compare an eight-week schedule with receivable roll-forward, sources and uses, cash cycle, and external funding needed. Keep normal bills visible. If testing sustainable growth, show explicitly whether beginning or ending equity is the ROE base. | Carry signed quantities, due dates, cash and supplier commitments. Check why faster asset growth can create an external financing need. |
| **3. The First Backer.** Shop needs a second source of financing. | Compare a $120,000 bank line at benchmark + 4 percentage points, a $120,000 equity offer at $480,000 pre-money, and a smaller operating plan. Preview taxes, fees, fixed obligations and downside headroom. Show a frictionless capital-structure exercise before turning on taxes, expected distress, and information effects. | Debt terms or share issuance, board rights if agreed, post-money ownership and reserve. Check that 20% new ownership leaves the player with 40% if they previously held 50%, and that equity issuance brings cash into the firm. |
| **4. The Workshop Is Full.** Capacity constrains delivery. | Choose a second shift, outsource, or automate. Show apples-to-apples after-tax project cash flows, initial outlays, capacity, maintenance and salvage. Use the canonical project example in section 6 for a separate investment comparison. | Capacity, fixed costs, cash and capex. Check incremental versus sunk costs, and why rank exclusive projects by NPV when scale differs and funding allows. |
| **5. Rent by the Trip.** Customers ask for crate-as-a-service. | Trial a limited regional fleet, launch a full rental service or keep selling crates. Model fleet spending, collection cycles, utilization and maintenance. Infer asset beta from two fictional comps, relever at target leverage, and compare risk-appropriate WACC with a blanket hurdle. | Fleet, revenues, working capital, lease or maintenance commitments. Check why matching project risk matters and what happens when the discount rate increases. |
| **6. The Bad Quarter.** Collection delay and a defective batch. | Delay the largest dated customer payment by 28 days and add a $12,000 replacement outflow. Show current commitments, headroom and allowed remedies. Compare a line draw, partial asset sale, supplier extension offer, or dilutive bridge where available. If previously signed, enforce the stated credit covenant. | Cash, debt, capacity and founder ownership reflect the rescue. Check which remedies fix timing and which change economic value or who bears the downside. |
| **7. The Board Wants Its Money.** Post-crisis cash allocation. | Compare retained reserve, a scheduled ordinary dividend, a priced buyback, and a factory investment. When company cash is insufficient, use a chapter planning branch for payout practice independent of the live state. Apply a forecast cash floor to the committed decision. | Payouts and reserve, shares canceled in a repurchase, evidence used for board support. Check why raising earnings per share alone does not establish value creation. |
| **8. Buy the Missing Piece.** A wash-and-repair operator offers a sale. | Compare standalone FCFF value, present value of after-tax synergies net of integration, and financing effects from amortizing acquisition debt. Show an adjustable bid and partner alternative. Give credit for walking away from an excessive price. | Price paid, debt schedule, integration cost, assets and maintenance savings. Check why adding the same tax shield to WACC-based value would count it twice. |
| **9. The Growth Trap.** National account wants extended terms. | Compare full rollout, regional pilot, and regional focus. Use capacity, reinvestment, working capital, ROIC and WACC. Calculate break-even volume and examine how longer receivable terms change cash and valuation. | Capital committed, economics under downside demand, cash and residual optionality. Check why growth can lower value when returns fall below the cost of capital. |
| **10. The Millionaire Decision.** Buyer makes a defined enterprise-value offer. | Compare exit cash at closing against the base/downside/upside independent DCF. Convert operating EV to equity, deduct modeled fees and debt, and allocate proceeds under written share terms. Choose full sale or continue. | Millionaire outcome, solvency, money realized, retained stake and learning summary. Check whether company EV, shareholder equity, and founder proceeds differ and why. |

Branch design: A chapter unlocks by resolving its decision and reaching the next checkpoint. An earlier rejection changes its later premise or introduces a smaller version of the opportunity using the same concepts. Example: declining the grocer leaves a modest expansion problem from other signed clients, without pretending the grocer contract was won. If an obligation cannot be met, stop advancing at the missed due date and offer only modeled remedies. If all remedies are exhausted, show a resolution with a retry from the last safe checkpoint.

## 6. Finance engine and fixtures

### Ledger and time

- Store money as integer USD cents, amounts as integer units, rates as decimals at the model boundary, and game time as integer calendar days. Display clear annual, weekly, and per-unit labels. Forecast conversions use stated day-count conventions. For dated loan accruals use simple actual/365 unless the instrument specifies otherwise.
- Write balanced ledger transactions. Keep cash, receivables, inventory, operating assets, accrued liabilities, debt, contributed equity, and retained earnings reconcilable. Use aging schedules for invoices, not a single receivables total. Distinguish financing proceeds and payouts from income. Record customer deposits as cash plus a liability until shipment. Allocate kits and finished goods using tracked unit costs with the chosen weighted-average convention. Recognize sales and the related cost when the crates ship.
- On advancing a day, apply effective market events, settle due eligible inflows, then settle scheduled obligations in documented order. Show any same-day netting assumption in the rules. Plain payment dates are calendar dates. Partially settle only instruments that explicitly allow it. Prevent double-posting with stable transaction IDs. Report unpaid obligations rather than silently allowing negative cash.
- In forecasts, reuse the transaction rules on a copy of state with declared assumptions. Draws require opt-in unless the player previously selected an explicit authorized auto-draw policy. Skip dates without events in fast-forward but stop for decision events and failed obligations.
- For later corporate-tax fixtures use a configured scenario tax rate, no relief for loss periods unless a scenario explicitly models taxable offsets, and explicit depreciation and salvage assumptions. The valuation screen identifies where tax shields are assumed usable. Taxes and fees in a fixture can be zero by design.

| Concept | Model rule |
|---|---|
| Working capital and liquidity | Cash conversion cycle = inventory days + receivable days − payable days. Label all denominator conventions. Funding need comes from peak cash shortfall before financing relative to a named cash floor. Separate operating NWC used for FCFF from balance-sheet working capital. Cash, financial debt and taxes are excluded from operating NWC unless explicitly modeled otherwise. |
| Leverage and debt policy | Start with MM under explicitly frictionless assumptions. For trade-off exercises compute unlevered value + PV of usable tax shields − PV of modeled distress costs. Use contract-defined debt balances, covenant thresholds and EBITDA or EBIT coverage definitions. Negative or zero denominators get a clear undefined state. |
| Investment analysis | FCFF = EBIT × (1 − tax rate) + depreciation − capex − change in operating NWC, under the stated tax assumptions. Use only incremental flows for project decisions. Discount at period-consistent rates with time-zero flows undiscounted. Flag IRR ambiguity for multiple sign changes and show the NPV profile. Display simple payback separately. |
| Cost of capital | CAPM gives rE = rf + βE × ERP. Under zero debt beta and the chosen tax-adjusted leverage model, unlever peer equity betas with peer market D/E and relever with target market D/E. WACC uses market weights and after-tax cost of debt. Require a justified target mix. |
| APV | Discount operating FCFF at the unlevered rate and add the separately discounted financing side effects. In the authored amortizing-debt exercise, compute each eligible interest shield from opening debt, interest rate and tax rate. State the discount rate for shields and why the exercise uses it. Do not add shields again after using a tax-adjusted WACC. |
| Company valuation | Terminal value at year N = FCFF(N+1)/(r−g). Require r > g and discount from year N. Cross-check with peer EV/EBITDA multiples. Equity bridge = operating EV + excess cash + nonoperating assets − debt and other senior claims. Deduct any specified transaction fees at exit. Show timing and currency. |
| Growth and EVA | EVA = NOPAT − WACC × beginning invested capital for the stated period; compare incremental returns on new capital with its opportunity cost. Make reinvestment explicit in growth cases. Avoid crediting growth purely from a higher terminal growth setting. |

**Canonical calculation fixtures.** Use these as test cases and worked examples. Round only for display except cash postings, which round once to cents.

| Fixture | Inputs and expected output |
|---|---|
| Funding need | $20,000 opening cash, then $28,000 outbound, then $12,000 collected later, $5,000 cash floor → $13,000 peak funding need, then $1,000 shortfall to the floor before financing. |
| Dilution | $120,000 invested at $480,000 pre-money. 100,000 existing ordinary shares at $4.80 implied per share. Issue 25,000 shares. Investor holds 20%, original CFO goes from 50% to 40%. |
| NPV versus IRR | A = −$20,000 now, +$28,000 in one year. B = −$80,000 now, +$102,000 in one year. At 10%, A IRR 40%, NPV about $5,455. B IRR 27.5%, NPV about $12,727. For exclusive feasible choices with equal risk, B adds more value. |
| CAPM and WACC | Risk-free rate 4%, ERP 6%, equity beta 1.25 → equity cost 11.5%. Equity weight 70%, debt weight 30%, debt cost 8%, tax 25% → WACC 9.85%. |
| Debt and APV | $100,000 opening debt, 8% interest, 25% tax, $50,000 year-end principal repayments for two years. Shields $2,000 and $1,000. At an explicit 8% shield discount rate, PV about $2,709.19. |
| Terminal value | Year-5 FCFF $240,000, WACC 10%, g 3%. Year-6 FCFF $247,200, year-5 terminal value about $3,531,429, time-zero terminal PV about $2,192,739. |
| Founder wealth | $3M operating EV plus $250,000 excess cash less $500,000 debt gives $2.75M equity value. At 40% ordinary ownership with no preferences, CFO stake is $1.10M before fees or personal taxes. On a full cash sale credit proceeds and reduce retained stake to zero. |

### Required scenario data authored during implementation

Use the numbers above where fixed. Flesh out the later chapter contracts, dated cash flows, unit economics and loan terms as self-contained scenario fixtures. Every graded answer must come from those fixtures through the shared engine. Include viable and stressed branches with explicitly documented thresholds. Validate them before treating later chapters as content-complete.

Opening conventions carry through automatically. Determine each later chapter’s event day from its predecessor’s unlock rule, then persist every scheduled date. Do not erase the outstanding contracts or cash balance at a chapter boundary. A training problem may use its own stated assumptions when it is visibly detached from the live business.

### Scenario anchors for later chapters

Use these inputs to initialize the main choices. Figures in this table are design baselines to balance during implementation. Treat each capex or outlay as a dated cash event, subject to actual available funding. User choices may change quantities, actual cost, or timing. Training previews use the quoted baseline and can be inspected even when the live company cannot afford it.

| Chapter | Baseline quotes or constraints | Outcome rubric focus |
|---|---|---|
| 2 | Deliver up to 1,000 units by day 35 after signing. Kits are reserved on signing and paid 14 days after delivery from supplier. Customer deposit, if accepted, is credited to the final invoice. Staging allows two lots of 500 at days 21 and 35 with separate invoices. | Contribution after fulfillment costs, delivery feasibility, shortfall under a 14-day collection delay. |
| 3 | Bank line has a $1,500 setup fee, quarterly interest at benchmark + 4 points, $120,000 maximum principal, and a one-year review. Start the benchmark at 4%. Test monthly trailing interest coverage at 2.0× using trailing-period EBIT and interest with matching dates. Apply only after one complete quarter of history and positive interest expense. Quote ordinary-share equity with one board observer right. | Funding adequacy, debt service feasibility, flexibility and ownership under the same operating plan. |
| 4 | At steady demand, an automation quote costs $110,000 upfront, adds 200 units/week and saves $3 per unit produced on the line. An added shift costs $12,000 upfront, adds 120 units/week and costs $1,100 weekly while enabled. Outsourcing adds a variable $8 per unit and is subject to a 100 unit/week cap. Compare a 3-year horizon and show volume and fixed-cost assumptions. | Incremental NPV, actual ability to fund the plan, downside demand and capacity. |
| 5 | Pilot 400 rental crates at $30 per crate deployed, price per trip $8, variable service cost $2.50 per trip, 24 possible trips per year, base utilization 65%, downside 40%. Full launch is 2,000 crates with a $45,000 setup cost. Use a five-year horizon and explicit fleet replacements. | Project NPV at the justified rate, liquidity, break-even utilization. |
| 6 | Delay the largest scheduled eligible receipt, or use the next signed invoice if none is due. Replacement cost resolves the quality failure and preserves the underlying contract. Offer supplier extension of 21 days for a stated surcharge, subject to eligible unpaid bills. Quote bridge equity with its priced dilution before commit. | Payroll and supplier payments, covenant cure, next eight weeks of liquidity. |
| 7 | Offer a $25,000 ordinary dividend, a $25,000 buyback at the quoted price, or retain. The factory investment has a separate visible funding need. For ordinary cash distributions allocate by current ownership. In the buyback preview identify which shareholders tender and which shares are canceled. | Remaining reserve, repurchase price relative to fair value, return on available reinvestment. |
| 8 | Repair network asks $350,000 EV. Training case standalone FCFF starts at $34,000 next year, grows 2% annually in perpetuity at an 11% unlevered cost of capital. Model $13,000 annual after-tax synergies in years 1–5, $28,000 integration at close and the section 6 debt exercise as the financing fixture. Live case can also choose a service partnership without acquisition. | NPV at the quoted bid, peak liquidity, sensitivity to lower synergies. |
| 9 | Full rollout adds $450,000 expected annual sales at steady state, with an upfront fleet and facility outlay of $180,000 and 60-day collection. Use an explicitly labeled 25% contribution margin before $55,000 incremental fixed overhead. The pilot uses 25% of demand and fleet capex, with separately stated overhead and up-front costs. | Compare incremental ROIC and WACC, liquidity under delay, capacity to expand when demand is proven. |
| 10 | Third-party quote equals 6.0× adjusted trailing EBITDA, subject to an explicit positive earnings and diligence condition. Treat this as a fictional offer rule. If ineligible, show the current stand-alone valuation and take the hold path. Exit fees are 2% of quoted operating EV. | Founder wealth, sensitivity to WACC and growth, actual exit cash and remaining risk. |

## 7. Learning and outcome scoring

- **Outcome score 0–100 per chapter.** Use a chapter rubric published before commitment. Default weights: 50 points for objective outcome, 30 for obligations and feasibility, 20 for robustness in the disclosed downside. Each chapter must define what earns full, partial, or zero credit. For example, Chapter 2 can score expected incremental contribution, signed delivery commitments within capacity, and whether the plan meets its cash floor during an explicitly shown collection delay. Declining a bad opportunity is a valid outcome. Report the component scores without implying that profit alone was the goal.
- **Concept score.** Use two short checks per chapter after the tutorial, one before the reveal and one transfer question after. Support number with units, click-the-chart, choose-a-reason, and two-step prediction. First-attempt accuracy and mastered-after-retry are tracked separately. Numeric practice uses question-specific tolerance, default ±1% or one displayed unit, whichever is larger, with strict checks where a categorical or exact result is expected. Debrief clearly identifies assumptions and intermediate steps. A wrong answer unlocks a hint and retry without blocking access to later material.
- **Surprises.** Keep the realized effect in cash and performance. Compare the action against alternatives under the same shock. Random events cannot retroactively change whether a calculation or sensible expectation was correct from information available at commit time.
- **End-of-run.** Show company outcome cards for solvency, value and founder wealth alongside the learning map. Offer chapter replays where mastery is weak. A replay never overwrites the original run without an explicit choice.

## 8. Build architecture and delivery

Recommended starting point is a static TypeScript browser app with React and Vite. Existing repo conventions take precedence. Use a pure domain reducer, declarative scenario data, and a separate UI layer. Keep market inputs and course calculations local. Add charting with accessible tables. No account or server is needed.

| Layer | Responsibilities |
|---|---|
| Domain | Double-entry posting under the hood, dated events, cash forecasting, covenants, cap table, investment/project valuation, score calculation |
| Scenario | Stable chapter, event, action and check IDs; options, prerequisites, default assumptions, dated offer terms, authored shocks and unlocked advisors |
| Persistence | IndexedDB save slots with schema version, run ID, checkpoint, seed, committed action IDs, log, mastery and settings. Save atomically after committed actions. Export and import versioned JSON. Validate and migrate before replacing an active slot. Keep a last verified checkpoint. |
| Presentation | Scene with responsive hit targets, accessible dashboard cards, journal highlights, drawer, advisor log, decision previews, timeline, chapter map and results |
| Assets | Size- and format-checked manifest. Every location has a text label and fallback. Scene hotspots are positioned relative to the art canvas and tested at each breakpoint. |

Domain state should track player profile, time, market, cash and ledger, invoices, stock, orders, loans, investments, shareholders, decisions, queued events, and learning records. Candidate actions include confirmCapital, buyMaterials, manufacture, ship, quoteOrder, acceptTerms, fund, commitDecision, submitCheck and advance. Reject invalid actions with a reason. Preview calls must be side-effect free. Disable duplicate commit in the UI and enforce action idempotency in the reducer. Evaluation runs must not advance the canonical seed or be saved as player actions.

### Build order and acceptance

1. **Playable opening.** Start, save, and resume on a laptop. The five tutorial beats reconcile to the fixture. Player can open the dashboard and advisors, answer both visual checks with the mouse or keyboard, and reach Chapter 2. Check failed and interrupted saves and repeated commits.
2. **Operating and financing chapters.** Chapters 2–3 and 6 run on the same ledger. Verify working capital under collection delays, rate resets, coverage, equity dilution, and at least one viable rescue plus one real failure path. Replaying retains the shock dates and leaves the active run intact.
3. **Investment and valuation.** Complete chapters 4–5 and 7–10. Verify finance fixtures, valuation range, no double counting, time-consistent interest/discount rates, and branch-sensitive founder proceeds. Complete a profitable equity-financed run, a debt-financed run that survives stress, and a run whose exit falls short of $1 million.
4. **Final art and usability.** Swap in approved assets, check layer alignment and hit targets, and test keyboard, text alternatives, zoom, reduced motion, 1024×768 and 1440×900 layouts, and Chromium/Safari/Firefox. Have a first-time player complete the opening without verbal instructions. Check that the dashboard helps the decision before showing the formula answer.

## 9. Artwork brief and integration

### Direction for approval

**Recommended:** an original retro isometric pixel-art workshop with crisp silhouettes, warm industrial materials, teal reusable crates, and amber task highlights. Pair it with clean, modern chart typography in the browser. Use city-builder-style environmental storytelling through objects, advisors, and an expandable map. Give the workshop, advisor frames, typography, and control layout their own identity.

**Alternative:** hand-painted isometric illustration with soft industrial textures and expressive illustrated portraits. Keep the same camera and production manifest.

### First production batch

| Asset handle | Deliverable | Requirements |
|---|---|---|
| workshop-start | Opening cutaway, 1600 × 1000 target, opaque master | Fixed elevated three-quarter isometric camera. Clear office upper left, stock shelves upper right, production bench near center, and dispatch/lane lower right. Keep the floor in neutral tones so interactive sprites read clearly. No words, numbers, charts or UI embedded. |
| advisor portraits | Priya, Mateo, Elena, Sam, Jordan as individual 512 × 512 transparent masters | Readable at 48 px. Shoulders and face with consistent scale and light. Priya in a plum cardigan, Mateo in navy workwear, Elena with a warm ochre jacket, Sam in a charcoal blazer, Jordan in olive. Consistent head placement for clipping inside an accessible DOM button. |
| opening prop pack | Crate, stack of crates, kit pallet, workbench, invoice clipboard, local delivery van as transparent individual sprites, 256–512 px targets | Common perspective with the scene. Keep consistent base footprints, lighting and edge treatment. Leave transparent margin for registration. DOM shows exact quantities. |

### Later production batch

| Asset handle | Deliverable | Requirements |
|---|---|---|
| workshop-growth | Expanded production floor and yard, same viewpoint as opening | Retain 4 common location anchors to help players reorient. Show added automation and dispatch lanes. |
| workshop-network | Mature warehouse and fleet depot variant | Reuse opening visual language, expand scale, include space for repair/wash assets, and keep the key work areas distinguishable. |
| expansion props | Automated line, fleet van variation, damaged crate, repair station, loading ramp | Reuse sprite scale and lighting. The engine determines placement and condition. |
| title image | Relay Crate workshop exterior with the recognizable van and crate silhouette | Landscape composition with space for a DOM title. No embedded lettering or brand mark. |

Generate one opening view and a portrait sample first after style approval, then use those as visual references for the rest. Delivery masters should be original PNGs with clean alpha where specified. Optimize WebP exports for runtime and preserve the master PNGs. Use individually named files and consistent anchor coordinates. Character art, props, and environments are decorative layers. All text, icons for actionable alerts, clickable regions, chart lines, tooltips, and dynamic numbers are rendered in code.

### Asset manifest shape

- Base scene keys: `workshop-start`, `workshop-growth`, `workshop-network`.
- Stable location IDs: `office`, `stockroom`, `production`, `dispatch`, `fleet-yard`. Final hotspots are authored against approved artwork using normalized coordinates and tested visually.
- Folder layout: `assets/scenes/`, `assets/advisors/`, `assets/props/`, `assets/title/`. Lowercase kebab-case filenames. Flag alpha, native width and height, camera family, usage, and alternative text/fallback in the manifest.
- Maintain the art review boundary here. This specification and its placeholder integration can be implemented immediately. Detailed illustrations are a separate approved batch.

## 10. Course coverage and source notes

| Course block | Where it is practiced |
|---|---|
| Financial statement analysis, operating ratios, sources and uses, financing forecasts, cash-cycle and sustainable-growth analysis | Chapters 1–2, ongoing dashboard and crisis |
| MM, taxes, distress, asymmetric information, agency, capital-structure trade-offs and payout policy | Chapters 3, 6 and 7 |
| Investment metrics, free cash flow, CAPM, WACC, APV and deal evaluation | Chapters 4–5 and 8 |
| Firm valuation, terminal value, multiples, equity bridge, growth and EVA | Chapters 7–10 and final debrief |

Reference material in the project folder includes the 15.414 financial statement and forecasting lectures, the capital structure and asymmetric information handouts, Investment Decisions, Free Cash Flow, WACC/CAPM/APV, Company Valuation, and the three sample finals with solutions. Use those for course terminology and optional original practice calibration. All company names, characters, numeric game fixtures, and decisions above are original learning scenarios.
