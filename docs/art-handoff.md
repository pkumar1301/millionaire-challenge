# Millionaire Challenge — First Two Hours

Build the playable Chapters 1–6 of Millionaire Challenge, a solo laptop-first financial management simulation. The main design is in `Millionaire_Challenge_Design_v2_Exam_Readiness.md`. Read this handoff and `asset-manifest.json` alongside it. Use Section 11 of the design for instruction, course conventions and assessment. Use this handoff for the approved visual assets. Implement the guided-to-independent progression in the first playable milestone. Chapters 7–10 and the open-book mock continue the campaign after the artwork covered by this pack. The first six chapters are approximately two hours at the intended first-play pacing. The remaining chapters are described in the design for continuity.

## Visual implementation

Use the pixel-art workshop as the main interactive surface. Render the board, text, dialogue, charts, forecast values, controls, and hotspot labels in the application. The image in `reference/gameplay-direction.png` is a layout and palette reference. Its example graph and displayed UI values are illustrative. Actual values come from the simulation and opening fixture. The photographic advisors appear in a separate dialogue window in front of the workshop. Keep their expression images sharp and visibly larger than their resting toolbar portraits.

The scene and prop atlases ship as PNG assets. The manifest records normalized location anchors and frame rectangles in source pixels, measured from the top-left. To show a frame without slicing the file, size the containing box to the frame aspect ratio, scale the full source image proportionally and offset it by the source rectangle. An equivalent implementation can export frame rectangles as separate files at build time. Use the manifest label to describe a decorative image only where it adds information. Buttons and chart controls need their own accessible names.

- Use `object-fit: contain` for the scene. Position all scene overlays within the actual displayed image bounds, including any letterboxing. Provide a mirrored keyboard-accessible list of locations.
- Pixel scenery and props can use pixelated rendering when enlarged. Use ordinary interpolation for the photographic advisors. Do not use a single image scaling rule globally.
- Icons support labels. Keep cash and the next payment visible on narrow laptop screens. Tie highlights and sprites to the state of the ledger, production queue and invoices.
- Keep advisor dialogue to a sentence or two, an expression and a link to a relevant dashboard card or location. Never make a player rely on the expression to understand a risk or a decision.
- Values and dialogue below are interaction examples. Render the applicable date, cash gap and threshold from the live model.

## Final advisor roster

| ID | Role | Introduction | What they react to |
|---|---|---|---|
| priya | Finance controller | Chapter 1 | Cash runway, invoice aging, accounting effects, funding, and financial trade-offs. The player remains the CFO. |
| elena | Sales lead | Chapter 1 | New demand, pricing, delivery promises, customer terms, competitor quotes. |
| maya | Supply chain lead | Chapter 1 | Supplier terms, inventory, inbound materials, fuel and outbound freight. |
| mateo | Operations lead | Chapter 1 | Staffing, capacity, equipment, product quality and shop execution. |
| sam | Banker | Chapter 3 | Rates, borrowing terms, covenant tests and waivers. External advisor. |
| jordan | Shareholder representative | Chapter 3 if equity is raised, or later during shareholder/board events | Dilution, growth, distributions and financial returns. For a debt-only path, never imply Jordan owns shares. |

All six characters have **normal, happy, concerned, angry, panicked, crying** frames. Default to normal. Let one state reflect the event from that character’s perspective. A player may see Sales happy and Supply Chain concerned for the same order. Show urgency through both the dialogue and a clear state label.

| Expression | When to use it |
|---|---|
| normal | Introductions, routine data, a neutral calculation or forecast. |
| happy | A specific favorable result, such as obtaining a customer deposit that removes a forecast shortfall. |
| concerned | A visible but recoverable problem, such as low headroom or declining inventory coverage. |
| angry | A breached commitment or avoidable operational failure where the character has a reason to be frustrated. Never trigger it simply from an incorrect learning answer. |
| panicked | Imminent severe cash or operations risk, such as payroll due before cleared funds are available. Use sparingly. |
| crying | A rare human moment in a confirmed failure branch, such as closing the workshop. Do not attach it to ordinary losses or use it for routine score feedback. |

### First two hours — what gets used when

| Chapter | Base scene | Art and expression beats |
|---|---|---|
| 1. Open for Business | Workshop start | Office and stockroom hotspots; kits appear after purchase; crate appears at the workbench; delivery van at dispatch. Priya normal on opening the books; Elena happy when shipment is confirmed. |
| 2. The Order That Is Too Big | Workshop start | Crate stacks, rack, van and inventory icon. Elena happy at the offer; Maya concerned about advance costs; Priya reacts after the deposit decision. |
| 3. The First Backer | Workshop start | Sam and Jordan dialogue windows, plus rates and shareholder icons. Facial responses depend on downside liquidity and ownership effects. Chapter cards and cap table are rendered in code. |
| 4. The Workshop Is Full | Workshop growth if feasible, otherwise workshop start | Automation and forklift props only when the business acquires or rents them. Mateo uses the capacity forecast to compare choices. |
| 5. Rent by the Trip | Rental yard if selected, otherwise keep active site | Wash/test station, rental crate dolly and fleet van. Dashboard exposes utilization, demand, costs and market information. |
| 6. The Bad Quarter | Current active site | Damaged crate prop, late receipt and cash alerts. Apply concern to recoverable forecast pressure, panic to imminent failure, and relief through the happy variant when a remedy clears the gap. |

### Implementation order

Build Chapter 1 with the opening financial fixture first. Load every scene and advisor frame from the manifest and verify visual framing at 1024×768 and 1440×900 before coding remaining chapters. Implement Chapters 2–6 with the same saved company state. Any simulated forecast, number, or financial reaction shown to the player must trace back to the game engine.
