# Millionaire Challenge

A solo browser game for MIT Sloan 15.414 Financial Management. You are the co-founder and CFO of **Relay Crate**, a small maker of reusable insulated crates. Over ten chapters you take the same company from its first invoice through financing, investment, a crisis and an exit decision, aiming to grow your founder stake to $1 million.

The full design is in [`docs/design-spec.md`](docs/design-spec.md). That spec is the source of truth for mechanics, fixtures and acceptance tests.

## Status

| Milestone | State |
|---|---|
| 1. Playable opening (Chapter 1) | Done as a self-contained prototype in `public/prototype/index.html`. Domain engine ported to TypeScript with tests. |
| 2. Chapters 2–6 ("first two hours") | Next, per `docs/art-handoff.md` |
| 3. Chapters 4–5 and 7–10 | Planned |
| 4. Final art and usability | Art pack v1 integrated in Chapter 1 (see `docs/art-handoff.md`) |

## Run it

```bash
npm install
npm run dev        # app at http://localhost:5173, prototype at /prototype/
npm test           # finance fixtures + Chapter 1 tutorial
npm run build      # typecheck and production build to dist/
```

The prototype also works on its own: open `public/prototype/index.html` in a browser.

## Layout

```
docs/design-spec.md        Game design and implementation spec
public/prototype/          Milestone-1 playable opening (single HTML file)
src/domain/                Pure engine: money (integer cents), double-entry ledger, reducer, course formulas
src/scenario/              Chapter fixtures and authored data
src/persistence/           IndexedDB save slots, export/import with validation by replay
src/ui/                    React presentation layer (starter shell for now)
assets/                    Art pack masters (PNG): scenes/, advisors/ (6 expressions each), props/ and ui/ atlases, manifest.json
public/prototype/img/      WebP exports used at runtime (advisor frames and atlas cells cut out)
tests/                     Vitest: canonical finance fixtures and the Chapter 1 tutorial
```

## Engine rules

- Money is integer US cents. Rates are decimals. Game time is integer calendar days.
- Every transaction balances. Assets always equal contributed equity plus retained profit (plus liabilities once debt exists).
- `reduce(state, action)` is pure. Previews and forecasts run on copies and never touch the live run.
- Each action has a stable ID; replaying a duplicate is a no-op. A save file is the action log, and loading replays it.
- On each day, inflows settle before outflows. An obligation the company cannot pay stops the calendar on its due date.

## Art pipeline

Drop files into `assets/` using the names in `assets/manifest.json`. PNG masters, WebP runtime exports, lowercase kebab-case. Art is decorative only: text, numbers, clickable regions and charts are rendered in code. Hotspots are authored against the approved scene in normalized coordinates.

## Content rules

All company names, characters and numbers are original. Course case packets and sample-final answer keys stay out of this repo.
