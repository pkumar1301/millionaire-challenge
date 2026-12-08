# Working on this repo (for Codex, Claude and other agents)

Read `docs/design-spec.md` first (Section 11 governs learning and assessment), then `docs/board-vote.md` for the practice final.

## Commands

- `npm test` must pass before any push. The finance fixtures and Board Vote keys in `tests/finance.test.ts`, the tutorial in `tests/chapter1.test.ts` and the Chapter 2 expectations in `tests/chapter2.test.ts` are acceptance tests: never edit an expected value to make a test pass.
- `npm run typecheck` and `npm run build` must pass.

## Architecture

- `src/engine/` is the one engine. It stays pure (no DOM, no network, no randomness, no clock) and is plain ES modules, because the browser, the tests and the Vercel Functions all import it. Money is integer cents in the live ledger.
- The server never trusts a score from the browser. It replays the action log with `replay()` and scores with `score()`. Any new action type must be deterministic and validated in `reduce()`.
- Chapters 1–2 mechanics live in `src/engine/engine.js`; Chapters 3–10 decisions, previews and the quarterly company model in `src/engine/chapters.js`; exercises in `src/engine/content.js` and `src/engine/later.js` with answers computed from exhibit data; the practice final in `src/engine/board.js`. Tests: `tests/chapterN.test.ts` and `tests/campaign.test.ts`.
- Learning ladder: guided (hints, worked solution, fresh question) → independent project (no help before submit, follow-through credit, guided retry keeps the first attempt) → transfer project in a later chapter. Change one or two meaningful variables between variants and verify every variant in tests.
- Previews and forecasts must not mutate state. Add a test when you add a preview.
- UI shows a source for every figure (the transactions behind it).

## Art

- Use `assets/manifest.json` names; runtime copies are WebP in `public/img/`. Never bake text or numbers into images.

## Content

- Original fictional data only. Do not add course case PDFs, exhibits or answer keys.
- Advisor lines: one or two sentences, an observation or question, one highlighted object, one action. Statements must agree with the model. Never use the angry expression for a wrong learning answer.
