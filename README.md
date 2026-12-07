# Millionaire Challenge

A solo browser game for MIT Sloan 15.414 Financial Management. You are the co-founder and CFO of **Relay Crate**, a small maker of reusable insulated crates. Over ten chapters you take the same company from its first invoice through financing, investment, a crisis and an exit decision, aiming to grow your founder stake to $1 million, and to be ready for the open-book final.

- `docs/design-spec.md`: game design and implementation spec (v2, exam-readiness edition). Section 11 is the learning design.
- `docs/board-vote.md`: the open-book practice final, Forms A, B and C with worked keys.
- `docs/art-handoff.md`: how the approved art is used.

## Status

| Milestone | State |
|---|---|
| Chapter 1 · Open for Business | Playable, with the guided cash-cycle and sources-and-uses worksheet |
| Chapter 2 · The Order That Is Too Big | Playable: two guided worksheets, the independent Northfield credit project (three variants), the order decision with cash-floor stress test |
| Accounts, cloud saves, leaderboard | Live on Vercel; scores are verified on the server by replaying each save |
| Chapters 3–10, practice final | Specified in the docs, not built yet |

## Run it

```bash
npm install
npm run dev        # game at http://localhost:5173 (accounts need `vercel dev` or the deployed site)
npm test           # finance fixtures, Board Vote keys, Chapters 1–2, learning content, accounts API
npm run typecheck
npm run build      # static site to dist/
```

## Layout

```
index.html                 The game page (styles and markup)
src/game/main.js           Browser UI: scene, advisors, dashboard, workbook, accounts, leaderboard
src/engine/                Shared pure engine (plain ES modules): finance formulas, ledger and
                           chapter reducer, learning content and grading, scoring
src/server/core.js         Accounts, cloud saves and leaderboard over an injected store
src/server/vercel.js       Production wiring: private Vercel Blob + SESSION_SECRET
api/                       Vercel Functions: auth, progress, leaderboard
public/img/                WebP runtime art (cut from the masters in assets/)
assets/                    Approved art masters (PNG) and manifest.json
tests/                     Vitest suites
```

## How scoring stays honest

The browser sends the player's action log, never a score. The server replays the log through the same engine the game uses. A log that does not replay is rejected; one that does is scored as *CFO score = chapter outcome scores + learning points*, and that score goes on the leaderboard.

## Accounts

Username and password only; there is no email, so passwords cannot be reset by email. Passwords are hashed with scrypt and a per-user salt. Sessions are an HMAC-signed, HttpOnly, Secure, SameSite=Lax cookie valid for 30 days. Eight failed logins lock an account for ten minutes. State-changing requests must carry the `x-mc: 1` header. Data lives in a private Vercel Blob store: `users/`, `saves/` and `scores/`, one JSON file per player.

Required environment variables on Vercel: `SESSION_SECRET` (32+ random characters) and `BLOB_READ_WRITE_TOKEN` (added automatically when the Blob store is connected).

## Content rules

All company names, characters and numbers are original. Course case packets and sample-final answer keys stay out of this repository.
