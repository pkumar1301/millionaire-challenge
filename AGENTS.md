# Working on this repo (for Codex, Claude and other agents)

Read `docs/design-spec.md` first. It defines chapters, fixtures, scoring and acceptance criteria.

## Commands

- `npm test` must pass before any push. The finance fixtures in `tests/finance.test.ts` and the tutorial in `tests/chapter1.test.ts` are acceptance tests: never edit an expected value to make a test pass.
- `npm run typecheck` and `npm run build` must pass.

## Architecture

- `src/domain/` stays pure: no DOM, no React, no randomness, no `Date.now()`. Money in integer cents.
- New chapter content goes in `src/scenario/chapterN.ts` as data plus expected states, with a matching `tests/chapterN.test.ts`.
- Every graded answer must come from scenario fixtures through the shared engine, never hard-coded in UI.
- Previews and forecasts must not mutate state. Add a test when you add a preview.
- UI shows a source for every figure (the transactions behind it).

## Art

- Use `assets/manifest.json` names. Never bake text or numbers into images.
- Until art lands, keep the code-drawn placeholders working.

## Content

- Original fictional data only. Do not add course case PDFs, exhibits or answer keys.
- Advisor lines: one or two sentences, an observation or question, one highlighted object, one action. Statements must agree with the model.
