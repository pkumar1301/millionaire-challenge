# Millionaire Challenge
## Game design and implementation specification

**Audience:** MIT Sloan 15.414 Financial Management classmates  
**Format:** Solo, laptop-first browser game, playable over several sessions  
**Campaign:** One company, ten chapters, roughly 3–4 hours before transfer assignments and the practice final  
**Player:** Co-founder and CFO of Relay Crate, a maker of reusable insulated crates for food producers  
**Revision:** Exam-readiness edition. Approved art for Chapters 1–6 is provided in the Claude build pack.

### Brief for Codex

Build a playable simulation with the opening tutorial and first guided-to-independent practice sequence as the first executable milestone. The primary educational outcome is independent open-book exam performance. Section 11 defines the learning progression, mock final and course conventions. Extend the same engine and save state through all ten chapters. Use the approved first-six-chapter artwork, placement manifest and companion build handoff where provided. The player can trace every grade or chart to its assumptions and calculation.

Use original fictional data throughout. Match the course concepts and practice progression. Keep case packets and the sample-final answer keys out of the game bundle.

## 1. Experience and success conditions

The player opens a workshop, takes orders, raises capital, invests in capacity, manages a crisis, and finally compares selling with continuing independently. Decisions carry forward through cash, commitments, capacity, debt, ownership, and reputation. Later chapters inherit the consequences of the player’s previous choices.

- **Business outcome:** meet payroll and contractual cash obligations, preserve a viable operating plan, and grow the player’s founder proceeds plus remaining stake value to at least $1 million before personal taxes.
- **Learning outcome:** progress from worked, interactive scenarios to two independent projects per skill and a fresh open-book practice final. Track readiness separately from company performance.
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
| Cost of capital | CAPM gives rE = rf + βE × ERP. Use the course’s weighted market-value beta convention in Section 11. Unlever at peer market leverage and relever at target market leverage with the stated debt beta. WACC uses market weights and after-tax cost of debt. Require a justified target mix. |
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
- **Concept score.** Use short checks within chapters and the guided, independent and transfer assignments in Section 11. Track independent readiness separately. Support number with units, click-the-chart, choose-a-reason, and two-step prediction. First-attempt accuracy and mastered-after-retry are tracked separately. Numeric practice uses question-specific tolerance, default ±1% or one displayed unit, whichever is larger, with strict checks where a categorical or exact result is expected. Debrief clearly identifies assumptions and intermediate steps. A wrong answer unlocks a hint and retry without blocking access to later material.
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

### Visual direction and future work

Use the approved bright retro isometric workshop and live-action-style advisor portraits in the Claude build pack. The pack handoff supersedes the earlier asset concept rows below for the first six chapters, including roster, expression states, actual dimensions, filenames, and artwork coordinates. Keep chart typography modern and readable.

The following original asset concept rows are informational for future chapters.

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

For future scenes, use the approved starting scenes and advisor assets as references. Delivery masters should be original PNGs with clean alpha where specified. Optimize WebP exports for runtime and preserve the master PNGs. Use individually named files and consistent anchor coordinates. Character art, props, and environments are decorative layers. All text, icons for actionable alerts, clickable regions, chart lines, tooltips, and dynamic numbers are rendered in code.

### Asset manifest shape

- Base scene keys: `workshop-start`, `workshop-growth`, `workshop-network`.
- Stable location IDs: `office`, `stockroom`, `production`, `dispatch`, `fleet-yard`. Final hotspots are authored against approved artwork using normalized coordinates and tested visually.
- Folder layout: `assets/scenes/`, `assets/advisors/`, `assets/props/`, `assets/title/`. Lowercase kebab-case filenames. Flag alpha, native width and height, camera family, usage, and alternative text/fallback in the manifest.
- Use the supplied manifest for Chapters 1–6 and document new scene registrations for later artwork.

## 10. Course coverage and source notes

| Course block | Where it is practiced |
|---|---|
| Financial statement analysis, operating ratios, sources and uses, financing forecasts, cash-cycle and sustainable-growth analysis | Chapters 1–2, ongoing dashboard and crisis |
| MM, taxes, distress, asymmetric information, agency, capital-structure trade-offs and payout policy | Chapters 3, 6 and 7 |
| Investment metrics, free cash flow, CAPM, WACC, APV and deal evaluation | Chapters 4–5 and 8 |
| Firm valuation, terminal value, multiples, equity bridge, growth and EVA | Chapters 7–10 and final debrief |

Reference material in the project folder includes the 15.414 financial statement and forecasting lectures, the capital structure and asymmetric information handouts, Investment Decisions, Free Cash Flow, WACC/CAPM/APV, Company Valuation, and the three sample finals with solutions. Use those for course terminology and optional original practice calibration. All company names, characters, numeric game fixtures, and decisions above are original learning scenarios.

## 11. Exam readiness and assisted practice

This specification governs assessment and instruction for Millionaire Challenge. Implement it alongside the main design, using the course-aligned valuation conventions below. The game is complete when a learner has practiced every exam skill and can solve fresh mixed problems independently using open-book resources. Campaign wealth and exam readiness are separate results. The scores are practice benchmarks, not predictions of the course grade.

### 1. Three attempts at each skill

| Stage | What the student does | What the game provides |
|---|---|---|
| 1. Guided scenario | Read an exhibit, choose an input, perform one step, predict its effect, and make a decision. | Priya or the relevant advisor highlights the exhibit and explains the idea in one or two sentences. Show a worked step, then ask the student to do the next step. A mistake opens a specific hint and retry. After two unsuccessful attempts, offer the complete worked solution and immediately ask a fresh short question. |
| 2. Independent project | Solve a comparable project on their own and justify the CFO recommendation. | Exhibits, spreadsheet-style scratchpad, calculator, and the Formula Book. A short list of deliverables is visible. Scenario-specific hints and the worked solution appear after submission. A learner who needs support may switch to a guided retry, which preserves the independent first attempt. |
| 3. Independent transfer project | Diagnose which method applies in a different business decision. Submit calculations and a brief recommendation. | Same open-book resources. No method, selected cells, prefilled formulas, or answer reveal before submission. Show the rubric and a fully worked solution afterward. |

Schedule transfer projects at least one chapter later or in the next session as a saved board assignment. Projects live in the campaign world but use their own immutable exhibits where comparison across students matters. A wrong answer cannot drain operating cash or block access to later instruction. The completion map makes unfinished transfer projects visible.

Change one or two economically meaningful variables across variants rather than changing every number. Examples: delayed customer collection versus a deposit; fixed debt versus target leverage; positive versus negative change in working capital; growth perpetuity versus exit multiple; isolated investments versus a combined project with synergies. Include one irrelevant comp or nonincremental expense in advanced exhibits when appropriate. Save the variant on first view; allow a different, verified variant on retry. The Formula Book uses general examples distinct from the current project. Consulting it carries no penalty.

### 2. Coverage and placement

| Exam skill | Guided scenario | Independent project | Transfer project |
|---|---|---|---|
| Statement reading, operating ratios, cash cycle, sources and uses | Ch. 1 first order and ledger walkthrough | Ch. 2 supplier and retailer exhibits, identify cash uses and calculate collection/payable periods | Ch. 6 inventory-light service contract, compare its cash cycle with the workshop |
| Minimum cash, pro forma funding, ROA/ROE, sustainable growth, net assets | Ch. 2 first forecast with partially completed pro forma | Ch. 3 independently complete a funding plug and compare liabilities/assets with debt/value | Ch. 6 growth and funding memo. Compare asset growth with sustainable growth under stated assumptions and explain leverage effect. |
| MM, tax shields, distress, cost of debt and equity, payout, financing under asymmetric information | Ch. 3 lender offer with one friction introduced at a time | Ch. 6 choose a restructuring and explain the downside | Ch. 7 evaluate debt-funded repurchase claims and book vs market leverage. Check alternatives such as staging, retaining cash, and improving disclosure. |
| Incremental FCF, risk-appropriate NPV/IRR, fixed overhead, depreciation, tax credits, initial and ongoing working capital | Ch. 4 coached capacity proposal | Ch. 5 own-vs-rent crate fleet investment using a supplied appropriate hurdle | Ch. 9 national expansion with a one-time grant/tax credit, a fixed overhead allocation, and delayed collections |
| Comp selection, unlevering and relevering, CAPM, after-tax WACC | Ch. 5 guided rental-fleet comparison | Ch. 8 stand-alone wash network with a distractor comparable | Ch. 9 independent discount rate for an expansion project whose risk differs from the firm. Analyze the effect on investment if corporate WACC is imposed. |
| DCF, terminal timing, multiples, EV to equity and price/share | Ch. 5 separate advisor valuation lab | Ch. 8 independently estimate standalone target value | Ch. 10 estimate Relay Crate equity and offer value per share with different terminal assumptions |
| APV, financing side effects, complementary investments, acquisition synergies | Ch. 8 coached side-deal example separate from the independent standalone valuation | Ch. 9 evaluate two complementary facility investments as separate projects and together | Ch. 10 a buyer offers deferred financing and plant synergies. Price the operating case and financing effects separately under stated risk assumptions. |
| Economic value added and value-creating growth | Ch. 7 explain a reinvestment choice | Ch. 9 compare incremental return with cost of capital | Final mixed case: reconcile rapid revenue growth with lower equity value using reinvestment and the return spread. |

The mock also samples short “true, false, or uncertain” claims with justification, risk-free rate maturity choice, negative NWC, fixed versus floating rates under a specified inflation scenario, and a staged investment or expansion option. Surface these as 2–4 minute board questions throughout the campaign. Define the cash-cycle denominators, leverage measures, ROE basis, timeline, and cash classifications for each exhibit. In a prompt that asks students to infer assumptions, grade the stated method and interpretation.

### 3. Course-aligned Formula Book and conventions

Keep the Formula Book reachable from the workshop, all practice stages, and the mock. Support searchable cards, bookmarks, the player's own notes, and a calculator or blank spreadsheet scratchpad. A card contains a formula, when to use it, what each input means, and one unrelated example. Do not populate the current case's worksheet from it.

- The recitation's four-step valuation workflow is FCF → appropriate discount rate → terminal value → EV-to-equity and per-share bridge. Guide it in the first case. Students reconstruct it themselves in later cases and explain where financing belongs.
- **Use the course's market-value-weighted beta convention in default teaching and grading.** Unlever at each comparable's leverage using βA = (D/V)βD + (E/V)βE. Relever using βE = βA + (βA − βD)D/E at the target. State the debt beta; use zero when instructed, use a specified nonzero value when provided. Put corporate tax in the after-tax debt term of WACC. Do not blend this method with a tax-adjusted relevering formula.
- Show both EBIT and EBITDA paths to unlevered FCF. Exclude interest from operating cash flows with WACC. Count only incremental overhead, treat a usable one-time tax credit in its actual period, and subtract ΔNWC even when it is negative. Distinguish retained operating cash from excess cash.
- For terminal value, state the valuation date, last explicit forecast period and first terminal cash flow. Discount the terminal value from the end of the last forecast period. Do not repeat the first terminal cash flow in the explicit forecast. Label enterprise-value multiples and cash/debt adjustments.
- APV combines unlevered operating value with separate financing effects. Match shield discounting to the stated policy. The recitation uses the asset rate for constant debt-to-value and the debt rate for a fixed debt schedule under its stated risk assumptions. Avoid subtracting interest inside operating FCF or counting the same tax shield twice.
- For sustainable growth, match the retention and ROE convention given in the question. An independently authored exercise can use beginning equity and retained earnings divided by beginning equity under a constant leverage/asset intensity policy. State assumptions rather than silently applying a formula to a different basis.

### 4. Acceptance fixture — one learning sequence

Use these original numeric fixtures as content tests. Years are end-of-year cash flows, with all listed initial outlays at time zero. Use full precision in intermediate calculations. Dollar amounts are in thousands throughout.

#### Stage 1: Guided pilot

A crate rental pilot requires 36 in equipment and 4 in initial operating NWC. Year 1/2 EBIT is 16/18, depreciation 8/8, capex 4/4, and ΔNWC 2/1. Tax is 25%. A pure play has 1.20 equity beta, 25% market debt/value and debt beta 0. The pilot targets 25% debt/value, 6% debt cost, 4% risk-free rate and 6% ERP. At year 2 use perpetual 2% growth in calculated year-2 FCF.

1. Highlight time-zero outlays and walk through `−36 − 4 = −40`.
2. Coach the learner through year 1, then ask them to build year 2. Expected FCF is 14.00 and 16.50.
3. Let the learner highlight peer D/V and target D/V as distinct inputs. Expected asset beta 0.90, equity beta 1.20, cost of equity 11.20% and WACC 9.525%.
4. Have the learner place terminal value on the timeline. Expected time-2 terminal value about 223.65 and project NPV about 172.98. Show that the large terminal contribution demands sensitivity testing.

#### Stage 2: Independent investment memo

A service hub requires 90 in equipment and 12 in initial NWC. The two explicit years have EBIT 20/26, depreciation 10/10, capex 6/8, ΔNWC 3/4, and year-1-only usable tax credit 5. Use 25% tax. The risk-matched peer has equity beta 1.50 and 20% market debt/value. Peer and project debt beta are zero. Project target debt/value is 40%, rate on project debt is 7%, long risk-free rate is 4%, and ERP is 5%. Value the continuing project using an exit multiple of 3.0× year-2 EBITDA at the end of year 2. The firm will sell the project for this enterprise value without separate NWC recovery.

Answer key, after submission: EBIT already reflects the stated depreciation; time-0 FCF −102; FCF 21/17.5; βA 1.20; βE 2.00; rE 14%; WACC 10.50%; terminal EV 108; NPV about 19.79. Learner writes a two-sentence recommendation, noting sensitivity to the exit multiple.

#### Stage 3: Independent board transfer

A smaller wash-and-repair target has positive year-1 and year-2 unlevered FCF of 42 and 45. At year 2, value the subsequent cash flows at 2% perpetual growth and 11% appropriate WACC. The quoted purchase price is 450 on an enterprise basis. Excess cash of 20 and debt of 80 convert standalone EV to equity. There are 100,000 ordinary shares. Buyer-specific integration costs 15 now and incremental after-tax synergies are 8 per year for three years, with the same stated risk as the target. Ask whether the buyer should accept, what the standalone equity/share is, and the maximum enterprise price under these assumptions.

Answer key, after submission: year-2 TV 510; standalone EV about 488.29; standalone equity about 428.29; per share about $4.28; PV of synergy net of integration about 4.55; maximum enterprise price about 492.84; base-case incremental buyer value at the quote about 42.84. A valid recommendation also notes how financing, downside or integration risk could change the negotiated price.

#### Early-game acceptance fixture — three liquidity decisions

All amounts are in thousands. Present these as separate projects attached to campaign chapters 2, 3 and 6. They use the same analytical skill with different evidence and choices.

| Stage | Exhibit and student task | Reveal and expected result |
|---|---|---|
| Guided | Begin with 16 cash and a 5 floor. Pay a supplier 18 in week 1 and payroll 6 in week 2. Collect 22 in week 3. Coach the student through week 1, then ask them to identify peak borrowing and whether a line capped at 10 is sufficient. | Pre-financing cash path −2, −8, 14. Peak borrowing 13 in week 2, leaving a 3 gap to the reserve under the offered line. Show the trough on the calendar. |
| Independent | Begin with 22 cash and an 8 floor. Pay 16 in week 1, receive a customer deposit of 8 and pay 17 in week 2, then collect the remaining 18 in week 4. A bank line caps at 9. Assume same-week deposits are available before bills. Decide whether financing covers the plan and find the shortfall if the deposit slips until week 3. | With timely deposit, trough −3 and peak borrowing 11. Without deposit in week 2, trough −11 and peak borrowing 19. A 9 line leaves gaps of 2 and 10, respectively. Ask for a concrete adjustment to restore headroom. |
| Independent transfer | Forecast a balanced date-end balance sheet. Assets include 10 minimum cash, 34 receivables, 24 inventory and 52 net fixed assets. Sources before a new loan are 26 payables/accruals, 14 existing debt and 63 closing equity including retained earnings. Ignore circularity. Calculate the new financing needed, then test a 7 reduction in inventory with sales and all other inputs fixed. | Assets total 120, sources 103, funding plug 17. With inventory lower, assets are 113 and loan need is 10. Explain why the balance-sheet plug and the intra-period cash trough answer distinct questions. |

### 5. Open-book practice final

After Chapter 10, open a fresh two-part board assessment. A student can start it from the learning map independently of the campaign balance. Build at least two authored, difficulty-matched forms for retesting. Do not show prepared answers, process cues or advisor feedback until submission. Show the full solution, including acceptable alternate approaches, after the student submits or ends the mock. Default untimed for accessibility; offer an optional practice timer with a configurable suggested duration. The actual exam duration and permitted external resources must come from instructor guidance before labeling them as such.

| Section | Points | What to test |
|---|---:|---|
| Cash, financing and conceptual reasoning | 40 | Pro forma/financing gap (12), ratios/cash cycle/net assets (8), growth/EVA (8), financing and project-risk claims with justification (12) |
| Integrated valuation and recommendation | 60 | Comparable choice, assumptions and WACC (18), FCF schedule (16), terminal value and discount timing (10), EV/equity/price or NPV and explicit recommendation (12), interpretation/sensitivity (4) |

For valuation, present a supplied fallback discount rate on downstream parts where the question intends independent grading. Allow explicit follow-through credit when correctly applying a student's prior value to a later part. Apply penalties to the original mistake once. Use a rubric with separate numeric, method, timing, evidence and recommendation fields. A recommendation may be graded by explicit claim and rationale selections plus optional written working, avoiding fragile keyword grading. Show rounding tolerance and accept equivalent units. Preserve first-attempt result, assisted completion, retest and independently solved separately.

Proposed in-game readiness benchmark: at least 80/100 overall, 70% in each section, and completed independent transfer checks across the core topic clusters. Flag specific gaps such as cash-cycle denominators, WACC inputs or terminal-value timing. Offer a short guided refresher and a fresh retest form. Allow students to finish the campaign at any learning level and resume practice later.

### 6. Implementation and verification

- Represent practice separately from company state. Record skill ID, project and variant IDs, stage, submitted assumptions and intermediate quantities, hint usage, score components, and completion timestamp. Seeded choices remain stable on reload. Preserve onboarding and original chapter saves when migrating.
- Keep helpers available offline. Do not make a student's exam simulation depend on live market data or external services. Use instructor materials to align the skills, not as bundled questions or answer keys.
- Test the guided and independent paths for each skill family, including a novice struggling on the first step, a correct independent answer, a correct method with arithmetic error, and a retest variant after failure.
- Verify the mock can be completed with the Formula Book and scratchpad only. Confirm no guided annotations leak into independent projects, all solutions reconcile, retests differ meaningfully, and finance results carry through independently of the game outcome. Ask a classmate new to the topics to complete guidance and attempt a transfer project before tuning the readiness benchmark.

### Source alignment

The Dec. 4 valuation recitation (slides 3–8 and 13–14) supplies the valuation workflow, beta method, financing treatment, terminal timing and emphasis on independent timed practice. Sample Final I and solutions inform the cash cycle, deleveraging, DCF and expansion-option tasks. Sample Final II and solutions inform short explanations, comparable selection, standalone acquisition value and synergies. Sample Final III and solutions inform the pro forma, sustainable growth, leverage and EVA checks and the tax-credit investment case. Topics, datasets, fixtures and assessment weights above are original game design.
