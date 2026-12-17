# Codex Review — scoring engine milestone

## Delivered

- Added the pure JavaScript package `packages/scoring-engine`; no framework or database dependencies. The Next.js app can import the same reducer used by tests.
- Match state is derived by replaying an append-only event log. Undo and correction append audit events; input match objects are not mutated.
- Badminton tracks rally winners, game/set results, 21-point games with a two-point lead and the 30-point cap, serving side, and parity-based service court.
- Cricket tracks two limited-overs innings, batter runs, wides, no-balls, byes, leg-byes, wickets, targets, and runs/wickets/tie results. A correction that would shift later deliveries into another innings is rejected.
- Football tracks goals and own goals and derives the full-time win/draw result. Manual finish supports full-time, abandonment, and forfeit rules.
- Match and event IDs are supplied by the caller. The package does not create accounts or authorize writes; Supabase actions must enforce roles, assigned-match access, transactions, and server timestamps.

## Verification

- From `packages/scoring-engine`: `npm test` — 15 passed, 0 failed.
- `node --check src/index.js` and `node --check test/scoring.test.js` passed.
- `git diff --check` passed.

The scoring rules checked here include BWF's 21-point/two-point-lead/30-point-cap system ([BWF Laws of Badminton](https://system.bwfbadminton.com/documents/folder_1_81/Statutes/CHAPTER-4---RULES-OF-THE-GAME/SECTION%204.1-%20Laws%20of%20Badminton.pdf#page=5)) and MCC's no-ball and wide-ball dismissal exceptions and legal-ball rules ([MCC Laws of Cricket, Laws 21.16-21.17 and 22.8–22.9](https://www.lords.org/getattachment/f955069b-ddb9-4e8e-9615-41c3071a3446/The-Laws-of-Cricket-2026-submitted-17-4-2026.pdf#page=154)).

## Limits and next work

- Cricket currently models a basic two-innings limited-overs match. DLS, penalty-run events, free-hit state, batter/bowler scorecards, and interrupted-innings rules are not implemented.
- Badminton stores side-level serve and service-court state; it does not track individual doubles service order or court ends.
- Football has goal events and match finish only; cards, substitutions, clock/periods, extra time, and shootouts remain out of scope for this first engine pass.
- There is no Supabase schema/adapter, role gate, realtime sync, offline outbox, or Next.js UI yet. No design files were changed while the requested page references remain pending.
