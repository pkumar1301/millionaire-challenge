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
| Chapters 3–10 | Playable. Each chapter: worksheets and projects on the learning ladder, one decision with previews of every option and a published 50/30/20 rubric, a quarter of trading, and a concept check |
| The Board Vote practice final | Playable in ten one-screen scenes: Forms A, B and C, 100 points (40/60), follow-through credit, 10% fallback rate, feedback only after submission, retests rotate forms |
| Accounts, cloud saves, leaderboard | Live on Vercel; scores are verified on the server by replaying each save |

### Chapters 3–10 at a glance

| Chapter | Learning (guided · independent · transfer) | Decision |
|---|---|---|
| 3 The First Backer | MM, tax shields, distress, dilution · weekly cash trough and funding plug | Bank line, equity at $480,000 pre-money, or a smaller plan |
| 4 The Workshop Is Full | NPV vs IRR, sunk costs, FCF | Outsource, second shift, both, or automate |
| 5 Rent by the Trip | Asset beta and WACC · pilot DCF · own-vs-rent fleet project | Keep selling, regional pilot, or full rental launch |
| 6 The Bad Quarter | Service-contract cash cycle · funding memo · pricing rescue remedies | Ride it out, line draw, supplier extension, mix, asset sale, bridge equity |
| 7 The Board Wants Its Money | EVA · debt-funded buyback claims | Retain, dividend, buyback above fair value, or a factory extension |
| 8 Buy the Missing Piece | APV loan shields · comparables and WACC · standalone value with synergies | Accept, counter, partnership, or walk away |
| 9 The Growth Trap | Service hub with its own risk · national contract FCF · complementary projects · ROIC vs WACC | Full rollout, regional pilot, or stay regional |
| 10 The Millionaire Decision | Relay Crate equity per share · buyer’s maximum price · final growth-vs-value case | Sell at 6× trailing EBITDA or keep running |

From Chapter 3 the live company trades a quarter at a time; `src/engine/chapters.js` holds the company model, previews and scores. The minimum cash is $20,000.

## Run it

```bash
npm install
npm run dev        # game at http://localhost:5173 (accounts need `vercel dev` or the deployed site)
npm test           # finance fixtures, Board Vote keys, every chapter, learning content, accounts API
npm run typecheck
npm run build      # static site to dist/
```

## Layout

```
index.html                 The game page (styles and markup)
src/game/main.js           Browser UI: scene, advisors, dashboard, workbook, accounts, leaderboard
src/engine/                Shared pure engine (plain ES modules):
  finance.js               course formulas
  engine.js                ledger, reducer, story beats, scoring
  content.js, later.js     worksheets and projects (Chapters 1–2, 3–10) and grading
  chapters.js              Chapters 3–10 company model, decisions, previews, concept checks
  board.js                 the Board Vote forms, keys and grading
src/server/core.js         Accounts, cloud saves and leaderboard over an injected store
src/server/vercel.js       Production wiring: private Vercel Blob + SESSION_SECRET
api/                       Vercel Functions: auth, progress, leaderboard
public/img/                WebP runtime art (cut from the masters in assets/)
assets/                    Approved art masters (PNG) and manifest.json
tests/                     Vitest suites
```

## How scoring stays honest

The browser sends the player's action log, never a score. The server replays the log through the same engine the game uses. A log that does not replay is rejected; one that does is scored as *CFO score = chapter outcome scores + learning points + best Board Vote score*. Founder wealth at the end of Chapter 10 is shown alongside, and that score goes on the leaderboard.

## Accounts

Username and password; there is no email. At sign-up each player gets a one-time **recovery code** (shown once) that resets a forgotten password; signed-in players can change their password or issue a new code from the account menu. Usernames listed in the `ADMIN_USERS` environment variable (comma-separated; currently `pkumar1301`) see an Admin panel that lists players, sets a temporary password, or deletes an account with its save and leaderboard row.

Passwords and recovery codes are hashed with scrypt and a per-user salt. Sessions are an HMAC-signed, HttpOnly, Secure, SameSite=Lax cookie valid for 30 days; a password change or reset signs the player out everywhere else. Eight failed logins or recovery attempts lock an account for ten minutes. State-changing requests must carry the `x-mc: 1` header.

### Storage budget

Data lives in a private Vercel Blob store: `users/` and `saves/` (one JSON file per player) and a single `board.json` leaderboard. The Hobby tier allows about **2,000 writes a month** for everyone, so writes are rationed: every action saves on the player's device at once, and the account copy updates at milestones (a finished chapter, a started chapter, a Board Vote), at most every five minutes otherwise, and when the tab is hidden. The leaderboard file is rewritten only when a player's standing moves, and reading it never lists the store. Browsing the store in the Vercel dashboard also spends operations, so avoid it.

Required environment variables on Vercel: `SESSION_SECRET` (32+ random characters), `BLOB_READ_WRITE_TOKEN` (added automatically when the Blob store is connected) and `ADMIN_USERS`.

## Content rules

All company names, characters and numbers are original. Course case packets and sample-final answer keys stay out of this repository.
